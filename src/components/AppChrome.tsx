"use client";

import Image from "next/image";
import { ConciergeWidget } from "@/components/ConciergeWidget";
import { SiteHeader } from "@/components/SiteHeader";
import { LocaleProvider, useLocale } from "@/lib/i18n";

function Footer() {
  const { locale } = useLocale();
  return (
    <footer className="border-t border-line mt-16 pb-16">
      <div className="shell py-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between text-sm muted">
        <Image
          src="/los-ceibos-exchange-wordmark-header.png"
          alt="Los Ceibos Boutique Hotel — Bolivia · US"
          width={1124}
          height={518}
          className="h-14 w-auto rounded-md object-contain"
        />
        <p>
          {locale === "es"
            ? "Sucursal Orlando y hotel Los Ceibos en Tarija"
            : "Orlando sucursal and Los Ceibos hotel in Tarija"}
        </p>
      </div>
    </footer>
  );
}

export function AppChrome({ children }: { children: React.ReactNode }) {
  return (
    <LocaleProvider>
      <SiteHeader />
      <div className="flex-1 pb-8">{children}</div>
      <Footer />
      <ConciergeWidget />
    </LocaleProvider>
  );
}
