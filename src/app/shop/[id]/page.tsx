import Link from "next/link";
import PromoDashboard from "@/components/PromoDashboard";

export const metadata = { title: "Your promo · Promo Cover" };

export default async function ShopPromo({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <Link href="/" className="text-sm font-medium text-[var(--accent)]">Promo Cover</Link>
      <PromoDashboard id={id} />
    </main>
  );
}
