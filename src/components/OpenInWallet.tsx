"use client";

import { useEffect, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { WalletReadyState } from "@solana/wallet-adapter-base";
import { isMobileUserAgent, walletBrowseLinks } from "@/lib/deeplink";
import { cn } from "./ui";

/**
 * On a phone with no wallet in the browser, offer to open Keeper inside
 * Phantom or Solflare, where the wallet can connect and sign. Promos are saved
 * in the browser they were made in, and a wallet's in-app browser is a
 * different one, so pages past the builder send the owner to set up there.
 */
export default function OpenInWallet({ path, note, className }: { path?: string; note: string; className?: string }) {
  const { wallets } = useWallet();
  const [links, setLinks] = useState<ReturnType<typeof walletBrowseLinks> | null>(null);
  const installed = wallets.some((w) => w.readyState === WalletReadyState.Installed);

  useEffect(() => {
    if (!isMobileUserAgent(navigator.userAgent)) return;
    setLinks(walletBrowseLinks(path ? new URL(path, window.location.origin).href : window.location.href));
  }, [path]);

  if (!links || installed) return null;
  const btn =
    "inline-flex flex-1 items-center justify-center rounded-full border border-line bg-card px-4 py-2.5 text-sm font-semibold hover:bg-fill/60";
  return (
    <div className={cn("space-y-2", className)}>
      <p className="text-center text-[13px] leading-snug text-muted">{note}</p>
      <div className="flex gap-2">
        <a href={links.phantom} className={btn}>
          Open in Phantom
        </a>
        <a href={links.solflare} className={btn}>
          Open in Solflare
        </a>
      </div>
    </div>
  );
}

/** For pages after the builder: the promo isn't in the wallet app's browser yet. */
export const SET_UP_IN_WALLET =
  "On a phone? Wallets connect inside their own app. Open Keeper there and set this promo up again: promos are saved in the browser you made them in.";
