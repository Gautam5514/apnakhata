/** Amount in words (Indian system) so an extra zero is caught before saving. */

const EN_ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

const HI = [
  '', 'एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ',
  'दस', 'ग्यारह', 'बारह', 'तेरह', 'चौदह', 'पंद्रह', 'सोलह', 'सत्रह', 'अठारह', 'उन्नीस',
  'बीस', 'इक्कीस', 'बाईस', 'तेईस', 'चौबीस', 'पच्चीस', 'छब्बीस', 'सत्ताईस', 'अट्ठाईस', 'उनतीस',
  'तीस', 'इकतीस', 'बत्तीस', 'तैंतीस', 'चौंतीस', 'पैंतीस', 'छत्तीस', 'सैंतीस', 'अड़तीस', 'उनतालीस',
  'चालीस', 'इकतालीस', 'बयालीस', 'तैंतालीस', 'चौवालीस', 'पैंतालीस', 'छियालीस', 'सैंतालीस', 'अड़तालीस', 'उनचास',
  'पचास', 'इक्यावन', 'बावन', 'तिरेपन', 'चौवन', 'पचपन', 'छप्पन', 'सत्तावन', 'अट्ठावन', 'उनसठ',
  'साठ', 'इकसठ', 'बासठ', 'तिरेसठ', 'चौंसठ', 'पैंसठ', 'छियासठ', 'सड़सठ', 'अड़सठ', 'उनहत्तर',
  'सत्तर', 'इकहत्तर', 'बहत्तर', 'तिहत्तर', 'चौहत्तर', 'पचहत्तर', 'छिहत्तर', 'सतहत्तर', 'अठहत्तर', 'उन्यासी',
  'अस्सी', 'इक्यासी', 'बयासी', 'तिरासी', 'चौरासी', 'पचासी', 'छियासी', 'सतासी', 'अट्ठासी', 'नवासी',
  'नब्बे', 'इक्यानवे', 'बानवे', 'तिरानवे', 'चौरानवे', 'पचानवे', 'छियानवे', 'सत्तानवे', 'अट्ठानवे', 'निन्यानवे',
];

const twoDigits = {
  en: (n) => (n < 20 ? EN_ONES[n] : `${EN_TENS[Math.floor(n / 10)]}${n % 10 ? `-${EN_ONES[n % 10]}` : ''}`),
  hi: (n) => HI[n],
};

const UNITS = {
  en: { crore: 'crore', lakh: 'lakh', thousand: 'thousand', hundred: 'hundred', rupee: 'rupees', one: 'rupee', paise: 'paise', and: 'and' },
  hi: { crore: 'करोड़', lakh: 'लाख', thousand: 'हज़ार', hundred: 'सौ', rupee: 'रुपये', one: 'रुपया', paise: 'पैसे', and: 'और' },
};

function integerWords(n, lang) {
  const u = UNITS[lang];
  const parts = [];
  const crore = Math.floor(n / 10_000_000);
  if (crore) parts.push(`${integerWords(crore, lang)} ${u.crore}`);
  let rest = n % 10_000_000;
  for (const [size, name] of [[100_000, u.lakh], [1000, u.thousand]]) {
    const count = Math.floor(rest / size);
    if (count) parts.push(`${twoDigits[lang](count)} ${name}`);
    rest %= size;
  }
  const hundreds = Math.floor(rest / 100);
  if (hundreds) parts.push(`${twoDigits[lang](hundreds)} ${u.hundred}`);
  if (rest % 100) parts.push(twoDigits[lang](rest % 100));
  return parts.join(' ');
}

export function amountInWords(paise, lang = 'en') {
  if (!Number.isFinite(paise) || paise <= 0) return '';
  const l = UNITS[lang] ? lang : 'en';
  const u = UNITS[l];
  const rupees = Math.floor(paise / 100);
  const rest = paise % 100;
  const parts = [];
  if (rupees) parts.push(`${integerWords(rupees, l)} ${rupees === 1 ? u.one : u.rupee}`);
  if (rest) parts.push(`${twoDigits[l](rest)} ${u.paise}`);
  const text = parts.join(` ${u.and} `);
  return text.charAt(0).toUpperCase() + text.slice(1);
}
