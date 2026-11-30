/** Pure builders for statement PDFs (HTML) and CSV files. */
import { GAVE, sumByDirection } from './balance';
import { formatDate } from './dates';
import { formatINR, paiseToDecimal } from './money';

export const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

/** Quote every cell and neutralise spreadsheet formula injection. */
export function csvCell(value) {
  let text = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(text) && !/^-?\d+(\.\d+)?$/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

/** BOM keeps Hindi readable in Excel. */
export const toCSV = (rows) => `﻿${rows.map((r) => r.map(csvCell).join(',')).join('\r\n')}`;

export function ledgerCSV(rows, labels) {
  return toCSV([
    [labels.date, labels.party, labels.note, labels.gave, labels.got],
    ...rows.map((r) => [
      r.entry_date,
      r.party_name,
      r.note || '',
      r.direction === GAVE ? paiseToDecimal(r.amount_paise) : '',
      r.direction === GAVE ? '' : paiseToDecimal(r.amount_paise),
    ]),
  ]);
}

/**
 * @param {{ title: string, subtitle: string, business: {name: string, phone?: string},
 *   rows: Array<any>, labels: Record<string,string>, lang: string, showParty?: boolean,
 *   opening?: number, generatedOn: string }} input
 * `rows` must be oldest first.
 */
export function statementHtml({ title, subtitle, business, rows, labels, lang, showParty = false, opening = 0, generatedOn, filter = '' }) {
  // A balance is only true when every entry of one account is listed.
  const showBalance = !showParty && !filter;
  const totals = sumByDirection(rows);
  const closing = opening + totals.net;
  let running = opening;
  const body = rows
    .map((r) => {
      running += r.direction === GAVE ? r.amount_paise : -r.amount_paise;
      const detail = [showParty ? r.party_name : '', r.note].filter(Boolean).join(' · ');
      return `<tr>
        <td class="nowrap">${escapeHtml(formatDate(r.entry_date, lang))}</td>
        <td>${escapeHtml(detail || '—')}</td>
        <td class="num gave">${r.direction === GAVE ? formatINR(r.amount_paise) : ''}</td>
        <td class="num got">${r.direction === GAVE ? '' : formatINR(r.amount_paise)}</td>
        ${!showBalance ? '' : `<td class="num">${formatINR(Math.abs(running))} <small>${running > 0 ? escapeHtml(labels.toCollect) : running < 0 ? escapeHtml(labels.toPay) : ''}</small></td>`}
      </tr>`;
    })
    .join('');

  const closingLabel = closing > 0 ? labels.toCollect : closing < 0 ? labels.toPay : labels.settled;

  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>
    @page { margin: 28px; }
    * { box-sizing: border-box; }
    body { font-family: -apple-system, 'Noto Sans', 'Noto Sans Devanagari', Roboto, sans-serif; color: #1C2128; margin: 24px; font-size: 12px; }
    header { display: flex; justify-content: space-between; border-bottom: 3px solid #0F57AE; padding-bottom: 12px; }
    h1 { font-size: 20px; margin: 0 0 2px; color: #0F57AE; }
    .muted { color: #666D79; }
    .totals { display: flex; gap: 10px; margin: 16px 0; }
    .box { flex: 1; border: 1px solid #E3E7ED; border-radius: 10px; padding: 10px 12px; }
    .box b { display: block; font-size: 17px; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; }
    thead { display: table-header-group; }
    th { text-align: left; background: #EEF1F6; padding: 8px; font-size: 11px; }
    td { padding: 8px; border-bottom: 1px solid #E3E7ED; vertical-align: top; }
    tr { page-break-inside: avoid; }
    .num { text-align: right; white-space: nowrap; }
    .nowrap { white-space: nowrap; }
    .gave { color: #C8192F; } .got { color: #13753D; }
    footer { margin-top: 18px; color: #666D79; font-size: 10px; }
  </style></head><body>
    <header>
      <div><h1>${escapeHtml(title)}</h1><div class="muted">${escapeHtml(subtitle)}</div>${filter ? `<div><b>${escapeHtml(filter)}</b></div>` : ''}</div>
      <div style="text-align:right"><b>${escapeHtml(business.name)}</b><div class="muted">${escapeHtml(business.phone || '')}</div></div>
    </header>
    <div class="totals">
      ${opening ? `<div class="box">${escapeHtml(labels.opening)}<b>${formatINR(opening)}</b></div>` : ''}
      <div class="box">${escapeHtml(labels.gave)}<b class="gave">${formatINR(totals.gave)}</b></div>
      <div class="box">${escapeHtml(labels.got)}<b class="got">${formatINR(totals.got)}</b></div>
      ${filter ? '' : showParty
        ? `<div class="box">${escapeHtml(labels.net)}<b>${formatINR(totals.net, { sign: true })}</b></div>`
        : `<div class="box">${escapeHtml(labels.balance)} · ${escapeHtml(closingLabel)}<b class="${closing > 0 ? 'gave' : closing < 0 ? 'got' : ''}">${formatINR(Math.abs(closing))}</b></div>`}
    </div>
    <table><thead><tr>
      <th>${escapeHtml(labels.date)}</th><th>${escapeHtml(labels.details)}</th>
      <th class="num">${escapeHtml(labels.gave)}</th><th class="num">${escapeHtml(labels.got)}</th>
      ${!showBalance ? '' : `<th class="num">${escapeHtml(labels.balance)}</th>`}
    </tr></thead><tbody>${body}</tbody></table>
    <footer>${escapeHtml(generatedOn)} · Saakh</footer>
  </body></html>`;
}
