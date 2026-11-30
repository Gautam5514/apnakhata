import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';

import { change, rows, seedBook, startServer } from './helpers.js';

describe('sync', () => {
  let app;
  let owner;
  let book;
  let n = 0;
  before(async () => { app = await startServer(); owner = (await app.signIn('9000000001')).token; });
  after(() => app.close());
  beforeEach(async () => { n += 1; book = await seedBook(app, owner, `s${n}`); });

  const push = async (token, ...changes) => (await app.call('POST', '/v1/sync/push', { token, body: { changes } })).data.results;
  const pull = async (token, cursor = 0, limit = 1000) => (await app.call('GET', `/v1/sync/pull?cursor=${cursor}&limit=${limit}`, { token })).data;
  const rev = (id) => book.results.find((r) => r.id === id).rev;

  it('applies parents first and pulls everything back, in pages', async () => {
    const id = `x${n}`;
    const results = await push(owner,
      change('txn', rows.txn(`${id}-t`, `${id}-b`, `${id}-p`)),
      change('party', rows.party(`${id}-p`, `${id}-b`)),
      change('business', rows.business(`${id}-b`)),
    );
    assert.deepEqual(results.map((r) => r.status), ['applied', 'applied', 'applied']);
    let cursor = 0;
    const seen = new Set();
    for (let more = true; more;) {
      const page = await pull(owner, cursor, 2);
      page.changes.forEach((c) => seen.add(c.row.id));
      ({ cursor, hasMore: more } = page);
    }
    assert.ok([`${id}-b`, `${id}-p`, `${id}-t`].every((x) => seen.has(x)));
    assert.equal((await pull(owner, cursor)).changes.length, 0);
  });

  it('is safe to retry after a lost response', async () => {
    const again = await push(owner, change('txn', rows.txn(book.txn, book.book, book.party)));
    assert.equal(again[0].status, 'applied');
    assert.equal(again[0].rev, rev(book.txn));
    assert.equal(app.db.get('SELECT COUNT(*) AS c FROM audit_log WHERE entity_id = ?', book.txn).c, 1);
  });

  it('keeps the server row when an older edit arrives', async () => {
    const base = rev(book.txn);
    const [first] = await push(owner, change('txn', rows.txn(book.txn, book.book, book.party, { amount_paise: 100, version: 2 }), base));
    assert.equal(first.status, 'applied');
    const [second] = await push(owner, change('txn', rows.txn(book.txn, book.book, book.party, { amount_paise: 999, version: 3 }), base));
    assert.equal(second.status, 'conflict');
    assert.equal(second.row.amount_paise, 100);
  });

  it('rejects invalid rows without losing the valid ones', async () => {
    const results = await push(owner,
      change('txn', rows.txn(`${book.txn}-bad`, book.book, book.party, { amount_paise: 0 })),
      change('txn', rows.txn(`${book.txn}-date`, book.book, book.party, { entry_date: '2026-02-30' })),
      change('txn', rows.txn(`${book.txn}-orphan`, book.book, 'nobody')),
      change('txn', rows.txn(`${book.txn}-good`, book.book, book.party)),
    );
    const by = Object.fromEntries(results.map((r) => [r.id.split('-').pop(), r.reason || r.status]));
    assert.deepEqual(by, { bad: 'invalid', date: 'invalid', orphan: 'missing_parent', good: 'applied' });
  });

  it('keeps users apart', async () => {
    const stranger = (await app.signIn('9000000099')).token;
    assert.equal((await pull(stranger)).changes.length, 0);
    const results = await push(stranger,
      change('party', rows.party(book.party, book.book, { name: 'Hijacked' }), rev(book.party)),
      change('txn', rows.txn(`${book.txn}-evil`, book.book, book.party)),
      change('business', rows.business(book.book, { name: 'Mine now' }), rev(book.book)),
    );
    assert.ok(results.every((r) => r.status === 'rejected' && r.reason === 'forbidden' && !r.row));
    assert.equal((await app.call('GET', `/v1/books/${book.book}/parties`, { token: stranger })).status, 404);

    // Nor may a stranger pull a victim's party into their own book.
    const own = await seedBook(app, stranger, `st${n}`);
    const [steal] = await push(stranger, change('party', rows.party(book.party, own.book), rev(book.party)));
    assert.equal(steal.reason, 'forbidden');
    const [link] = await push(stranger, change('txn', rows.txn(`${own.txn}-2`, own.book, book.party)));
    assert.equal(link.reason, 'missing_parent');
  });

  it('syncs expenses, loans and payments, and checks their parents', async () => {
    const results = await push(owner,
      change('loan_payment', rows.payment(`${n}-pay`, book.book, `${n}-loan`)),
      change('loan', rows.loan(`${n}-loan`, book.book)),
      change('expense', rows.expense(`${n}-exp`, book.book)),
      change('loan_payment', rows.payment(`${n}-lost`, book.book, 'no-loan')),
      change('loan', rows.loan(`${n}-bad`, book.book, { due_day: 40 })),
    );
    const by = Object.fromEntries(results.map((r) => [r.id.split('-').pop(), r.reason || r.status]));
    assert.deepEqual(by, { loan: 'applied', exp: 'applied', pay: 'applied', lost: 'missing_parent', bad: 'invalid' });
    const stranger = (await app.signIn('9000000088')).token;
    const [denied] = await push(stranger, change('expense', rows.expense(`${n}-intruder`, book.book)));
    assert.equal(denied.reason, 'forbidden');
  });

  it('keeps one scheduled due date and one linked cash row, newest first', async () => {
    await push(owner, change('reminder', rows.reminder(`${n}-r1`, book.book, book.party)));
    await push(owner, change('reminder', rows.reminder(`${n}-r2`, book.book, book.party, { due_date: '2026-12-09' })));
    assert.deepEqual(
      app.db.all('SELECT id, status FROM reminder WHERE party_id = ? ORDER BY id', book.party).map((r) => r.status),
      ['CANCELLED', 'SCHEDULED'],
    );
    await push(owner, change('cashbook_entry', rows.cash(`${n}-c1`, book.book, { source_txn_id: book.txn })));
    const [second] = await push(owner, change('cashbook_entry', rows.cash(`${n}-c2`, book.book, { source_txn_id: book.txn })));
    assert.equal(second.status, 'applied');
    assert.equal(app.db.get('SELECT COUNT(*) AS c FROM cashbook_entry WHERE source_txn_id = ? AND deleted_at IS NULL', book.txn).c, 1);
  });
});

describe('staff roles', () => {
  let app;
  let owner;
  let book;
  before(async () => {
    app = await startServer();
    owner = (await app.signIn('9000000001')).token;
    book = await seedBook(app, owner);
  });
  after(() => app.close());

  const members = (token, body) => app.call('POST', `/v1/books/${book.book}/members`, { token, body });

  it('invites by phone, sends the whole book, and enforces each role', async () => {
    const early = (await app.signIn('9000000002')).token;
    const cursor = (await app.call('GET', '/v1/sync/pull', { token: early })).data.cursor;
    assert.equal((await members(owner, { phone: '9000000002', role: 'viewer' })).status, 201);
    assert.equal((await members(owner, { phone: '9000000003', role: 'editor' })).status, 201);

    // nothing is shared until the invited person accepts
    assert.equal((await app.call('GET', `/v1/sync/pull?cursor=${cursor}`, { token: early })).data.changes.length, 0);
    const pending = (await app.call('GET', '/v1/invites', { token: early })).data.invites;
    assert.equal(pending[0].role, 'viewer');
    assert.equal((await app.call('POST', `/v1/invites/${book.book}/accept`, { token: early })).status, 204);
    // after accepting: receives old rows even with an up-to-date cursor
    const joined = (await app.call('GET', `/v1/sync/pull?cursor=${cursor}`, { token: early })).data;
    assert.equal(joined.changes.length, 3);
    assert.equal(joined.books[0].role, 'viewer');
    // a number invited before it had an account can accept after signing up
    const editor = (await app.signIn('9000000003')).token;
    assert.equal((await app.call('GET', '/v1/books', { token: editor })).data.books.length, 0);
    await app.call('POST', `/v1/invites/${book.book}/accept`, { token: editor });
    assert.equal((await app.call('GET', '/v1/books', { token: editor })).data.books[0].role, 'editor');

    const edit = (token, id) => app.call('POST', '/v1/sync/push', { token, body: { changes: [change('txn', rows.txn(id, book.book, book.party))] } });
    assert.equal((await edit(early, 'v-1')).data.results[0].reason, 'forbidden');
    assert.equal((await edit(editor, 'e-1')).data.results[0].status, 'applied');

    // a viewer's change to an existing row comes back with the server copy
    const attempt = await app.call('POST', '/v1/sync/push', {
      token: early,
      body: { changes: [change('txn', rows.txn(book.txn, book.book, book.party, { amount_paise: 1 }), 1)] },
    });
    assert.equal(attempt.data.results[0].row.amount_paise, 45000);

    assert.equal((await members(editor, { phone: '9000000004', role: 'editor' })).status, 403);

    const list = (await app.call('GET', `/v1/books/${book.book}/members`, { token: owner })).data.members;
    const viewerId = list.find((m) => m.role === 'viewer').userId;
    assert.equal((await app.call('DELETE', `/v1/books/${book.book}/members/${viewerId}`, { token: owner })).status, 204);
    assert.equal((await app.call('GET', '/v1/sync/pull', { token: early })).data.changes.length, 0);
  });

  it('keeps the owner\'s loans and expenses away from staff', async () => {
    const send = async (token, ...changes) => (await app.call('POST', '/v1/sync/push', { token, body: { changes } })).data.results;
    const [loan] = await send(owner, change('loan', rows.loan('o-loan', book.book)));
    await send(owner, change('loan_payment', rows.payment('o-pay', book.book, 'o-loan')), change('expense', rows.expense('o-exp', book.book)));

    await members(owner, { phone: '9000000005', role: 'editor' });
    const staff = (await app.signIn('9000000005')).token;
    await app.call('POST', `/v1/invites/${book.book}/accept`, { token: staff });

    const seen = (await app.call('GET', '/v1/sync/pull', { token: staff })).data.changes.map((c) => c.entity);
    assert.ok(seen.includes('party') && seen.includes('txn'), 'the ledger is shared');
    assert.deepEqual(seen.filter((e) => ['loan', 'loan_payment', 'expense'].includes(e)), []);

    // neither new rows nor edits are accepted, and a refusal hands nothing back
    const results = await send(
      staff,
      change('expense', rows.expense('staff-exp', book.book)),
      change('loan', rows.loan('o-loan', book.book, { name: 'Changed' }), loan.rev),
      change('loan', rows.loan('o-loan', book.book, { name: 'Stale' }), 1),
    );
    assert.ok(results.every((r) => r.status === 'rejected' && r.reason === 'forbidden' && !r.row));
    // an identical row must not confirm what the owner stored
    const [probe] = await send(staff, change('loan', rows.loan('o-loan', book.book)));
    assert.equal(probe.reason, 'forbidden');

    const mine = (await app.call('GET', '/v1/sync/pull', { token: owner })).data.changes.map((c) => c.entity);
    assert.ok(['loan', 'loan_payment', 'expense'].every((e) => mine.includes(e)), 'the owner still gets them');
  });
});
