import type { Metadata } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import BottomNav from "@/components/BottomNav";
import SkyBackground from "@/components/SkyBackground";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
});
const figtree = Figtree({
  subsets: ["latin"],
  variable: "--font-figtree",
});

export const metadata: Metadata = {
  title: "Catatan wish",
  description: "Pelacak pity Genshin Impact pribadi",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className={`${bricolage.variable} ${figtree.variable}`}>
      <body className="bg-mist pb-24 font-body text-ink antialiased">
        <SkyBackground />
        {children}
        <BottomNav />
      </body>
    </html>
  );
}