import { sql } from "./db";

function clientKey(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return (forwarded || request.headers.get("x-real-ip") || "local").slice(0, 80);
}

export async function enforceRateLimit(request: Request, action: string, limit: number, windowMs: number) {
  const bucket = `${action}:${clientKey(request)}`.slice(0, 180);
  const rows = await sql<{ hits: number }>(
    `insert into request_limits (bucket, hits, window_start)
     values ($1, 1, now())
     on conflict (bucket) do update set
       hits = case
         when request_limits.window_start < now() - ($2::text || ' milliseconds')::interval then 1
         else request_limits.hits + 1
       end,
       window_start = case
         when request_limits.window_start < now() - ($2::text || ' milliseconds')::interval then now()
         else request_limits.window_start
       end
     returning hits`,
    [bucket, String(windowMs)],
  );
  if ((rows[0]?.hits ?? 1) > limit) {
    throw new Error("Too many attempts. Wait a few minutes and try again.");
  }
}
