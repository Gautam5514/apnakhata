/**
 * Tiny calculator for the amount keypad. No eval().
 * Supports + − × ÷ with normal precedence and two decimal places.
 */
import { MAX_PAISE, groupIndian } from './money';

export const OPERATORS = ['+', '−', '×', '÷'];
const isOperator = (ch) => OPERATORS.includes(ch);
const currentNumber = (expr) => /[0-9.]*$/.exec(expr)[0];

/** Returns the next expression after a key press. Invalid presses are ignored. */
export function pressKey(expr, key) {
  if (key === 'C') return '';
  if (key === '⌫') return expr.slice(0, -1);
  if (key === '=') {
    const value = evaluate(expr);
    return value === null || value <= 0 ? expr : paiseToExpression(value);
  }

  const last = expr.slice(-1);
  const number = currentNumber(expr);

  if (isOperator(key)) {
    if (!expr) return expr;
    if (isOperator(last) || last === '.') return expr.slice(0, -1) + key;
    return expr + key;
  }
  if (key === '.') {
    if (number.includes('.')) return expr;
    return number ? `${expr}.` : `${expr}0.`;
  }
  // digits, including "00"
  const [whole, fraction] = number.split('.');
  if (fraction !== undefined) {
    if (fraction.length >= 2) return expr;
    return expr + key.slice(0, 2 - fraction.length);
  }
  if (whole === '0') return key === '00' || key === '0' ? expr : expr.slice(0, -1) + key;
  if (!whole && key === '00') return `${expr}0`;
  if (whole.length + key.length > 9) return expr;
  return expr + key;
}

const ZERO = BigInt(0);
const ONE = BigInt(1);
const TEN = BigInt(10);

/** "12.50" as an exact fraction [numerator, denominator]. */
function fraction(token) {
  const [whole, decimals = ''] = token.split('.');
  let scale = ONE;
  for (let i = 0; i < decimals.length; i += 1) scale *= TEN;
  return [BigInt(whole + decimals), scale];
}

const floorDivide = (a, b) => (a >= ZERO ? a / b : -((-a + b - ONE) / b));

/**
 * Evaluates the expression to integer paise, rounding half up. All arithmetic is
 * exact, so no amount is ever lost to floating point. Returns null when it cannot.
 */
export function evaluate(expr) {
  const cleaned = expr.replace(/[+−×÷.]+$/, '');
  if (!cleaned) return null;
  const tokens = cleaned.match(/\d+(?:\.\d*)?|[+−×÷]/g);
  if (!tokens || tokens.join('') !== cleaned) return null;

  // Terms joined by + and −; each term is a product.
  let total = [ZERO, ONE];
  let term = null;
  let sign = ONE;
  let operator = null;
  const addTerm = () => {
    total = [total[0] * term[1] + sign * term[0] * total[1], total[1] * term[1]];
  };

  for (const token of tokens) {
    if (token === '+' || token === '−') {
      addTerm();
      sign = token === '+' ? ONE : -ONE;
      term = null;
    } else if (token === '×' || token === '÷') {
      operator = token;
    } else {
      const [n, d] = fraction(token);
      if (term === null) term = [n, d];
      else if (operator === '×') term = [term[0] * n, term[1] * d];
      else {
        if (n === ZERO) return null;
        term = [term[0] * d, term[1] * n];
      }
    }
  }
  addTerm();

  const two = BigInt(2);
  const paise = floorDivide(total[0] * BigInt(200) + total[1], total[1] * two);
  const limit = BigInt(MAX_PAISE);
  if (paise > limit || paise < -limit) return null;
  return Number(paise);
}

export function paiseToExpression(paise) {
  const rupees = Math.floor(paise / 100);
  const rest = paise % 100;
  if (!rest) return String(rupees);
  return `${rupees}.${String(rest).padStart(2, '0').replace(/0$/, '')}`;
}

export const hasOperator = (expr) => /[+−×÷]/.test(expr);

/** "1500+200" -> "1,500 + 200" */
export function prettyExpression(expr) {
  return expr
    .replace(/\d+(\.\d*)?/g, (n) => {
      const [whole, fraction] = n.split('.');
      return groupIndian(whole) + (fraction === undefined ? '' : `.${fraction}`);
    })
    .replace(/([+−×÷])/g, ' $1 ');
}
