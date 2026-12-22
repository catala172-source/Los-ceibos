"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale } from "@/lib/i18n";
import { moduleLabel, navModules } from "@/lib/modules";

export function SiteHeader() {
  const pathname = usePathname();
  const host = pathname.startsWith("/host");
  const { locale, setLocale, t } = useLocale();

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-[rgba(244,238,228,0.92)] backdrop-blur">
      <div className="shell flex items-center justify-between gap-4 py-2.5">
        <Link href={host ? "/host" : "/"} className="flex items-center gap-3 shrink-0 min-w-0">
          <Image
            src="/los-ceibos-exchange-wordmark-header.png"
            alt="Los Ceibos Boutique Hotel — Bolivia · US"
            width={1124}
            height={518}
            priority
            className="h-[52px] w-auto max-w-[min(58vw,220px)] rounded-md object-contain sm:h-[64px] sm:max-w-[240px]"
          />
          <span className="hidden md:block text-xs muted whitespace-nowrap">{host ? t("hostTag") : t("guestTag")}</span>
        </Link>
        <nav className="hidden lg:flex items-center gap-3 text-sm overflow-x-auto whitespace-nowrap">
          {navModules(host ? "host" : "guest", "desktop").map((item) => (
            <Link key={item.id} href={item.href} className="whitespace-nowrap">{moduleLabel(item, locale)}</Link>
          ))}
        </nav>
        <div className="flex items-center gap-2 shrink-0">
          <button className="btn btn-ghost text-sm" type="button" onClick={() => setLocale(locale === "en" ? "es" : "en")}>
            {locale === "en" ? "ES" : "EN"}
          </button>
          <Link href="/" className={`btn text-sm ${host ? "btn-ghost" : "btn-olive"}`}>{t("guest")}</Link>
          <Link href="/host" className={`btn text-sm ${host ? "btn-olive" : "btn-ghost"}`}>{t("host")}</Link>
        </div>
      </div>
      <div className="shell lg:hidden flex gap-3 overflow-x-auto pb-3 text-sm">
        {navModules(host ? "host" : "guest", "mobile").map((item) => (
          <Link key={item.id} href={item.href}>{moduleLabel(item, locale)}</Link>
        ))}
      </div>
    </header>
  );
}
