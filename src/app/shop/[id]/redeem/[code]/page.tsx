import Redeem from "@/components/Redeem";

export const metadata = { title: "Redeem a ticket · Promo Cover" };

export default async function RedeemPage({ params }: { params: Promise<{ id: string; code: string }> }) {
  const { id, code } = await params;
  return <Redeem id={id} code={code} />;
}
