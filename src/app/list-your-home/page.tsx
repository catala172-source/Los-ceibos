"use client";

import { FormEvent, useState } from "react";
import { api } from "@/lib/client";
import { useLocale } from "@/lib/i18n";

export default function ListYourHomePage() {
  const { locale } = useLocale();
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    setSaving(true);
    setError("");
    try {
      const data = await api<{ application: { id: number; property_name: string } }>("/api/guest/host-application", {
        method: "POST",
        body: JSON.stringify({
          name: form.get("name"),
          email: form.get("email"),
          phone: form.get("phone"),
          whatsapp: form.get("whatsapp"),
          city: form.get("city"),
          country: form.get("country"),
          propertyName: form.get("propertyName"),
          propertyType: form.get("propertyType"),
          roomsCount: Number(form.get("roomsCount") || 1),
          availabilityNotes: form.get("availabilityNotes"),
          preferredLanguage: form.get("preferredLanguage"),
        }),
      });
      setDone(data.application.property_name);
      formEl.reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the application");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="shell py-10 max-w-3xl">
      <p className="text-sm muted">{locale === "es" ? "Red de anfitriones" : "Authorized host network"}</p>
      <h1 className="serif text-5xl mt-2">{locale === "es" ? "Publica tu casa" : "Partner / List your home"}</h1>
      <p className="muted mt-3 leading-7">
        {locale === "es"
          ? "Los propietarios autorizados pueden alquilar en su propio calendario. Tras la aprobación, la casa entra en la misma automatización de PIN y limpieza que la sucursal de Orlando."
          : "Vetted homeowners can rent on their own schedule. After approval, the listing joins the same Wi-Fi smart-lock PIN and AI cleaning dispatch used at the Orlando sucursal."}
      </p>
      <form onSubmit={onSubmit} className="card mt-8 p-6 grid gap-4 md:grid-cols-2">
        <label className="field">Full name<input name="name" required maxLength={80} /></label>
        <label className="field">Email<input name="email" type="email" required maxLength={120} /></label>
        <label className="field">Phone<input name="phone" maxLength={40} /></label>
        <label className="field">WhatsApp<input name="whatsapp" maxLength={40} /></label>
        <label className="field">City<input name="city" maxLength={80} /></label>
        <label className="field">Country<input name="country" defaultValue="United States" maxLength={80} /></label>
        <label className="field">Property name<input name="propertyName" required maxLength={120} /></label>
        <label className="field">Property type
          <select name="propertyType" defaultValue="house">
            <option value="house">House</option>
            <option value="apartment">Apartment</option>
            <option value="guest_house">Guest house</option>
          </select>
        </label>
        <label className="field">Rooms you can host<input name="roomsCount" type="number" min={1} max={8} defaultValue={1} /></label>
        <label className="field">Preferred language
          <select name="preferredLanguage" defaultValue={locale}>
            <option value="en">English</option>
            <option value="es">Español</option>
          </select>
        </label>
        <label className="field md:col-span-2">When the home is available
          <textarea name="availabilityNotes" rows={4} maxLength={800} placeholder="Weekends, holiday weeks, or a personal calendar" />
        </label>
        {error ? <p className="md:col-span-2 text-[#8d2f2f]">{error}</p> : null}
        {done ? <p className="md:col-span-2">Application received for {done}. The host desk will review it under Authorized Hosts.</p> : null}
        <button className="btn btn-primary" disabled={saving} type="submit">{saving ? "Sending…" : "Send application"}</button>
      </form>
    </main>
  );
}
