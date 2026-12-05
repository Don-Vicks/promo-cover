import Poster from "@/components/Poster";

export const metadata = { title: "Promo poster · Promo Cover" };

export default async function PosterPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Poster id={id} />;
}
