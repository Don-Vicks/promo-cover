"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { listPromos } from "@/lib/store";
import type { PromoRecord } from "@/lib/promo";
import { kickoffLabel, outcomePhrase } from "@/lib/format";
import { Card, Crest, Kicker } from "./ui";

/** Returning shops: their saved promos, straight from this browser. Renders nothing for first-timers. */
export default function YourPromos({ className }: { className?: string }) {
  const [mine, setMine] = useState<PromoRecord[]>([]);
  useEffect(() => setMine(listPromos().slice(0, 3)), []);
  if (mine.length === 0) return null;
  return (
    <Card className={className}>
      <Kicker>Welcome back · your promos</Kicker>
      <ul className="mt-2 divide-y divide-line">
        {mine.map((p) => (
          <li key={p.id}>
            <Link href={`/shop/${p.id}`} className="flex items-center justify-between gap-3 py-3 text-sm">
              <span className="flex min-w-0 items-center gap-3">
                {p.teams && (
                  <span className="flex -space-x-1.5">
                    <Crest logo={p.teams.home.logo} name={p.teams.home.name} size={26} className="ring-2 ring-card" />
                    <Crest logo={p.teams.away.logo} name={p.teams.away.name} size={26} className="ring-2 ring-card" />
                  </span>
                )}
                <span className="min-w-0">
                  <span className="block truncate font-semibold">Free if {outcomePhrase(p.outcomeName ?? p.outcome)}</span>
                  <span className="block truncate text-muted">{p.shop} · {kickoffLabel(p.kickoff)}</span>
                </span>
              </span>
              <ArrowRight className="size-4 shrink-0 text-muted" />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
