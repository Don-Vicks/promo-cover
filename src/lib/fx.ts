// Naira per US dollar, from CoinGecko's USDT/NGN price. Used to size cover in
// dollars (payouts are $1 per contract) and show costs in naira. The merchant
// can override it with the rate they actually get.
export async function ngnPerUsd(): Promise<number | null> {
  return (await coingecko()) ?? (await erApi());
}

async function coingecko(): Promise<number | null> {
  try {
    const res = await fetch(
      "https://api.coingecko.com/api/v3/simple/price?ids=tether&vs_currencies=ngn",
      { next: { revalidate: 600 } },
    );
    if (!res.ok) return null;
    const j = (await res.json()) as { tether?: { ngn?: number } };
    return j.tether?.ngn ?? null;
  } catch {
    return null;
  }
}

// Fallback when CoinGecko is down or rate-limited: the official USD/NGN rate from open.er-api.com (keyless).
// Receipts fail closed without a rate, so a second source keeps them checkable.
async function erApi(): Promise<number | null> {
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    const j = (await res.json()) as { rates?: { NGN?: number } };
    const r = j.rates?.NGN;
    return typeof r === "number" && r > 0 ? r : null;
  } catch {
    return null;
  }
}
