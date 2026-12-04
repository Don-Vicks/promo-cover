// Naira per US dollar, from CoinGecko's USDT/NGN price. Used to size cover in
// dollars (payouts are $1 per contract) and show costs in naira. The merchant
// can override it with the rate they actually get.
export async function ngnPerUsd(): Promise<number | null> {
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
