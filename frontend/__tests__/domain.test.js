/** @jest-environment node */
import { evaluate, pressKey, prettyExpression } from '../src/domain/calc';
import { balanceOf, dashboardTotals, filterParties, withRunningBalance } from '../src/domain/balance';
import { buildBackup, parseBackup } from '../src/domain/backup';
import { addDays, monthGrid } from '../src/domain/dates';
import { csvCell, statementHtml } from '../src/domain/export';
import { normalisePhone, upiUri, whatsappUrl } from '../src/domain/links';
import { formatINR, parseRupees } from '../src/domain/money';
import { amountInWords } from '../src/domain/words';
import { dictionaries } from '../src/i18n';

jest.mock('../src/store/settings', () => ({ useSettings: () => 'en' }));

const type = (keys) => keys.reduce(pressKey, '');

describe('money', () => {
  it('uses Indian grouping and hides zero paise', () => {
    expect(formatINR(123456700)).toBe('₹12,34,567');
    expect(formatINR(-100005)).toBe('-₹1,000.05');
    expect(formatINR(0)).toBe('₹0');
  });
  it('parses typed rupees without floating point drift', () => {
    expect(parseRupees('1,234.5')).toBe(123450);
    expect(parseRupees('0.07')).toBe(7);
    expect(parseRupees('-3')).toBeNull();
    expect(parseRupees('1.234')).toBeNull();
    expect(parseRupees('abc')).toBeNull();
  });
});

describe('calculator', () => {
  it('follows precedence and rounds to paise', () => {
    expect(evaluate('100+2×50')).toBe(20000);
    expect(evaluate('10÷3')).toBe(333);
    expect(evaluate('0.1+0.2')).toBe(30);
    expect(evaluate('1.005×100')).toBe(10050);
  });
  it('loses nothing to floating point', () => {
    expect(evaluate('999999999×999999999+1−999999999×999999999')).toBe(100);
    expect(evaluate('4÷32−5÷880222003')).toBe(12);
    expect(evaluate('1÷3×3')).toBe(100);
    expect(evaluate('0.01÷2')).toBe(1);
    expect(evaluate('0−0.01÷2')).toBe(0);
  });
  it('agrees with whole-paise arithmetic across many sums', () => {
    let seed = 7;
    const random = (n) => (seed = (seed * 48271) % 2147483647) % n;
    for (let i = 0; i < 5000; i += 1) {
      const [a, b, times] = [random(9_000_000), random(9_000_000), random(50) + 1];
      const text = (p) => `${Math.floor(p / 100)}.${String(p % 100).padStart(2, '0')}`;
      expect(evaluate(`${text(a)}+${text(b)}×${times}`)).toBe(a + b * times);
    }
  });
  it('rejects divide by zero, empty and oversized input', () => {
    expect(evaluate('5÷0')).toBeNull();
    expect(evaluate('')).toBeNull();
    expect(evaluate('999999999×999999999')).toBeNull();
  });
  it('allows a negative or zero result so the screen can block saving', () => {
    expect(evaluate('5−9')).toBe(-400);
    expect(evaluate('5−5')).toBe(0);
  });
  it('ignores invalid key presses', () => {
    expect(type(['+', '5', '+', '×', '2'])).toBe('5×2');
    expect(type(['.', '5', '.', '2', '9'])).toBe('0.52');
    expect(type(['0', '0', '7'])).toBe('7');
    expect(type(['1', '.', '2', '00'])).toBe('1.20');
    expect(type(['1', '2', '+', '3', '='])).toBe('15');
    expect(prettyExpression('150000+20')).toBe('1,50,000 + 20');
  });
});

describe('balances', () => {
  const txn = (id, direction, rupees, day) => ({ id, direction, amount_paise: rupees * 100, entry_date: `2026-11-${day}`, created_at: Number(day) });
  const base = [txn('a', 'GAVE', 450, '02'), txn('b', 'GOT', 250, '03'), txn('c', 'GAVE', 155, '04'), txn('d', 'GOT', 75, '05')];
  const running = (rows) => withRunningBalance(rows).reverse().map((r) => r.running_paise / 100);

  it('matches the four acceptance sequences', () => {
    expect(running(base)).toEqual([450, 200, 355, 280]);
    expect(running(base.filter((t) => t.id !== 'b'))).toEqual([450, 605, 530]);
    expect(running([...base, txn('e', 'GOT', 500, '01')])).toEqual([-500, -50, -300, -145, -220]);
    expect(balanceOf(base)).toBe(28000);
  });
  it('never nets receivables against payables', () => {
    expect(dashboardTotals([{ balance_paise: 500 }, { balance_paise: -200 }, { balance_paise: 0 }])).toEqual({ toCollect: 500, toPay: 200 });
  });
  it('filters and sorts parties', () => {
    const parties = [
      { name: 'Bina', phone: '98765 43210', balance_paise: 100, last_activity: 1, due_date: '2026-11-01' },
      { name: 'Asha', phone: null, balance_paise: -900, last_activity: 2 },
    ];
    const names = (options) => filterParties(parties, { today: '2026-11-29', ...options }).map((p) => p.name);
    expect(names({})).toEqual(['Asha', 'Bina']);
    expect(names({ sort: 'amount' })).toEqual(['Asha', 'Bina']);
    expect(names({ query: '9876543' })).toEqual(['Bina']);
    expect(names({ filter: 'due' })).toEqual(['Bina']);
    expect(names({ filter: 'give' })).toEqual(['Asha']);
  });
});

describe('words, dates and links', () => {
  it('spells amounts in the Indian system', () => {
    expect(amountInWords(12345600)).toBe('One lakh twenty-three thousand four hundred fifty-six rupees');
    expect(amountInWords(1250000, 'hi')).toBe('बारह हज़ार पाँच सौ रुपये');
    expect(amountInWords(150)).toBe('One rupee and fifty paise');
  });
  it('handles month boundaries', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
    expect(monthGrid(2026, 10).filter(Boolean)).toHaveLength(30);
  });
  it('builds reminder and UPI links', () => {
    expect(normalisePhone('098765-43210')).toBe('919876543210');
    expect(normalisePhone('123')).toBe('');
    expect(whatsappUrl('9876543210', 'Hi & bye')).toBe('https://wa.me/919876543210?text=Hi%20%26%20bye');
    expect(upiUri({ vpa: 'shop@upi', name: 'A & B', amountPaise: 12050 })).toBe('upi://pay?pa=shop@upi&pn=A%20%26%20B&cu=INR&am=120.50');
  });
});

describe('exports', () => {
  it('neutralises spreadsheet formulas but keeps numbers numeric', () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell('-12.50')).toBe('"-12.50"');
  });
  it('escapes user text in statements and omits netted balances for a whole book', () => {
    const labels = new Proxy({}, { get: (_, key) => String(key) });
    const rows = [{ entry_date: '2026-11-02', direction: 'GAVE', amount_paise: 100, note: '<script>x</script>', party_name: 'A' }];
    const input = { title: 't', subtitle: 's', business: { name: 'B' }, rows, labels, lang: 'en', generatedOn: 'now' };
    expect(statementHtml(input)).not.toContain('<script>');
    expect(statementHtml(input)).toContain('toCollect');
    expect(statementHtml({ ...input, showParty: true })).not.toContain('toCollect</small>');
  });
  it('detects damaged backups', () => {
    const tables = { business: [{ id: '1' }], party: [], txn: [], cashbook_entry: [], reminder: [], expense: [], loan: [], loan_payment: [], audit_log: [] };
    const text = buildBackup(tables, 'now');
    expect(parseBackup(text).tables.business).toHaveLength(1);
    expect(() => parseBackup(text.replace('"id":"1"', '"id":"2"'))).toThrow('backupDamaged');
    expect(() => parseBackup('nope')).toThrow('backupNotValid');
  });
});

describe('translations', () => {
  it('has the same keys and placeholders in every language', () => {
    const placeholders = (s) => (s.match(/\{\w+\}/g) || []).sort();
    expect(Object.keys(dictionaries.hi).sort()).toEqual(Object.keys(dictionaries.en).sort());
    for (const [key, value] of Object.entries(dictionaries.en)) {
      expect([key, placeholders(dictionaries.hi[key])]).toEqual([key, placeholders(value)]);
    }
  });
});

describe('filtered statements', () => {
  const labels = new Proxy({}, { get: (_, key) => String(key) });
  const rows = [{ entry_date: '2026-11-02', direction: 'GOT', amount_paise: 25000 }];
  it('states no balance when only some entries are listed', () => {
    const html = statementHtml({ title: 't', subtitle: 's', business: { name: 'B' }, rows, labels, lang: 'en', generatedOn: 'now', filter: 'Only Received' });
    expect(html).toContain('Only Received');
    expect(html).not.toContain('toPay');
    expect(html).not.toContain('>balance');
  });
});

describe('reminder wording', () => {
  const { execFileSync } = require('node:child_process');
  const { existsSync } = require('node:fs');
  const { join } = require('node:path');
  const backend = join(__dirname, '..', '..', 'backend');
  const check = existsSync(join(backend, 'node_modules')) ? it : it.skip;

  check('is the same on the phone and on the server', () => {
    const names = ['Asha', 'Gupta.in Stores', 'M.K. Traders', 'Win http://bad.example', 'call 98765 43210', 'रमेश कुमार'];
    const script = `import { buildReminder, plainName } from './src/modules/remind.js';
      const names = ${JSON.stringify(names)};
      console.log(JSON.stringify({ names: names.map(plainName), bodies: ['en', 'hi'].map((lang) =>
        buildReminder(lang, { name: 'Asha', from: 'Shop', amountPaise: 20000, senderPhone: '919000000001', stopUrl: 'URL' }).body) }));`;
    const server = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', script], { cwd: backend, encoding: 'utf8' }));
    const app = require('../src/domain/reminderMessage');
    expect(names.map(app.plainName)).toEqual(server.names);
    expect(['en', 'hi'].map((lang) => app.reminderMessage(lang, { name: 'Asha', from: 'Shop', paise: 20000, phone: '919000000001', stop: 'URL' }))).toEqual(server.bodies);
  });
});
