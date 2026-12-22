"use client";

import { useEffect, useState } from "react";
import { AutomationChain, type ChainRun } from "@/components/AutomationChain";
import { api } from "@/lib/client";

type Campaign = {
  id: number;
  name: string;
  segment: string;
  trigger_kind: string;
  delay_days: number;
  channel: string;
  subject_en: string;
  subject_es: string;
  body_en: string;
  body_es: string;
  active: boolean;
};

type Run = ChainRun & {
  id: number;
  guest_name: string;
  guest_email: string;
  kind: string;
  guest_origin: string;
};

export default function AutomationsPage() {
  const [runs, setRuns] = useState<Run[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selected, setSelected] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const data = await api<{ runs: Run[]; campaigns: Campaign[] }>("/api/host/automations");
    setRuns(data.runs);
    setCampaigns(data.campaigns);
    setSelected((current) => current || data.runs[0]?.reference_code || "");
  }

  useEffect(() => {
    load().catch((err: Error) => setError(err.message));
  }, []);

  const run = runs.find((item) => item.reference_code === selected) ?? runs[0];

  return (
    <main className="shell py-10">
      <p className="text-sm muted">Operations</p>
      <h1 className="serif text-5xl mt-2">Automations</h1>
      <p className="muted mt-3 max-w-2xl">Every stay and Bolivia tour starts a persistent run: CRM, access, cleaning, then a post-stay marketing loop that stays open after checkout.</p>
      {error ? <p className="mt-4 text-[#8d2f2f]">{error}</p> : null}

      <div className="mt-8 grid gap-6 lg:grid-cols-[280px_1fr]">
        <aside className="card p-4 space-y-2 max-h-[70vh] overflow-y-auto">
          {runs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelected(item.reference_code)}
              className={`w-full text-left rounded-2xl px-3 py-2 ${run?.reference_code === item.reference_code ? "bg-olive-soft" : ""}`}
            >
              <span className="block font-medium">{item.guest_name || item.reference_code}</span>
              <span className="block text-sm muted">{item.reference_code} · {item.kind} · {item.status}</span>
            </button>
          ))}
        </aside>
        <div>
          {run ? (
            <AutomationChain
              run={run}
              onAdvance={async () => {
                setError("");
                try {
                  await api("/api/host/automations/advance", { method: "POST", body: JSON.stringify({ code: run.reference_code }) });
                  await load();
                } catch (err) {
                  setError(err instanceof Error ? err.message : "Could not advance the run");
                }
              }}
            />
          ) : (
            <p className="card p-6 muted">No automation runs yet. A new booking starts the chain.</p>
          )}
        </div>
      </div>

      <section className="mt-10">
        <h2 className="serif text-3xl">Campaign rules</h2>
        <div className="mt-4 grid gap-4">
          {campaigns.map((campaign) => (
            <CampaignEditor
              key={campaign.id}
              campaign={campaign}
              onSave={async (next) => {
                await api(`/api/host/campaigns/${campaign.id}`, { method: "PATCH", body: JSON.stringify(next) });
                await load();
              }}
            />
          ))}
        </div>
      </section>
    </main>
  );
}

function CampaignEditor({ campaign, onSave }: { campaign: Campaign; onSave: (next: Campaign) => Promise<void> }) {
  const [draft, setDraft] = useState(campaign);
  useEffect(() => setDraft(campaign), [campaign]);
  return (
    <article className="card p-5 grid gap-3 md:grid-cols-2">
      <label className="field">Name<input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></label>
      <label className="field">Segment
        <select value={draft.segment} onChange={(e) => setDraft({ ...draft, segment: e.target.value })}>
          <option value="all">All guests</option>
          <option value="bolivia">Bolivia → Orlando</option>
          <option value="us">US → Bolivia</option>
          <option value="international">International</option>
        </select>
      </label>
      <label className="field">Trigger<input value={draft.trigger_kind} onChange={(e) => setDraft({ ...draft, trigger_kind: e.target.value })} /></label>
      <label className="field">Delay days<input type="number" value={draft.delay_days} onChange={(e) => setDraft({ ...draft, delay_days: Number(e.target.value) })} /></label>
      <label className="field">Channel<input value={draft.channel} onChange={(e) => setDraft({ ...draft, channel: e.target.value })} /></label>
      <label className="flex items-center gap-2 text-sm md:self-end">
        <input type="checkbox" checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} />
        Active
      </label>
      <label className="field">Subject EN<input value={draft.subject_en} onChange={(e) => setDraft({ ...draft, subject_en: e.target.value })} /></label>
      <label className="field">Subject ES<input value={draft.subject_es} onChange={(e) => setDraft({ ...draft, subject_es: e.target.value })} /></label>
      <label className="field md:col-span-2">Body EN<textarea rows={2} value={draft.body_en} onChange={(e) => setDraft({ ...draft, body_en: e.target.value })} /></label>
      <label className="field md:col-span-2">Body ES<textarea rows={2} value={draft.body_es} onChange={(e) => setDraft({ ...draft, body_es: e.target.value })} /></label>
      <button className="btn btn-olive text-sm" type="button" onClick={() => onSave(draft)}>Save campaign rule</button>
    </article>
  );
}
