import { headers } from "next/headers";
import { requireHost } from "@/lib/hostAuth";

export const dynamic = "force-dynamic";

export default async function HostLayout({ children }: { children: React.ReactNode }) {
  const identity = await requireHost(new Request("http://localhost/host", { headers: await headers() }));
  if (identity instanceof Response) {
    const forbidden = identity.status === 403;
    return (
      <main className="shell py-16">
        <h1 className="serif text-4xl">Host desk</h1>
        <p className="muted mt-3">
          {forbidden
            ? "This signed-in account cannot open reservations, guest CRM, access, or operations."
            : "Sign in to open reservations, guest CRM, access, and operations."}
        </p>
      </main>
    );
  }
  return children;
}
