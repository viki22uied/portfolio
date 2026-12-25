/** Black-Scholes price of a European call with no dividend. */
export function callPrice(spot: number, strike: number, years: number, rate: number, vol: number) {
  const sd = vol * Math.sqrt(years);
  const d1 = (Math.log(spot / strike) + (rate + vol * vol / 2) * years) / sd;
  return spot * normalCdf(d1) - strike * Math.exp(-rate * years) * normalCdf(d1 - sd);
}

/** Abramowitz and Stegun 26.2.17, good to 7.5e-8. */
function normalCdf(x: number) {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const tail = Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI)
    * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return x > 0 ? 1 - tail : tail;
}
