const I128_MAX = (1n << 127n) - 1n;
const U64_MAX = (1n << 64n) - 1n;

function decimalParts(input: string) {
  const value = input.trim();
  if (value.length > 300 || !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(value)) {
    throw new Error('Enter a positive decimal without separators or exponents.');
  }
  const [whole, fraction = ''] = value.split('.');
  return { whole, fraction };
}

export function parseUnits(input: string, decimals: number) {
  const { whole, fraction } = decimalParts(input);
  if (fraction.length > decimals) throw new Error(`Use at most ${decimals} decimal places.`);
  const amount = BigInt((whole || '0') + fraction.padEnd(decimals, '0'));
  if (amount <= 0n || amount > I128_MAX) throw new Error('Amount is outside the positive contract range.');
  return amount;
}

export function formatUnits(value: bigint | string, decimals: number) {
  const units = BigInt(value);
  const digits = (units < 0n ? -units : units).toString().padStart(decimals + 1, '0');
  if (!decimals) return units.toString();
  const fraction = digits.slice(-decimals).replace(/0+$/, '');
  return (units < 0n ? '-' : '') + digits.slice(0, -decimals) + (fraction ? '.' + fraction : '');
}

function daysToSeconds(days: string) {
  const { whole, fraction } = decimalParts(days);
  const scale = 10n ** BigInt(fraction.length);
  const numerator = BigInt((whole || '0') + fraction) * 86400n;
  if (!numerator || numerator % scale || numerator / scale > U64_MAX) {
    throw new Error('Enter a duration that equals a positive whole number of seconds within the contract range.');
  }
  return numerator / scale;
}

export function streamSchedule(input: string, decimals: number, days: string, cliffDays: string | null) {
  const deposit = parseUnits(input, decimals);
  const duration = daysToSeconds(days);
  const remainder = deposit % duration;
  if (remainder) {
    const suggestion = deposit >= duration ? deposit - remainder : duration;
    throw new Error(`The deposit must divide evenly across ${duration} seconds. Try ${formatUnits(suggestion, decimals)} for this duration.`);
  }
  const cliffOffset = cliffDays === null ? 0n : daysToSeconds(cliffDays);
  if (cliffOffset > duration) throw new Error('The cliff must fall within the stream duration.');
  return { deposit, duration, rate: deposit / duration, cliffOffset };
}
