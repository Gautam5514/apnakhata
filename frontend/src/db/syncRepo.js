/**
 * Local side of sync. `sync_state` remembers, per row, the server revision it came
 * from and a snapshot of what was synced; a row that differs from its snapshot
 * still has to be uploaded.
 */
import { SYNC_COLUMNS, SYNC_ENTITIES, isRemoval, snapshot } from '../domain/sync';

const selectRows = (db, entity) => db.getAllAsync(`SELECT ${SYNC_COLUMNS[entity].join(', ')} FROM ${entity}`);
const readRow = (db, entity, id) =>
  db.getFirstAsync(`SELECT ${SYNC_COLUMNS[entity].join(', ')} FROM ${entity} WHERE id = ?`, [id]);
const readState = (db, owner, entity, id) =>
  db.getFirstAsync('SELECT rev, snapshot FROM sync_state WHERE owner = ? AND entity = ? AND id = ?', [owner, entity, id]);

const writeState = (db, owner, entity, id, rev, value) =>
  db.runAsync(
    `INSERT INTO sync_state (owner, entity, id, rev, snapshot) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(owner, entity, id) DO UPDATE SET rev = excluded.rev, snapshot = excluded.snapshot`,
    [owner, entity, id, rev, value],
  );

/** Rows to upload for this account, parents before children. */
export async function collectDirty(db, owner) {
  const changes = [];
  for (const entity of SYNC_ENTITIES) {
    const states = new Map(
      (await db.getAllAsync('SELECT id, rev, snapshot FROM sync_state WHERE owner = ? AND entity = ?', [owner, entity])).map((s) => [s.id, s]),
    );
    for (const row of await selectRows(db, entity)) {
      const state = states.get(row.id);
      // A book removed before it was ever uploaded has nothing to tell the server.
      if (entity === 'business' && !state && row.deleted_at) continue;
      if (state?.snapshot === snapshot(entity, row)) continue;
      changes.push({ entity, baseRev: state?.rev ?? null, row });
    }
  }
  return changes;
}

async function upsert(db, entity, row) {
  // Make room in the one-per-record slots before inserting the server's row.
  if (entity === 'reminder' && row.status === 'SCHEDULED' && !row.deleted_at) {
    await db.runAsync(
      `UPDATE reminder SET status = 'CANCELLED' WHERE party_id = ? AND status = 'SCHEDULED' AND deleted_at IS NULL AND id != ?`,
      [row.party_id, row.id],
    );
  }
  if (entity === 'cashbook_entry' && row.source_txn_id && !row.deleted_at) {
    await db.runAsync(
      'UPDATE cashbook_entry SET source_txn_id = NULL, deleted_at = ? WHERE source_txn_id = ? AND deleted_at IS NULL AND id != ?',
      [Date.now(), row.source_txn_id, row.id],
    );
  }
  const columns = SYNC_COLUMNS[entity];
  await db.runAsync(
    `INSERT INTO ${entity} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})
     ON CONFLICT(id) DO UPDATE SET ${columns.slice(1).map((c) => `${c} = excluded.${c}`).join(', ')}`,
    columns.map((c) => row[c] ?? null),
  );
}

/**
 * Records accepted uploads and adopts the server copy where the server won.
 * A copy that cannot be stored yet (its book has not been downloaded) is left
 * for the next round instead of failing the whole upload.
 */
export async function applyPushResults(db, owner, sent, results) {
  const byKey = new Map(sent.map((c) => [`${c.entity}:${c.row.id}`, c]));
  let overruled = 0;
  let deferred = 0;
  const refused = [];
  for (const result of results) {
    const change = byKey.get(`${result.entity}:${result.id}`);
    if (!change) continue;
    if (result.status === 'applied') {
      await writeState(db, owner, result.entity, result.id, result.rev, snapshot(result.entity, change.row));
    } else if (result.row) {
      try {
        await upsert(db, result.entity, result.row);
        await writeState(db, owner, result.entity, result.id, result.rev, snapshot(result.entity, result.row));
        overruled += 1;
      } catch (error) {
        console.warn('Server copy not stored yet', result.entity, error);
        deferred += 1;
      }
    } else {
      refused.push({ entity: result.entity, id: result.id, reason: result.reason, name: change.row.name || change.row.note || '' });
    }
  }
  return { overruled, deferred, refused };
}

/** Applies downloaded rows. Local edits that are still waiting to upload are left alone. */
export async function applyPulled(db, owner, changes) {
  const order = (c) => SYNC_ENTITIES.indexOf(c.entity) * 2 + (isRemoval(c.row) ? 0 : 1);
  let failed = 0;
  for (const { entity, rev, row } of [...changes].sort((a, b) => order(a) - order(b))) {
    const local = await readRow(db, entity, row.id);
    const state = await readState(db, owner, entity, row.id);
    const incoming = snapshot(entity, row);
    if (local) {
      const waiting = state && snapshot(entity, local) !== state.snapshot;
      if (waiting || state?.rev === rev) continue;
    }
    try {
      if (!local || snapshot(entity, local) !== incoming) await upsert(db, entity, row);
      await writeState(db, owner, entity, row.id, rev, incoming);
    } catch (error) {
      console.warn('Could not apply a synced row', entity, error);
      failed += 1;
    }
  }
  return { failed };
}

/** Books created on this device that were never used or uploaded. */
export const unusedLocalBooks = (db) =>
  db.getAllAsync(
    `SELECT id FROM business b WHERE deleted_at IS NULL
       AND NOT EXISTS (SELECT 1 FROM sync_state s WHERE s.entity = 'business' AND s.id = b.id)
       AND NOT EXISTS (SELECT 1 FROM party WHERE business_id = b.id)
       AND NOT EXISTS (SELECT 1 FROM cashbook_entry WHERE business_id = b.id)
       AND NOT EXISTS (SELECT 1 FROM expense WHERE business_id = b.id)
       AND NOT EXISTS (SELECT 1 FROM loan WHERE business_id = b.id)`,
  );

export const forgetSyncState = (db, owner) => db.runAsync('DELETE FROM sync_state WHERE owner = ?', [owner]);

/** The same account was recorded under an older key (a server address). */
export const renameSyncOwner = (db, from, to) => db.runAsync('UPDATE OR REPLACE sync_state SET owner = ? WHERE owner = ?', [to, from]);
