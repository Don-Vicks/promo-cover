import { test } from "node:test";
import assert from "node:assert/strict";
import { isMobileUserAgent, walletBrowseLinks } from "./deeplink.ts";

test("wallet links open the same page inside Phantom and Solflare", () => {
  const l = walletBrowseLinks("https://promo-cover.vercel.app/shop/abc?x=1");
  assert.equal(
    l.phantom,
    "https://phantom.app/ul/browse/https%3A%2F%2Fpromo-cover.vercel.app%2Fshop%2Fabc%3Fx%3D1?ref=https%3A%2F%2Fpromo-cover.vercel.app",
  );
  assert.equal(
    l.solflare,
    "https://solflare.com/ul/v1/browse/https%3A%2F%2Fpromo-cover.vercel.app%2Fshop%2Fabc%3Fx%3D1?ref=https%3A%2F%2Fpromo-cover.vercel.app",
  );
});

test("only phones get the wallet links", () => {
  assert.equal(isMobileUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)"), true);
  assert.equal(isMobileUserAgent("Mozilla/5.0 (Linux; Android 15; Pixel 9)"), true);
  assert.equal(isMobileUserAgent("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)"), false);
});
