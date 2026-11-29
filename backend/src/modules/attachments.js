/** Bill photos, stored on disk under random names and served only to book members. */
import { Router, raw } from 'express';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import { newId } from '../lib/crypto.js';
import { badRequest, notFound } from '../lib/errors.js';
import { requireRole } from '../middleware/auth.js';

/** The file's own bytes decide its type; the client's header is not trusted. */
export function sniffImage(buffer) {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return { mime: 'image/jpeg', ext: 'jpg' };
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { mime: 'image/png', ext: 'png' };
  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return { mime: 'image/webp', ext: 'webp' };
  return null;
}

export const removeFiles = (config, names) =>
  Promise.all(names.map((name) => rm(join(config.uploadDir, name), { force: true })));

/** Mounted at /v1/books. */
export function attachmentRoutes({ db, config }) {
  const router = Router();
  const path = '/:bookId/entries/:txnId/photo';
  const find = (req) => db.get('SELECT * FROM attachment WHERE txn_id = ? AND business_id = ?', req.params.txnId, req.params.bookId);

  router.put(path, requireRole(db, 'editor'), raw({ type: () => true, limit: config.maxUploadBytes }), async (req, res) => {
    const txn = db.get('SELECT id FROM txn WHERE id = ? AND business_id = ?', req.params.txnId, req.params.bookId);
    if (!txn) throw notFound('Entry not found');
    const kind = Buffer.isBuffer(req.body) ? sniffImage(req.body) : null;
    if (!kind) throw badRequest('Send a JPEG, PNG or WebP image');
    const fileName = `${newId()}.${kind.ext}`;
    await mkdir(config.uploadDir, { recursive: true });
    await writeFile(join(config.uploadDir, fileName), req.body, { flag: 'wx' });
    const previous = find(req);
    db.run(
      `INSERT INTO attachment (txn_id, business_id, file_name, mime, size, created_at) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(txn_id) DO UPDATE SET file_name = excluded.file_name, mime = excluded.mime, size = excluded.size,
         business_id = excluded.business_id, created_at = excluded.created_at`,
      txn.id, req.params.bookId, fileName, kind.mime, req.body.length, Date.now(),
    );
    if (previous) await removeFiles(config, [previous.file_name]);
    res.status(201).json({ size: req.body.length, mime: kind.mime });
  });

  router.get(path, requireRole(db, 'viewer'), (req, res, next) => {
    const row = find(req);
    if (!row) throw notFound('No photo for this entry');
    res.type(row.mime).set('Cache-Control', 'private, max-age=3600');
    res.sendFile(resolve(config.uploadDir, row.file_name), { dotfiles: 'allow' }, (error) => error && next(error));
  });

  router.delete(path, requireRole(db, 'editor'), async (req, res) => {
    const row = find(req);
    if (!row) throw notFound('No photo for this entry');
    db.run('DELETE FROM attachment WHERE txn_id = ?', row.txn_id);
    await removeFiles(config, [row.file_name]);
    res.status(204).end();
  });

  return router;
}
