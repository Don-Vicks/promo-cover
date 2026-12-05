// Server-side loading shared by the landing page and the setup page.
import { listMatches } from "./jupiter";
import { ngnPerUsd } from "./fx";
import { attachGames, chooseMatches, toOption, type MatchOption, type Snapshot } from "./matches";
import { gamesFor } from "./espn";
import snapshot from "./snapshot.json";

export type LoadedMatches = { matches: MatchOption[]; snapshotAt: string | null; rate: number | null };

/** Live Jupiter matches (or the dated snapshot), dressed with ESPN facts, plus the live ₦/$ rate. */
export async function loadMatches(): Promise<LoadedMatches> {
  const [live, rate] = await Promise.all([
    listMatches(process.env.JUP_API_KEY)
      .then((ms) => ms.slice(0, 40).map(toOption))
      .catch((e) => {
        console.error("[matches]", e instanceof Error ? e.message : e);
        return null;
      }),
    ngnPerUsd(),
  ]);
  const chosen = chooseMatches(live, snapshot as Snapshot);
  // Crests, short names and form from ESPN. Display only; any failure leaves plain matches.
  const matches = await gamesFor(chosen.matches)
    .then((games) => attachGames(chosen.matches, games))
    .catch(() => chosen.matches);
  return { matches, snapshotAt: chosen.snapshotAt, rate };
}
