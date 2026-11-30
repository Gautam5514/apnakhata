/** The rows that travel between devices and server, and their validation rules. */
import { z } from 'zod';

import { isoDate } from '../lib/validate.js';

const id = z.string().regex(/^[A-Za-z0-9-]{1,64}$/);
const time = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const optionalTime = time.nullable();
const text = (max) => z.string().max(max).nullable();
const amount = z.number().int().positive().max(99_999_999_999);
const version = z.number().int().positive().max(1_000_000_000);
const period = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
const stamps = { created_at: time, updated_at: time, deleted_at: optionalTime };

/** Listed in dependency order: parents come first. */
export const SCHEMAS = {
  business: z.object({ id, name: z.string().trim().min(1).max(60), phone: text(24), address: text(120), upi_vpa: text(100), ...stamps }),
  party: z.object({
    id, business_id: id, kind: z.enum(['CUSTOMER', 'SUPPLIER']), name: z.string().trim().min(1).max(60), phone: text(24),
    email: text(120), address: text(120), reminder_lang: z.enum(['en', 'hi']).nullable(),
    remind_every: z.union([z.literal(0), z.literal(3), z.literal(7), z.literal(30)]).nullable(), remind_from: isoDate.nullable(),
    remind_via: z.enum(['SMS', 'EMAIL', 'BOTH']).nullable(), version, archived_at: optionalTime, ...stamps,
  }),
  txn: z.object({
    id, business_id: id, party_id: id, direction: z.enum(['GAVE', 'GOT']), amount_paise: amount, entry_date: isoDate,
    note: text(500), is_opening: z.union([z.literal(0), z.literal(1)]), version, ...stamps,
  }),
  cashbook_entry: z.object({
    id, business_id: id, direction: z.enum(['IN', 'OUT']), amount_paise: amount, mode: z.enum(['CASH', 'ONLINE']),
    note: text(500), entry_date: isoDate, source_txn_id: id.nullable(), version, ...stamps,
  }),
  reminder: z.object({
    id, business_id: id, party_id: id, due_date: isoDate.nullable(),
    channel: z.enum(['WHATSAPP', 'SMS', 'SHARE', 'LOCAL']).nullable(),
    status: z.enum(['SCHEDULED', 'OPENED', 'DONE', 'CANCELLED']), ...stamps,
  }),
  expense: z.object({
    id, business_id: id, amount_paise: amount,
    category: z.enum(['FOOD', 'TRAVEL', 'RENT', 'BILLS', 'SHOPPING', 'HEALTH', 'EDUCATION', 'OTHER']),
    note: text(500), spent_on: isoDate, version, ...stamps,
  }),
  loan: z.object({
    id, business_id: id, name: z.string().trim().min(1).max(60), lender: text(60),
    kind: z.enum(['VEHICLE', 'HOME', 'PERSONAL', 'EDUCATION', 'OTHER']), emi_paise: amount,
    due_day: z.number().int().min(1).max(31), start_month: period, months: z.number().int().min(1).max(600).nullable(),
    note: text(500), closed_at: optionalTime, version, ...stamps,
  }),
  loan_payment: z.object({
    id, business_id: id, loan_id: id, period, amount_paise: amount, due_paise: amount.nullable().default(null),
    paid_on: isoDate, version, ...stamps,
  }),
};

export const SYNC_TABLES = Object.keys(SCHEMAS);
/** The owner's own money. Staff share a book's ledger and cashbook, never these. */
export const OWNER_ONLY = new Set(['expense', 'loan', 'loan_payment']);
export const COLUMNS = Object.fromEntries(SYNC_TABLES.map((name) => [name, Object.keys(SCHEMAS[name].shape)]));
