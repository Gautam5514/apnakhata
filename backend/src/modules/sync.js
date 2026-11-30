/**
 * Offline-first sync.
 * Push: each change names the `baseRev` it was edited from. It is applied when the
 * server row has not moved since; otherwise the server row wins and is returned.
 * Re-sending an identical row is harmless, so a lost response can be retried.
 * Pull: every row with `server_seq` beyond the caller's cursor, in order.
 */
import { Router } from 'express';
import { z } from 'zod';

import { parse } from '../lib/validate.js';
import { atLeast, roleOf } from '../middleware/auth.js';
import { notifyNewEntries } from './notify.js';
import { COLUMNS, OWNER_ONLY, SCHEMAS, SYNC_TABLES } from './syncSchema.js';

export const MAX_CHANGES = 500;

const pushBody = z.object({
  deviceId: z.string().regex(/^[A-Za-z0-9-]{8,64}$/).optional(),
  changes: z.array(z.object({
    entity: z.enum(SYNC_TABLES),
    baseRev: z.number().int().nonnegative().nullable(),
    row: z.record(z.string(), z.unknown()),
  })).min(1).max(MAX_CHANGES),
});
const pullQuery = z.object({
  cursor: z.coerce.number().int().nonnegative().default(0),
  limit: z.coerce.number().int().min(1).max(1000).default(500),
});

const pick = (entity, row) => Object.fromEntries(COLUMNS[entity].map((c) => [c, row[c]]));
const sameContent = (entity, a, b) => COLUMNS[entity].every((c) => a[c] === b[c]);

class Rejection extends Error {}
const reject = (reason) => {
  throw new Rejection(reason);
};

/**
 * A person's history moves with them in the same step, so no book is ever left
 * with entries whose person it cannot see.
 */
function moveChildren(db, party, writer) {
  const move = (table, where) => {
    for (const child of db.all(`SELECT id, rev FROM ${table} WHERE ${where} AND business_id != ?`, party.id, party.business_id)) {
      const seq = db.nextSeq();
      // Marked as this device's write, so its own follow-up for the row is accepted.
      db.run(
        `UPDATE ${table} SET business_id = ?, rev = ?, server_seq = ?, writer = ?, writer_base = ? WHERE id = ?`,
        party.business_id, seq, seq, writer, child.rev, child.id,
      );
    }
  };
  move('txn', 'party_id = ?');
  move('reminder', 'party_id = ?');
  move('cashbook_entry', 'source_txn_id IN (SELECT id FROM txn WHERE party_id = ?)');
  db.run('UPDATE attachment SET business_id = ? WHERE txn_id IN (SELECT id FROM txn WHERE party_id = ?)', party.business_id, party.id);
  db.run('UPDATE share_link SET revoked_at = ? WHERE party_id = ? AND revoked_at IS NULL', Date.now(), party.id);
}

const neededRole = (entity, otherwise) => (OWNER_ONLY.has(entity) ? 'owner' : otherwise);

/** Throws unless the user may write this row. */
function authorise(db, userId, entity, row, existing) {
  if (entity === 'business') {
    if (existing && roleOf(db, row.id, userId) !== 'owner') reject('forbidden');
    return;
  }
  const role = roleOf(db, row.business_id, userId);
  if (!atLeast(role, neededRole(entity, 'editor'))) reject('forbidden');
  if (existing && existing.business_id !== row.business_id) {
    // Moving history between books changes who can see it: owners of both only.
    if (role !== 'owner' || roleOf(db, existing.business_id, userId) !== 'owner') reject('forbidden');
  }
  if (row.party_id) {
    const party = db.get('SELECT business_id FROM party WHERE id = ?', row.party_id);
    if (party?.business_id !== row.business_id) reject('missing_parent');
  }
  if (row.loan_id) {
    const loan = db.get('SELECT business_id FROM loan WHERE id = ?', row.loan_id);
    if (loan?.business_id !== row.business_id) reject('missing_parent');
  }
  if (row.source_txn_id) {
    const txn = db.get('SELECT business_id FROM txn WHERE id = ?', row.source_txn_id);
    if (txn?.business_id !== row.business_id) reject('missing_parent');
  }
}

function write(db, userId, entity, row, existing, writer, writerBase) {
  const seq = db.nextSeq();
  const now = Date.now();
  // The newest writer wins these one-per-record slots.
  if (entity === 'reminder' && row.status === 'SCHEDULED' && !row.deleted_at) {
    for (const other of db.all(
      `SELECT id FROM reminder WHERE party_id = ? AND status = 'SCHEDULED' AND deleted_at IS NULL AND id != ?`, row.party_id, row.id,
    )) {
      const next = db.nextSeq();
      db.run(
        `UPDATE reminder SET status = 'CANCELLED', updated_at = ?, rev = ?, server_seq = ?, writer = NULL WHERE id = ?`,
        now, next, next, other.id,
      );
    }
  }
  if (entity === 'cashbook_entry' && row.source_txn_id && !row.deleted_at) {
    for (const other of db.all(
      'SELECT id FROM cashbook_entry WHERE source_txn_id = ? AND deleted_at IS NULL AND id != ?', row.source_txn_id, row.id,
    )) {
      const next = db.nextSeq();
      db.run(
        `UPDATE cashbook_entry SET source_txn_id = NULL, deleted_at = ?, updated_at = ?, rev = ?, server_seq = ?,
           writer = NULL WHERE id = ?`,
        now, now, next, next, other.id,
      );
    }
  }

  const columns = COLUMNS[entity];
  const extra = entity === 'business' && !existing ? ['owner_id'] : [];
  const names = [...columns, ...extra, 'rev', 'server_seq', 'writer', 'writer_base'];
  const values = [...columns.map((c) => row[c]), ...extra.map(() => userId), seq, seq, writer, writerBase];
  if (existing) {
    db.run(`UPDATE ${entity} SET ${names.map((n) => `${n} = ?`).join(', ')} WHERE id = ?`, ...values, row.id);
  } else {
    db.run(`INSERT INTO ${entity} (${names.join(', ')}) VALUES (${names.map(() => '?').join(', ')})`, ...values);
    if (entity === 'business') {
      db.run(`INSERT INTO membership (business_id, user_id, role, created_at) VALUES (?, ?, 'owner', ?)`, row.id, userId, now);
    }
  }

  if (entity === 'party' && existing && existing.business_id !== row.business_id) moveChildren(db, row, writer);

  const action = !existing ? 'CREATE' : !existing.deleted_at && row.deleted_at ? 'DELETE' : existing.deleted_at && !row.deleted_at ? 'RESTORE' : 'UPDATE';
  db.run(
    `INSERT INTO audit_log (business_id, user_id, entity, entity_id, action, before_json, after_json, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    entity === 'business' ? row.id : row.business_id, userId, entity, row.id, action,
    existing ? JSON.stringify(pick(entity, existing)) : null, JSON.stringify(row), now,
  );
  return seq;
}

function applyChange(db, userId, device, { entity, baseRev, row: input }, created) {
  const result = { entity, id: typeof input.id === 'string' ? input.id : null };
  const checked = SCHEMAS[entity].safeParse(input);
  if (!checked.success) return { ...result, status: 'rejected', reason: 'invalid' };
  const row = checked.data;

  try {
    return db.transaction(() => {
      const existing = db.get(`SELECT * FROM ${entity} WHERE id = ?`, row.id);
      const bookOfExisting = existing && (entity === 'business' ? existing.id : existing.business_id);
      const readable = existing && atLeast(roleOf(db, bookOfExisting, userId), neededRole(entity, 'viewer'));
      if (existing && !readable) reject('forbidden');
      if (existing && sameContent(entity, existing, row)) return { ...result, status: 'applied', rev: existing.rev };
      try {
        authorise(db, userId, entity, row, existing);
      } catch (error) {
        // Hand back the server copy so a read-only device can return to it.
        if (error instanceof Rejection && existing) {
          return { ...result, status: 'rejected', reason: error.message, rev: existing.rev, row: pick(entity, existing) };
        }
        throw error;
      }
      const writer = device ? `${userId}:${device}` : null;
      // A device that never heard our reply still names the old revision. If the
      // current one is its own write from that same revision, its newer edit applies.
      const ownEarlierWrite = existing && writer && existing.writer === writer && existing.writer_base === baseRev;
      if (existing && existing.rev !== baseRev && !ownEarlierWrite) {
        return { ...result, status: 'conflict', rev: existing.rev, row: pick(entity, existing) };
      }
      const rev = write(db, userId, entity, row, existing, writer, baseRev);
      if (!existing && entity === 'txn' && !row.deleted_at) created?.push(row);
      return { ...result, status: 'applied', rev };
    });
  } catch (error) {
    if (error instanceof Rejection) return { ...result, status: 'rejected', reason: error.message };
    // Only a broken constraint is the row's fault. Disk or I/O errors must fail the request.
    if (error.code === 'ERR_SQLITE_ERROR' && (error.errcode & 0xff) === 19) return { ...result, status: 'rejected', reason: 'invalid' };
    throw error;
  }
}

/** `created`, when given, collects the entries this call added for the first time. */
export function pushChanges(db, userId, changes, device = null, created = null) {
  // Parents first; within a table, removals first so one-per-record slots free up.
  const weight = (c) => SYNC_TABLES.indexOf(c.entity) * 2 + (c.row.deleted_at || ['CANCELLED', 'DONE'].includes(c.row.status) ? 0 : 1);
  return db.transaction(() => [...changes].sort((a, b) => weight(a) - weight(b)).map((c) => applyChange(db, userId, device, c, created)));
}

export function pullChanges(db, userId, cursor, limit) {
  const books = db.all('SELECT business_id AS id, role FROM membership WHERE user_id = ?', userId);
  const found = [];
  for (const entity of SYNC_TABLES) {
    const column = entity === 'business' ? 't.id' : 't.business_id';
    const rows = db.all(
      `SELECT t.* FROM ${entity} t JOIN membership m ON m.business_id = ${column} AND m.user_id = ?
       ${OWNER_ONLY.has(entity) ? "AND m.role = 'owner'" : ''}
       WHERE t.server_seq > ? ORDER BY t.server_seq LIMIT ?`,
      userId, cursor, limit + 1,
    );
    for (const row of rows) found.push({ entity, seq: row.server_seq, rev: row.rev, row: pick(entity, row) });
  }
  found.sort((a, b) => a.seq - b.seq);
  const page = found.slice(0, limit);
  return {
    changes: page.map(({ entity, rev, row }) => ({ entity, rev, row })),
    cursor: page.length ? page[page.length - 1].seq : cursor,
    hasMore: found.length > limit,
    books,
  };
}

export function syncRoutes(deps) {
  const { db } = deps;
  const router = Router();
  router.post('/push', (req, res) => {
    const { changes, deviceId } = parse(pushBody, req.body);
    const created = [];
    res.json({ results: pushChanges(db, req.userId, changes, deviceId, created) });
    // A retried upload finds its rows already there, so nobody is told twice.
    if (created.length) notifyNewEntries(deps, req.userId, created);
  });
  router.get('/pull', (req, res) => {
    const { cursor, limit } = parse(pullQuery, req.query);
    res.json(pullChanges(db, req.userId, cursor, limit));
  });
  return router;
}
