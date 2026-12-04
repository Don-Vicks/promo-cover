import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Promo Cover",
  description: "Run a match-day promo and know the most it can cost you before kickoff.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
