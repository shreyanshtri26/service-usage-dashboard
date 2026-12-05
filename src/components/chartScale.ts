export function niceAxisMax(values: Array<number | null>): number {
  const max = Math.max(0, ...values.filter((value): value is number => value !== null && Number.isFinite(value)));
  if (max === 0) return 1;

  const roughStep = max / 5;
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const normalized = roughStep / magnitude;
  const multiplier = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10;
  const step = multiplier * magnitude;
  return Math.ceil(max / step) * step;
}
