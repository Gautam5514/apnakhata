/** Read-only ledger views for other clients such as a web dashboard. */
import { Router } from 'express';
import { z } from 'zod';

import { notFound } from '../lib/errors.js';
import { csvCell, paiseToDecimal, withRunningBalance } from '../lib/ledger.js';
import { isoDate, parse } from '../lib/validate.js';
import { requireRole } from '../middleware/auth.js';

export function listParties(db, bookId, kind) {
  return db.all(
    `SELECT p.id, p.kind, p.name, p.phone, p.archived_at,
       COALESCE(SUM(CASE t.direction WHEN 'GAVE' THEN t.amount_paise WHEN 'GOT' THEN -t.amount_paise END), 0) AS balance_paise
     FROM party p LEFT JOIN txn t ON t.party_id = p.id AND t.deleted_at IS NULL
     WHERE p.business_id = ? AND p.deleted_at IS NULL ${kind ? 'AND p.kind = ?' : ''}
     GROUP BY p.id ORDER BY p.name`,
    ...(kind ? [bookId, kind] : [bookId]),
  );
}

export function findParty(db, bookId, partyId) {
  const party = db.get('SELECT * FROM party WHERE id = ? AND business_id = ? AND deleted_at IS NULL', partyId, bookId);
  if (!party) throw notFound('Account not found');
  return party;
}

export const listEntries = (db, partyId) =>
  withRunningBalance(db.all(
    `SELECT id, direction, amount_paise, entry_date, note, is_opening, created_at FROM txn
     WHERE party_id = ? AND deleted_at IS NULL ORDER BY entry_date, created_at, id`,
    partyId,
  ));

/** Mounted at /v1/books. */
export function reportRoutes({ db }) {
  const router = Router();
  const viewer = requireRole(db, 'viewer');

  router.get('/:bookId/summary', viewer, (req, res) => {
    const summary = { CUSTOMER: { toCollect: 0, toPay: 0 }, SUPPLIER: { toCollect: 0, toPay: 0 } };
    // Receivables and payables are never netted against each other.
    for (const p of listParties(db, req.params.bookId)) {
      if (p.balance_paise > 0) summary[p.kind].toCollect += p.balance_paise;
      else summary[p.kind].toPay -= p.balance_paise;
    }
    res.json({ customers: summary.CUSTOMER, suppliers: summary.SUPPLIER });
  });

  router.get('/:bookId/parties', viewer, (req, res) => {
    const { kind } = parse(z.object({ kind: z.enum(['CUSTOMER', 'SUPPLIER']).optional() }), req.query);
    res.json({ parties: listParties(db, req.params.bookId, kind) });
  });

  router.get('/:bookId/parties/:partyId/ledger', viewer, (req, res) => {
    const party = findParty(db, req.params.bookId, req.params.partyId);
    const entries = listEntries(db, party.id);
    res.json({
      party: { id: party.id, name: party.name, kind: party.kind },
      balance_paise: entries.at(-1)?.running_paise ?? 0,
      entries: entries.reverse(),
    });
  });

  router.get('/:bookId/cashbook', viewer, (req, res) => {
    const { date } = parse(z.object({ date: isoDate }), req.query);
    const { bookId } = req.params;
    const rows = db.all(
      'SELECT id, direction, amount_paise, mode, note, entry_date FROM cashbook_entry WHERE business_id = ? AND entry_date = ? AND deleted_at IS NULL ORDER BY created_at',
      bookId, date,
    );
    const opening = db.get(
      `SELECT COALESCE(SUM(CASE direction WHEN 'IN' THEN amount_paise ELSE -amount_paise END), 0) AS value
       FROM cashbook_entry WHERE business_id = ? AND mode = 'CASH' AND entry_date < ? AND deleted_at IS NULL`,
      bookId, date,
    ).value;
    const closing = rows.filter((r) => r.mode === 'CASH').reduce((sum, r) => sum + (r.direction === 'IN' ? r.amount_paise : -r.amount_paise), opening);
    res.json({ date, opening_paise: opening, closing_paise: closing, entries: rows });
  });

  router.get('/:bookId/report.csv', viewer, (req, res) => {
    const { from = '0000-01-01', to = '9999-12-31' } = parse(z.object({ from: isoDate.optional(), to: isoDate.optional() }), req.query);
    const rows = db.all(
      `SELECT t.entry_date, p.name, t.note, t.direction, t.amount_paise FROM txn t JOIN party p ON p.id = t.party_id
       WHERE t.business_id = ? AND t.deleted_at IS NULL AND p.deleted_at IS NULL AND t.entry_date BETWEEN ? AND ?
       ORDER BY t.entry_date, t.created_at`,
      req.params.bookId, from, to,
    );
    const lines = [
      ['Date', 'Name', 'Note', 'Gave', 'Received'],
      ...rows.map((r) => [r.entry_date, r.name, r.note, r.direction === 'GAVE' ? paiseToDecimal(r.amount_paise) : '', r.direction === 'GOT' ? paiseToDecimal(r.amount_paise) : '']),
    ];
    res.attachment('report.csv').type('text/csv; charset=utf-8').send(`﻿${lines.map((l) => l.map(csvCell).join(',')).join('\r\n')}`);
  });

  return router;
}
