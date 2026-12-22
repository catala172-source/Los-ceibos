"use client";

import { FormEvent, useState } from "react";
import { api } from "@/lib/client";
import { useLocale } from "@/lib/i18n";

export function ConciergeWidget() {
  const { locale, t } = useLocale();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [answer, setAnswer] = useState("");
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState("");

  async function ask(event: FormEvent) {
    event.preventDefault();
    const data = await api<{ answer: string }>("/api/guest/concierge", {
      method: "POST",
      body: JSON.stringify({ message, locale }),
    });
    setAnswer(data.answer);
  }

  async function escalate() {
    await api("/api/guest/escalate", {
      method: "POST",
      body: JSON.stringify({ message: message || answer, email, locale, name: "Guest" }),
    });
    setSent(locale === "es" ? "El anfitrión recibió su mensaje." : "The host received your message.");
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 w-[min(360px,calc(100%-24px))]">
      {open ? (
        <div className="card p-4 shadow-xl">
          <div className="flex items-center justify-between">
            <p className="serif text-xl">{t("concierge")}</p>
            <button className="text-sm muted" type="button" onClick={() => setOpen(false)}>Close</button>
          </div>
          <form onSubmit={ask} className="mt-3 grid gap-2">
            <textarea className="w-full rounded-xl border border-line p-3" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t("ask")} />
            <button className="btn btn-primary" type="submit">{t("send")}</button>
          </form>
          {answer ? <p className="mt-3 text-sm leading-6">{answer}</p> : null}
          <div className="mt-3 grid gap-2">
            <input className="rounded-xl border border-line p-2" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
            <button className="btn btn-ghost" type="button" onClick={escalate}>{t("escalate")}</button>
            {sent ? <p className="text-sm muted">{sent}</p> : null}
          </div>
        </div>
      ) : (
        <button className="btn btn-olive ml-auto" type="button" onClick={() => setOpen(true)}>{t("concierge")}</button>
      )}
    </div>
  );
}
