// Stay within the round-trippable decimal range of the numeric event/export schema.
export function validAmount(value) {
  if (!['number', 'string'].includes(typeof value)) return false;
  const decimal = String(value);
  return /^\d{1,9}(?:\.\d{1,6})?$/.test(decimal) && Number(decimal) > 0;
}

// Shift decimal digits as integers. Never round, infer a concentration or change
// the displayed amount. The largest scaled value can exceed MAX_SAFE_INTEGER.
export function amountKey({amount, unit}, normalizeMass = true) {
  const shifts = {g: 6, mg: 3, mcg: 0};
  if (!normalizeMass || !Object.hasOwn(shifts, unit)) return unit + ':' + amount;
  const [whole, fraction = ''] = String(amount).split('.');
  const millionths = BigInt(whole + fraction.padEnd(6, '0'));
  return 'mass:' + millionths * 10n ** BigInt(shifts[unit]);
}
