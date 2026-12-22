import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { requireHost } from "@/lib/hostAuth";

export async function proxy(request: NextRequest) {
  const identity = await requireHost(request);
  if (!(identity instanceof Response)) return NextResponse.next();

  if (request.nextUrl.pathname.startsWith("/api/host")) {
    return identity;
  }

  const forbidden = identity.status === 403;
  return new NextResponse(
    forbidden
      ? "This signed-in account cannot open the host desk."
      : "Sign in required to open the host desk.",
    {
      status: identity.status,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "private, no-store" },
    },
  );
}

export const config = {
  matcher: ["/host", "/host/:path*", "/api/host", "/api/host/:path*"],
};
