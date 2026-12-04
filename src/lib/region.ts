// Jupiter Prediction refuses buy orders from these countries. Quotes are public
// market data and stay visible everywhere; buying follows Jupiter's terms.
export const BLOCKED_COUNTRIES = new Set(["US", "KR", "AU"]);

/** Country from Vercel's edge header, or null when unknown (local dev). */
export function visitorCountry(headers: Headers): string | null {
  const c = headers.get("x-vercel-ip-country");
  return c ? c.toUpperCase() : null;
}

export function buyingBlocked(headers: Headers): boolean {
  const c = visitorCountry(headers);
  return c !== null && BLOCKED_COUNTRIES.has(c);
}

export const BLOCKED_MESSAGE = "Buying cover isn't available in your country. Quotes are shown for reference.";
