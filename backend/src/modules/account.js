import { Router } from 'express';
import { z } from 'zod';

import { parse } from '../lib/validate.js';
import { removeFiles } from './attachments.js';
import { SYNC_TABLES } from './syncSchema.js';

const deviceBody = z.object({
  token: z.string().regex(/^[\w:.-]{20,4096}$/),
  platform: z.enum(['android']),
  lang: z.enum(['en', 'hi']).default('en'),
});

/** Mounted at /v1/me. */
export function accountRoutes({ db, config }) {
  const router = Router();
  const me = (userId) => db.get('SELECT id, phone, email, name, created_at FROM user WHERE id = ?', userId);

  router.get('/', (req, res) => res.json({ user: me(req.userId) }));

  router.patch('/', (req, res) => {
    const { name } = parse(z.object({ name: z.string().trim().min(1).max(60) }), req.body);
    db.run('UPDATE user SET name = ? WHERE id = ?', name, req.userId);
    res.json({ user: me(req.userId) });
  });

  /** This phone asks for push notifications. A token belongs to one session at a time. */
  router.put('/device', (req, res) => {
    const { token, platform, lang } = parse(deviceBody, req.body);
    const now = Date.now();
    db.transaction(() => {
      db.run('DELETE FROM device WHERE session_id = ? AND token != ?', req.sessionId, token);
      db.run(
        `INSERT INTO device (token, user_id, session_id, platform, lang, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(token) DO UPDATE SET user_id = excluded.user_id, session_id = excluded.session_id, platform = excluded.platform,
           lang = excluded.lang, updated_at = excluded.updated_at`,
        token, req.userId, req.sessionId, platform, lang, now, now,
      );
    });
    res.status(204).end();
  });

  router.delete('/device', (req, res) => {
    db.run('DELETE FROM device WHERE session_id = ?', req.sessionId);
    res.status(204).end();
  });

  /** Everything held about the books this person owns. */
  router.get('/export', (req, res) => {
    const books = db.all('SELECT id FROM business WHERE owner_id = ?', req.userId).map((b) => b.id);
    const data = {};
    for (const table of [...SYNC_TABLES, 'audit_log']) {
      const column = table === 'business' ? 'id' : 'business_id';
      data[table] = books.flatMap((id) => db.all(`SELECT * FROM ${table} WHERE ${column} = ?`, id));
    }
    res.attachment('saakh-account-export.json').json({ exportedAt: new Date().toISOString(), user: me(req.userId), data });
  });

  /** Permanently removes the account, owned books, their history and photos. */
  router.delete('/', async (req, res) => {
    parse(z.object({ confirm: z.literal('DELETE') }), req.body);
    const files = db.transaction(() => {
      const names = db.all(
        'SELECT a.file_name FROM attachment a JOIN business b ON b.id = a.business_id WHERE b.owner_id = ?', req.userId,
      ).map((r) => r.file_name);
      const { phone } = me(req.userId);
      db.run('UPDATE audit_log SET user_id = NULL WHERE user_id = ?', req.userId);
      db.run('UPDATE share_link SET created_by = NULL WHERE created_by = ?', req.userId);
      if (phone) db.run('DELETE FROM invite WHERE phone = ?', phone);
      db.run('DELETE FROM user WHERE id = ?', req.userId);
      return names;
    });
    await removeFiles(config, files);
    res.status(204).end();
  });

  return router;
}
