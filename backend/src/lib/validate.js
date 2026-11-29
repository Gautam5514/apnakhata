import { z } from 'zod';

import { badRequest } from './errors.js';

/**
 * E.164 digits without "+", in one canonical form so that variants of a number
 * share their limits. Ten-digit input is treated as an Indian mobile number.
 */
export function normalisePhone(input) {
  let digits = String(input || '').replace(/\D/g, '').replace(/^0+/, '');
  // "+91 0 98765 43210" and "919876543210" are the same handset.
  if (/^910+\d{10}$/.test(digits)) digits = `91${digits.slice(-10)}`;
  if (digits.length === 10) digits = `91${digits}`;
  if (digits.startsWith('91') && digits.length !== 12) return '';
  return digits.length >= 11 && digits.length <= 15 ? digits : '';
}

export const countryAllowed = (config, digits) => config.smsCountryCodes.some((code) => digits.startsWith(code));

export const phone = z.string().max(24).transform((value, ctx) => {
  const normalised = normalisePhone(value);
  if (!normalised) {
    ctx.addIssue({ code: 'custom', message: 'Enter a valid mobile number' });
    return z.NEVER;
  }
  return normalised;
});

export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}, 'Not a real date');

export function parse(schema, data) {
  const result = schema.safeParse(data ?? {});
  if (!result.success) {
    throw badRequest('Check the highlighted fields', result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })));
  }
  return result.data;
}
