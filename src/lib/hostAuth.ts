import { requireIdentity, requireTeamRole, type VerifiedIdentity } from "../../cursor/identity";

function deny(status: 401 | 403, error: string) {
  return Response.json(
    { error },
    { status, headers: { "cache-control": "private, no-store" } },
  );
}

function publishedOrProduction() {
  return Boolean(process.env.CURSOR_APP_ID?.trim()) || process.env.NODE_ENV === "production";
}

export async function requireHost(request: Request): Promise<VerifiedIdentity | Response> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;

  // The local helper can simulate a viewer. A published or production host must
  // never treat that stand-in as a signed-in host.
  if (identity.simulated && publishedOrProduction()) {
    return deny(401, "Sign in required");
  }

  if (identity.kind !== "person") {
    return deny(403, "Forbidden");
  }

  if (identity.appVisibility === "team") {
    const member = requireTeamRole(identity, ["admin", "member"]);
    if (member instanceof Response) return member;
  } else if (identity.appVisibility !== "private") {
    return deny(403, "Forbidden");
  }

  return identity;
}

export function isHostIdentity(value: VerifiedIdentity | Response): value is VerifiedIdentity {
  return !(value instanceof Response);
}
