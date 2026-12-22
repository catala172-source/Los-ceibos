const EMAIL_KEY = "lc-booking-email";

export function rememberBookingEmail(email: string) {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(EMAIL_KEY, email.trim().toLowerCase());
}

export function recalledBookingEmail() {
  if (typeof window === "undefined") return "";
  return sessionStorage.getItem(EMAIL_KEY) ?? "";
}
