import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Kabadiwala — Sell your scrap online, earn instantly",
    template: "%s · Kabadiwala",
  },
  description:
    "Post your scrap, get bids from verified kabadiwalas, and get paid straight into your Kabadiwala wallet. Paper, plastic, metal, e-waste, batteries and more.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
