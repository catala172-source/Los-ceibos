"use client";

import { useEffect, useState } from "react";
import { StatusPill } from "@/components/StatusPill";
import { api } from "@/lib/client";
import { formatDisplayDate } from "@/lib/dates";
import type { HousekeepingTask, TaskStatus } from "@/lib/types";

const NEXT: Record<TaskStatus, TaskStatus> = {
  todo: "in_progress",
  in_progress: "done",
  done: "todo",
};

type Job = {
  id: number;
  room_name?: string;
  room_number?: string;
  guest_name?: string;
  confirmation_code?: string;
  next_check_in: string | null;
  status: string;
  photo_verified: boolean;
  cleaner_name: string;
  checklist: string[];
};

type Log = { id: number; channel: string; recipient: string; message: string; status: string };

export default function HousekeepingPage() {
  const [tasks, setTasks] = useState<HousekeepingTask[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [log, setLog] = useState<Log[]>([]);
  const [error, setError] = useState("");

  async function load() {
    const [board, cleaning] = await Promise.all([
      api<{ tasks: HousekeepingTask[] }>("/api/host/housekeeping"),
      api<{ jobs: Job[]; log: Log[] }>("/api/host/cleaning"),
    ]);
    setTasks(board.tasks);
    setJobs(cleaning.jobs);
    setLog(cleaning.log);
  }

  useEffect(() => {
    load().catch((err: Error) => setError(err.message));
  }, []);

  async function cycle(task: HousekeepingTask) {
    await api(`/api/host/housekeeping/${task.id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: NEXT[task.status] }),
    });
    await load();
  }

  const groups = tasks.reduce<Record<string, HousekeepingTask[]>>((acc, task) => {
    const key = `${task.due_date} · ${task.room_name}`;
    acc[key] = acc[key] ? [...acc[key], task] : [task];
    return acc;
  }, {});

  return (
    <main className="shell py-10">
      <p className="text-sm muted">AI turnover dispatch</p>
      <h1 className="serif text-5xl mt-2">Cleaning after checkout</h1>
      <p className="muted mt-3">Checkout creates a cleaning job, messages the cleaner on simulated SMS and WhatsApp, and leaves the room in turnover until the photos are verified.</p>
      {error ? <p className="mt-4 text-[#8d2f2f]">{error}</p> : null}

      <div className="mt-8 space-y-4">
        {jobs.map((job) => (
          <article key={job.id} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="serif text-2xl">Room {job.room_number} · {job.room_name}</h2>
                <p className="muted mt-1">After {job.guest_name} · {job.confirmation_code}</p>
              </div>
              <StatusPill value={job.status === "verified" ? "done" : "in_progress"} />
            </div>
            <p className="mt-3 text-sm">Cleaner {job.cleaner_name}. Next check-in {job.next_check_in || "not scheduled"}.</p>
            <p className="mt-2 text-sm muted">Checklist: {job.checklist.join(", ")}</p>
            {job.status !== "verified" ? (
              <button
                className="btn btn-primary mt-4"
                type="button"
                onClick={async () => {
                  await api(`/api/host/cleaning/${job.id}`, { method: "PATCH", body: JSON.stringify({}) });
                  await load();
                }}
              >
                Photo-verify and mark Ready
              </button>
            ) : (
              <p className="mt-3 text-sm">Photo-verified. Room is Ready.</p>
            )}
          </article>
        ))}
      </div>

      <section className="card mt-8 p-6">
        <h2 className="serif text-2xl">Dispatch log</h2>
        <div className="mt-4 space-y-2 text-sm">
          {log.map((item) => (
            <p key={item.id}><strong>{item.channel}</strong> · {item.recipient} · {item.message}</p>
          ))}
        </div>
      </section>

      <h2 className="serif text-3xl mt-10">Room turnover board</h2>
      <div className="mt-6 space-y-5">
        {Object.entries(groups).map(([label, items]) => (
          <section key={label} className="card p-5">
            <h3 className="serif text-2xl">{items[0]?.room_name}</h3>
            <p className="muted text-sm mt-1">Due {formatDisplayDate(items[0]?.due_date || "")}</p>
            <div className="mt-4 grid gap-3 md:grid-cols-4">
              {items.map((task) => (
                <button key={task.id} type="button" onClick={() => cycle(task)} className="rounded-2xl border border-line p-4 text-left bg-white">
                  <p className="font-medium capitalize">{task.task_type}</p>
                  <div className="mt-3"><StatusPill value={task.status} /></div>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
