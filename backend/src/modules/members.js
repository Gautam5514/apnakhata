import { Router } from 'express';
import { z } from 'zod';

import { badRequest, forbidden, notFound } from '../lib/errors.js';
import { parse, phone } from '../lib/validate.js';
import { requireRole } from '../middleware/auth.js';
import { displayName, notify } from './notify.js';
import { SYNC_TABLES } from './syncSchema.js';

const role = z.enum(['editor', 'viewer']);
const inviteBody = z.object({ phone, role });

/** Moves a book's rows ahead of every cursor so a new member receives all of them. */
export function resendBook(db, bookId) {
  for (const table of SYNC_TABLES) {
    const column = table === 'business' ? 'id' : 'business_id';
    for (const row of db.all(`SELECT id FROM ${table} WHERE ${column} = ? ORDER BY server_seq`, bookId)) {
      db.run(`UPDATE ${table} SET server_seq = ? WHERE id = ?`, db.nextSeq(), row.id);
    }
  }
}

function addMember(db, bookId, userId, memberRole) {
  db.run(
    `INSERT INTO membership (business_id, user_id, role, created_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(business_id, user_id) DO UPDATE SET role = excluded.role`,
    bookId, userId, memberRole, Date.now(),
  );
  resendBook(db, bookId);
}

/** Links a person created stop working when they lose the right to create them. */
const revokeLinksOf = (db, bookId, userId) =>
  db.run(
    'UPDATE share_link SET revoked_at = ? WHERE business_id = ? AND created_by = ? AND revoked_at IS NULL',
    Date.now(), bookId, userId,
  );

/** Mounted at /v1/invites: the invited person decides. Invitations go to phone numbers, so a Google-only account has none. */
export function inviteRoutes(deps) {
  const { db } = deps;
  const router = Router();
  const myPhone = (userId) => db.get('SELECT phone FROM user WHERE id = ?', userId).phone;

  router.get('/', (req, res) => {
    res.json({
      invites: db.all(
        `SELECT i.business_id AS bookId, b.name AS bookName, i.role, u.phone AS ownerPhone, u.email AS ownerEmail FROM invite i
         JOIN business b ON b.id = i.business_id JOIN user u ON u.id = b.owner_id
         WHERE i.phone = ? AND b.deleted_at IS NULL ORDER BY i.created_at`,
        myPhone(req.userId),
      ),
    });
  });

  router.post('/:bookId/accept', (req, res) => {
    db.transaction(() => {
      const number = myPhone(req.userId);
      const invite = db.get('SELECT * FROM invite WHERE business_id = ? AND phone = ?', req.params.bookId, number);
      if (!invite) throw notFound('Invitation not found');
      if (!db.get('SELECT 1 AS x FROM membership WHERE business_id = ? AND user_id = ?', invite.business_id, req.userId)) {
        addMember(db, invite.business_id, req.userId, invite.role);
      }
      db.run('DELETE FROM invite WHERE business_id = ? AND phone = ?', invite.business_id, number);
    });
    res.status(204).end();
    const book = db.get('SELECT name, owner_id FROM business WHERE id = ?', req.params.bookId);
    if (book && book.owner_id !== req.userId) {
      notify(deps, [book.owner_id], 'joined', { who: displayName(db, req.userId), book: book.name }, { bookId: req.params.bookId, path: '/account' });
    }
  });

  router.delete('/:bookId', (req, res) => {
    db.run('DELETE FROM invite WHERE business_id = ? AND phone = ?', req.params.bookId, myPhone(req.userId));
    res.status(204).end();
  });

  return router;
}

/** Mounted at /v1/books. */
export function bookRoutes(deps) {
  const { db } = deps;
  const router = Router();

  router.get('/', (req, res) => {
    res.json({
      books: db.all(
        `SELECT b.id, b.name, m.role FROM membership m JOIN business b ON b.id = m.business_id
         WHERE m.user_id = ? AND b.deleted_at IS NULL ORDER BY b.created_at`,
        req.userId,
      ),
    });
  });

  router.get('/:bookId/members', requireRole(db, 'viewer'), (req, res) => {
    const members = db.all(
      `SELECT u.id AS userId, u.phone, u.email, u.name, m.role FROM membership m JOIN user u ON u.id = m.user_id
       WHERE m.business_id = ? ORDER BY m.created_at`,
      req.params.bookId,
    );
    const invites = req.role === 'owner'
      ? db.all('SELECT phone, role FROM invite WHERE business_id = ? ORDER BY created_at', req.params.bookId)
      : [];
    res.json({ members, invites });
  });

  router.post('/:bookId/members', requireRole(db, 'owner'), (req, res) => {
    const body = parse(inviteBody, req.body);
    const { bookId } = req.params;
    // Nothing reveals whether the number has an account: it stays an invitation until accepted.
    db.transaction(() => {
      const member = db.get(
        'SELECT m.user_id FROM membership m JOIN user u ON u.id = m.user_id WHERE m.business_id = ? AND u.phone = ?',
        bookId, body.phone,
      );
      if (member?.user_id === req.userId) throw badRequest('You already own this book');
      if (member) throw badRequest('This person is already a member');
      db.run(
        `INSERT INTO invite (business_id, phone, role, created_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(business_id, phone) DO UPDATE SET role = excluded.role`,
        bookId, body.phone, body.role, Date.now(),
      );
    });
    res.status(201).json({ phone: body.phone, role: body.role });
    // Reaches the invited person only if they already use the app; the owner learns nothing either way.
    const invited = db.get('SELECT id FROM user WHERE phone = ?', body.phone);
    if (invited) {
      const book = db.get('SELECT name FROM business WHERE id = ?', bookId);
      notify(deps, [invited.id], 'invite', { who: displayName(db, req.userId), book: book.name }, { bookId, path: '/account' });
    }
  });

  router.patch('/:bookId/members/:userId', requireRole(db, 'owner'), (req, res) => {
    const body = parse(z.object({ role }), req.body);
    if (req.params.userId === req.userId) throw badRequest('The owner role cannot be changed');
    const { changes } = db.run(
      'UPDATE membership SET role = ? WHERE business_id = ? AND user_id = ?', body.role, req.params.bookId, req.params.userId,
    );
    if (!changes) throw notFound('Member not found');
    if (body.role === 'viewer') revokeLinksOf(db, req.params.bookId, req.params.userId);
    res.json({ userId: req.params.userId, role: body.role });
  });

  router.delete('/:bookId/members/:userId', requireRole(db, 'viewer'), (req, res) => {
    const self = req.params.userId === req.userId;
    if (self && req.role === 'owner') throw badRequest('The owner cannot leave their own book');
    if (!self && req.role !== 'owner') throw forbidden('Only the owner can remove people');
    const { changes } = db.run('DELETE FROM membership WHERE business_id = ? AND user_id = ?', req.params.bookId, req.params.userId);
    if (!changes) throw notFound('Member not found');
    revokeLinksOf(db, req.params.bookId, req.params.userId);
    res.status(204).end();
  });

  router.delete('/:bookId/invites/:phone', requireRole(db, 'owner'), (req, res) => {
    const { phone: number } = parse(z.object({ phone }), req.params);
    db.run('DELETE FROM invite WHERE business_id = ? AND phone = ?', req.params.bookId, number);
    res.status(204).end();
  });

  return router;
}
