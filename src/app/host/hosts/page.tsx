"use client";

import { useEffect, useState } from "react";
import { StatusPill } from "@/components/StatusPill";
import { api } from "@/lib/client";

type Application = {
  id: number;
  name: string;
  email: string;
  phone: string;
  whatsapp: string;
  city: string;
  country: string;
  property_name: string;
  property_type: string;
  rooms_count: number;
  availability_notes: string;
  preferred_language: string;
  status: string;
  property_id: number | null;
  review_notes: string;
};

export default function AuthorizedHostsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [error, setError] = useState("");

  async function load() {
    const data = await api<{ applications: Application[] }>("/api/host/hosts");
    setApplications(data.applications);
  }

  useEffect(() => {
    load().catch((err: Error) => setError(err.message));
  }, []);

  async function review(id: number, status: "approved" | "paused" | "declined") {
    setError("");
    try {
      await api(`/api/host/hosts/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status, review_notes: status === "approved" ? "Vetted and enrolled in PIN and cleaning automation." : "" }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the application");
    }
  }

  return (
    <main className="shell py-10">
      <p className="text-sm muted">Authorized hosts</p>
      <h1 className="serif text-5xl mt-2">Vetted homeowner network</h1>
      <p className="muted mt-3 max-w-2xl">Approve a home to enroll its rooms, Wi-Fi smart-lock PINs, and checkout cleaning. Pause a host to take the listing and overflow inventory offline.</p>
      {error ? <p className="mt-4 text-[#8d2f2f]">{error}</p> : null}
      <div className="mt-8 grid gap-4">
        {applications.map((item) => (
          <article key={item.id} className="card p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="serif text-3xl">{item.property_name}</h2>
                <p className="muted mt-1">{item.name} · {item.email} · {item.whatsapp || item.phone} · {item.city}, {item.country}</p>
              </div>
              <StatusPill value={item.status} />
            </div>
            <p className="mt-3 text-sm">{item.rooms_count} rooms · {item.property_type} · language {item.preferred_language.toUpperCase()}</p>
            <p className="muted mt-2 leading-7">{item.availability_notes || "No calendar notes."}</p>
            {item.review_notes ? <p className="mt-2 text-sm">{item.review_notes}</p> : null}
            <div className="mt-4 flex flex-wrap gap-2">
              {item.status !== "approved" ? (
                <button className="btn btn-olive text-sm" type="button" onClick={() => review(item.id, "approved")}>Approve and enroll</button>
              ) : null}
              {item.status === "approved" ? (
                <button className="btn btn-ghost text-sm" type="button" onClick={() => review(item.id, "paused")}>Pause listing</button>
              ) : null}
              {item.status === "paused" ? (
                <button className="btn btn-olive text-sm" type="button" onClick={() => review(item.id, "approved")}>Reactivate</button>
              ) : null}
              {item.status === "pending" ? (
                <button className="btn btn-ghost text-sm" type="button" onClick={() => review(item.id, "declined")}>Decline</button>
              ) : null}
            </div>
          </article>
        ))}
        {applications.length === 0 ? <p className="card p-8 muted">No homeowner applications yet.</p> : null}
      </div>
    </main>
  );
}
