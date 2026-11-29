/**
 * Mirrors the fixed template the server sends (backend/src/modules/remind.js);
 * a test compares the two.
 */
import { formatINR } from './money';

const TEXT = {
  en: {
    body: (v) => `Hi ${v.name}, this is a reminder from ${v.from}: ${v.amount} that you took is still pending. Please pay when you can.`,
    footer: (v) => `Sent through Saakh for +${v.phone}.${v.stop ? ` Stop these messages: ${v.stop}` : ''}`,
  },
  hi: {
    body: (v) => `${v.name} जी, ${v.from} की तरफ़ से याद दिलाना: आपके लिए हुए ${v.amount} अभी बाक़ी हैं। कृपया जल्द चुका दें।`,
    footer: (v) => `Saakh से +${v.phone} के लिए भेजा गया।${v.stop ? ` ये संदेश बंद करें: ${v.stop}` : ''}`,
  },
};

const LINKISH = [
  /[\p{L}\p{M}\p{N}-]{2,}\.[\p{L}\p{M}]{2,}/u,
  /[\p{L}\p{N}-]\.(com|net|org|info|xyz|top|app|biz|online|site|co|in|io|ly|me)(?![\p{L}])/iu,
  /\p{N}+(\.\p{N}+){2,}/u,
  /^(https?|www)\b/i,
];

export function plainName(value) {
  let text = String(value || '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} &'.,()-]/gu, ' ');
  text = text.split(/\s+/).filter((word) => !LINKISH.some((pattern) => pattern.test(word))).join(' ');
  if ((text.match(/\p{N}/gu) || []).length >= 6) text = text.replace(/\p{N}/gu, '');
  return Array.from(text.replace(/\s+/g, ' ').trim()).slice(0, 40).join('');
}

/** `phone` and `stop` add the footer the recipient also sees. */
export function reminderMessage(lang, { name, from, paise, phone, stop }) {
  const text = TEXT[lang] || TEXT.en;
  const values = { name: plainName(name), from: plainName(from), amount: formatINR(paise), phone, stop };
  return phone ? `${text.body(values)}\n${text.footer(values)}` : text.body(values);
}
