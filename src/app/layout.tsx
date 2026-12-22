import type { Metadata } from "next";
import { Fraunces, Outfit } from "next/font/google";
import { AppChrome } from "@/components/AppChrome";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Los Ceibos Exchange",
  description: "Orlando sucursal stays for Bolivian guests, and a 5-day Los Ceibos journey in Tarija.",
  icons: {
    icon: "/los-ceibos-exchange-appicon.png",
    apple: "/los-ceibos-exchange-appicon.png",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${outfit.variable} ${fraunces.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <AppChrome>{children}</AppChrome>
      </body>
    </html>
  );
}
