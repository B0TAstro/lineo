/** Each tap goes to the next speed: x1, x0,5, x0,25, then x1 again */
export const RATES = [1, 0.5, 0.25] as const;
export type Rate = (typeof RATES)[number];

export const nextRate = (rate: Rate): Rate => RATES[(RATES.indexOf(rate) + 1) % RATES.length] ?? 1;
export const rateLabel = (rate: Rate) => `x${String(rate).replace('.', ',')}`;
