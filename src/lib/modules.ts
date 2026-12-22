export type AppModule = {
  id: string;
  href: string;
  audience: "guest" | "host";
  label: string;
  labelEs?: string;
  nav?: boolean;
  mobileOnly?: boolean;
};

export const APP_MODULES: AppModule[] = [
  { id: "home", href: "/", audience: "guest", label: "Home", labelEs: "Inicio", nav: false },
  { id: "stays", href: "/stays", audience: "guest", label: "Orlando stays", labelEs: "Estadías en Orlando" },
  { id: "tour", href: "/bolivia", audience: "guest", label: "Bolivia tour", labelEs: "Tour Bolivia" },
  { id: "explore", href: "/explore", audience: "guest", label: "Explore Bolivia", labelEs: "Explorar Bolivia" },
  { id: "overflow", href: "/overflow", audience: "guest", label: "Overflow stays", labelEs: "Estadías de desborde", nav: false },
  { id: "list-home", href: "/list-your-home", audience: "guest", label: "List your home", labelEs: "Publica tu casa" },
  { id: "my-booking", href: "/my-booking", audience: "guest", label: "My booking", labelEs: "Mi reserva" },
  { id: "host-overview", href: "/host", audience: "host", label: "Overview" },
  { id: "host-calendar", href: "/host/calendar", audience: "host", label: "Calendar" },
  { id: "host-reservations", href: "/host/reservations", audience: "host", label: "Reservations" },
  { id: "host-portfolio", href: "/host/properties", audience: "host", label: "Portfolio", mobileOnly: true },
  { id: "host-access", href: "/host/access", audience: "host", label: "Access" },
  { id: "host-pricing", href: "/host/pricing", audience: "host", label: "Pricing", mobileOnly: true },
  { id: "host-cleaning", href: "/host/housekeeping", audience: "host", label: "Cleaning" },
  { id: "host-automations", href: "/host/automations", audience: "host", label: "Automations" },
  { id: "host-crm", href: "/host/crm", audience: "host", label: "Guest CRM" },
  { id: "host-hosts", href: "/host/hosts", audience: "host", label: "Authorized Hosts" },
  { id: "host-partners", href: "/host/partners", audience: "host", label: "Partners" },
  { id: "host-growth", href: "/host/growth", audience: "host", label: "Growth" },
];

export function navModules(audience: "guest" | "host", viewport: "desktop" | "mobile") {
  return APP_MODULES.filter((item) => {
    if (item.audience !== audience || item.nav === false) return false;
    if (viewport === "desktop" && item.mobileOnly) return false;
    return true;
  });
}

export function moduleLabel(item: AppModule, locale: "en" | "es") {
  return locale === "es" && item.labelEs ? item.labelEs : item.label;
}
