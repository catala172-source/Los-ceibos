"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";

type Lock = { id: number; name: string; lock_kind: string; online: boolean; face_enabled: boolean; provider: string };
type Cred = { id: number; pin: string; status: string; lock_name?: string; valid_from: string; valid_to: string; reservation_id: number };
type Audit = { id: number; event_type: string; detail: string; created_at: string; lock_name?: string };

export default function AccessPage() {
  const [locks, setLocks] = useState<Lock[]>([]);
  const [credentials, setCredentials] = useState<Cred[]>([]);
  const [audit, setAudit] = useState<Audit[]>([]);
  const [message, setMessage] = useState("");

  async function load() {
    const data = await api<{ locks: Lock[]; credentials: Cred[]; audit: Audit[] }>("/api/host/access");
    setLocks(data.locks);
    setCredentials(data.credentials);
    setAudit(data.audit);
  }

  useEffect(() => {
    load().catch((err: Error) => setMessage(err.message));
  }, []);

  return (
    <main className="shell py-10">
      <p className="text-sm muted">Smart-lock module</p>
      <h1 className="serif text-5xl mt-2">Front door and room handles</h1>
      <p className="muted mt-3 max-w-2xl">Provider-agnostic adapter, currently on the simulated lock provider. PINs are scoped to each stay window. Face check-in is optional and always falls back to the PIN.</p>
      {message ? <p className="mt-3 text-[#8d2f2f]">{message}</p> : null}
      <div className="grid-cards mt-8">
        {locks.map((lock) => (
          <article key={lock.id} className="card p-5">
            <h2 className="serif text-2xl">{lock.name}</h2>
            <p className="muted mt-2">{lock.provider} · {lock.online ? "Online" : "Offline"}</p>
            <p className="mt-2 text-sm">Face check-in {lock.face_enabled ? "on" : "off"}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                className="btn btn-ghost text-sm"
                type="button"
                onClick={async () => {
                  await api(`/api/host/locks/${lock.id}`, { method: "PATCH", body: JSON.stringify({ face_enabled: !lock.face_enabled }) });
                  await load();
                }}
              >
                Toggle face
              </button>
              <button
                className="btn btn-primary text-sm"
                type="button"
                onClick={async () => {
                  await api("/api/host/access/unlock", { method: "POST", body: JSON.stringify({ lockId: lock.id }) });
                  setMessage(`Simulated unlock sent to ${lock.name}.`);
                  await load();
                }}
              >
                Remote unlock
              </button>
            </div>
          </article>
        ))}
      </div>

      <section className="card mt-8 p-6 overflow-x-auto">
        <h2 className="serif text-2xl">Active and recent PINs</h2>
        <table className="w-full mt-4 text-sm">
          <thead><tr className="text-left muted"><th className="py-2">Lock</th><th>PIN</th><th>Window</th><th>Status</th></tr></thead>
          <tbody>
            {credentials.slice(0, 20).map((cred) => (
              <tr key={cred.id} className="border-t border-line">
                <td className="py-2">{cred.lock_name}</td>
                <td>{cred.pin}</td>
                <td>{cred.valid_from.slice(0, 16)} → {cred.valid_to.slice(0, 16)}</td>
                <td>{cred.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card mt-6 p-6">
        <h2 className="serif text-2xl">Access audit log</h2>
        <div className="mt-4 space-y-2 text-sm">
          {audit.map((item) => (
            <p key={item.id}><strong>{item.event_type}</strong> · {item.lock_name || "Desk"} · {item.detail}</p>
          ))}
        </div>
      </section>
    </main>
  );
}
