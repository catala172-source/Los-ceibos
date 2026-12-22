"use client";

import { StatusPill } from "@/components/StatusPill";

export type ChainRun = {
  reference_code: string;
  status: string;
  current_stage: string;
  stages: { stage_key: string; status: string; detail: string }[];
  deliveries?: { id: number; subject: string; status: string; channel: string; scheduled_for: string | null }[];
};

const LABELS: Record<string, string> = {
  booking_confirmed: "1 · Booking confirmed",
  access_issued: "2 · Smart-lock access issued",
  checkout_cleaning: "3 · Checkout and cleaning",
  post_stay_marketing: "4 · Post-stay marketing loop",
};

export function AutomationChain({ run, onAdvance }: { run: ChainRun; onAdvance?: () => void }) {
  return (
    <section className="card mt-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm muted">Automation run</p>
          <h2 className="serif text-2xl mt-1">{run.reference_code}</h2>
        </div>
        <StatusPill value={run.status} />
      </div>
      <ol className="mt-4 space-y-3">
        {run.stages.map((stage) => (
          <li key={stage.stage_key} className="border-t border-line pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium">{LABELS[stage.stage_key] ?? stage.stage_key}</p>
              <StatusPill value={stage.status} />
            </div>
            <p className="muted text-sm mt-1 leading-6">{stage.detail || "Waiting for the previous trigger."}</p>
          </li>
        ))}
      </ol>
      {run.deliveries?.length ? (
        <div className="mt-4 space-y-1 text-sm">
          {run.deliveries.map((item) => (
            <p key={item.id}>{item.channel} · {item.subject} · {item.status}{item.scheduled_for ? ` · ${item.scheduled_for}` : ""}</p>
          ))}
        </div>
      ) : null}
      {onAdvance ? (
        <button className="btn btn-primary mt-4" type="button" onClick={onAdvance}>
          Advance / Simulate Next Trigger
        </button>
      ) : null}
    </section>
  );
}
