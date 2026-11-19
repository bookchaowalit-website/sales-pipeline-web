import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { SITE_URL } from "../lib/site";
import "./globals.css";

// The font variable sits on <html>: the App shell tokens live on :root and read it from there.
const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Deal Desk | Sales Pipeline | Bookchaowalit",
  description: "A small local opportunity register: read the deal, find the friction, move one step. Sample data, saved in your browser.",
  authors: [{ name: "Bookchaowalit", url: "https://bookchaowalit.com" }],
  openGraph: { type: "website", title: "Deal Desk | Sales Pipeline", description: "A small local opportunity register with sample data.", siteName: "Bookchaowalit" },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={geistSans.variable}><body>{children}</body></html>;
}
