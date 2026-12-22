"use client";

import { FormEvent, useEffect, useState } from "react";
import { AutomationChain, type ChainRun } from "@/components/AutomationChain";
import { api } from "@/lib/client";
import { money } from "@/lib/money";

type Guest = {
  id: number;
  name: string;
  email: string;
  phone: string;
  whatsapp: string;
  nationality: string;
  city: string;
  guest_origin: string;
  preferred_language: string;
  interests: string[];
  dietary: string;
  room_preferences: string;
  marketing_opt_in: boolean;
  vip_notes: string;
  lifetime_value: number;
  stay_count: number;
  history: { code: string; kind: string; label: string; total: number; status: string }[];
};

const INTERESTS = ["Wine", "Archaeology", "Orlando Leisure", "Business"];

export default function GuestCrmPage() {
  const [guests, setGuests] = useState<Guest[]>([]);
  const [q, setQ] = useState("");
  const [interest, setInterest] = useState("");
  const [origin, setOrigin] = useState("");
  const [error, setError] = useState("");
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [runs, setRuns] = useState<Record<string, ChainRun[]>>({});

  async function load(next = { q, interest, origin }) {
    const params = new URLSearchParams();
    if (next.q) params.set("q", next.q);
    if (next.interest) params.set("interest", next.interest);
    if (next.origin) params.set("origin", next.origin);
    const data = await api<{ guests: Guest[] }>(`/api/host/crm?${params.toString()}`);
    setGuests(data.guests);
    setNotes(Object.fromEntries(data.guests.map((guest) => [guest.id, guest.vip_notes])));
    const chains = await Promise.all(
      data.guests.map(async (guest) => {
        const payload = await api<{ runs: ChainRun[] }>(`/api/host/automations?email=${encodeURIComponent(guest.email)}`);
        return [guest.email, payload.runs] as const;
      }),
    );
    setRuns(Object.fromEntries(chains));
  }

  useEffect(() => {
    load().catch((err: Error) => setError(err.message));
  }, []);

  function onSearch(event: FormEvent) {
    event.preventDefault();
    load({ q, interest, origin }).catch((err: Error) => setError(err.message));
  }

  return (
    <main className="shell py-10">
      <p className="text-sm muted">Guest CRM</p>
      <h1 className="serif text-5xl mt-2">Profiles, value, and VIP notes</h1>
      <form onSubmit={onSearch} className="card mt-6 p-4 grid gap-3 md:grid-cols-4">
        <label className="field">Search
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, email, city" />
        </label>
        <label className="field">Interest
          <select value={interest} onChange={(e) => setInterest(e.target.value)}>
            <option value="">Any interest</option>
            {INTERESTS.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="field">Origin
          <select value={origin} onChange={(e) => setOrigin(e.target.value)}>
            <option value="">Any origin</option>
            <option value="bolivia">Bolivia</option>
            <option value="us">United States</option>
            <option value="international">International</option>
          </select>
        </label>
        <button className="btn btn-primary md:self-end" type="submit">Filter guests</button>
      </form>
      {error ? <p className="mt-4 text-[#8d2f2f]">{error}</p> : null}
      <div className="mt-6 grid gap-4">
        {guests.map((guest) => (
          <article key={guest.id} className="card p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="serif text-3xl">{guest.name || guest.email}</h2>
                <p className="muted mt-1">{guest.email} · {guest.whatsapp || guest.phone || "No phone"} · {guest.city || "City unknown"}, {guest.nationality || guest.guest_origin}</p>
              </div>
              <div className="text-right">
                <p className="text-sm muted">Lifetime value</p>
                <p className="serif text-3xl">{money(guest.lifetime_value)}</p>
                <p className="text-sm muted">{guest.stay_count} stays on file</p>
              </div>
            </div>
            <p className="mt-3 text-sm">Language {guest.preferred_language.toUpperCase()} · {guest.interests.join(", ") || "No interests yet"} · {guest.marketing_opt_in ? "Marketing opt-in" : "No marketing"}</p>
            {guest.dietary || guest.room_preferences ? (
              <p className="muted mt-2 text-sm">{guest.dietary ? `Diet: ${guest.dietary}. ` : ""}{guest.room_preferences ? `Room: ${guest.room_preferences}` : ""}</p>
            ) : null}
            <div className="mt-4 space-y-1 text-sm">
              {guest.history.map((item) => (
                <p key={`${item.kind}-${item.code}`}>{item.kind} · {item.code} · {item.label} · {item.status} · {money(item.total)}</p>
              ))}
            </div>
            {(runs[guest.email] ?? []).map((run) => (
              <AutomationChain key={run.reference_code} run={run} />
            ))}
            <label className="field mt-4">VIP notes
              <textarea
                rows={3}
                value={notes[guest.id] ?? ""}
                onChange={(e) => setNotes((current) => ({ ...current, [guest.id]: e.target.value }))}
              />
            </label>
            <button
              className="btn btn-olive mt-3 text-sm"
              type="button"
              onClick={async () => {
                await api(`/api/host/crm/${guest.id}`, { method: "PATCH", body: JSON.stringify({ vip_notes: notes[guest.id] ?? "" }) });
                await load({ q, interest, origin });
              }}
            >
              Save VIP notes
            </button>
          </article>
        ))}
        {guests.length === 0 ? <p className="card p-8 muted">No guest profiles match those filters.</p> : null}
      </div>
    </main>
  );
}
