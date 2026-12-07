// Deep links that open a page inside a wallet's in-app browser, where the
// wallet is injected. Used on phones, where a normal browser has no wallet.
// Phantom: https://docs.phantom.com/phantom-deeplinks/other-methods/browse
// Solflare: https://docs.solflare.com/solflare/technical/deeplinks/other-methods/browse

export function walletBrowseLinks(pageUrl: string): { phantom: string; solflare: string } {
  const url = encodeURIComponent(pageUrl);
  const ref = encodeURIComponent(new URL(pageUrl).origin);
  return {
    phantom: `https://phantom.app/ul/browse/${url}?ref=${ref}`,
    solflare: `https://solflare.com/ul/v1/browse/${url}?ref=${ref}`,
  };
}

export function isMobileUserAgent(ua: string): boolean {
  return /Android|iPhone|iPad|iPod/i.test(ua);
}
