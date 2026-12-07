import type { Metadata } from "next";
import { ButtonLink, Card, HeroBand, Logo } from "@/components/ui";

export const metadata: Metadata = { title: "Not found · Keeper" };

/** A broken or cut-off link, most often a ticket or receipt link copied from a message. */
export default function NotFound() {
  return (
    <>
      <HeroBand className="px-5 pb-10 pt-5">
        <Logo />
      </HeroBand>
      <main className="mx-auto max-w-xl px-4 py-8">
        <Card>
          <p className="font-semibold">This link doesn&rsquo;t open a promo</p>
          <p className="mt-1 text-sm text-muted">
            It may be cut short. If a shop sent you a ticket or receipt, open the whole link from their message, or scan the QR code
            on their poster again.
          </p>
          <ButtonLink href="/" className="mt-4">Go to Keeper</ButtonLink>
        </Card>
      </main>
    </>
  );
}
