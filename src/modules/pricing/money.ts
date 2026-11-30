const formatterCache = new Map<string, Intl.NumberFormat>();

export function currencyFractionDigits(currency: string) {
  return new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;
}

export function formatMoneyMinor(amountMinor: number | null | undefined, currency: string | null | undefined) {
  if (amountMinor === null || amountMinor === undefined || !currency) return null;
  let formatter = formatterCache.get(currency);
  if (!formatter) {
    formatter = new Intl.NumberFormat('en', { style: 'currency', currency });
    formatterCache.set(currency, formatter);
  }
  const divisor = 10 ** currencyFractionDigits(currency);
  return formatter.format(amountMinor / divisor);
}

export function parseMajorToMinor(value: string, currency: string) {
  const normalized = value.trim();
  if (!/^\d+(?:\.\d+)?$/.test(normalized)) throw new Error('Enter a valid non-negative price.');
  const digits = currencyFractionDigits(currency);
  const [whole, fraction = ''] = normalized.split('.');
  if (fraction.length > digits) throw new Error(`${currency} supports ${digits} decimal place${digits === 1 ? '' : 's'}.`);
  const scale = 10n ** BigInt(digits);
  const minor = (BigInt(whole ?? '0') * scale) + BigInt((fraction.padEnd(digits, '0') || '0'));
  if (minor > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error('Price is too large.');
  return Number(minor);
}

export function minorToMajorString(amountMinor: number, currency: string) {
  const digits = currencyFractionDigits(currency);
  const divisor = 10 ** digits;
  return digits === 0 ? String(amountMinor) : (amountMinor / divisor).toFixed(digits);
}
