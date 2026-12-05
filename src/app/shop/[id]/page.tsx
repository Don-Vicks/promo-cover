import PromoDashboard from "@/components/PromoDashboard";

export const metadata = { title: "Your promo · Promo Cover" };

export default async function ShopPromo({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PromoDashboard id={id} />;
}
