import { NextResponse } from "next/server";
import { createMetadataStore } from "@/domain/mangaMetadata/store";
import { isMetadataAdminEnabled, isSameOriginJsonMutation, secureTokenMatches } from "@/domain/mangaMetadata/security";

function authorize(request: Request): NextResponse | null {
  if (!isMetadataAdminEnabled()) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (!secureTokenMatches(request.headers.get("authorization"), process.env.MANGA_METADATA_ADMIN_TOKEN)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  return null;
}

export async function GET(request: Request) {
  const rejection = authorize(request);
  if (rejection) return rejection;
  const store = createMetadataStore();
  if (!store.available()) return NextResponse.json({ error: "metadata_store_unavailable" }, { status: 503 });
  return NextResponse.json({ candidates: await store.listCandidates(200), overrides: await store.listOverrides() });
}

export async function PATCH(request: Request) {
  const rejection = authorize(request);
  if (rejection) return rejection;
  if (!isSameOriginJsonMutation(request)) return NextResponse.json({ error: "invalid_origin_or_content_type" }, { status: 403 });
  const body = await request.json().catch(() => null) as { id?: string; decision?: string } | null;
  if (!body?.id || !["approved", "rejected"].includes(body.decision || "")) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }
  const store = createMetadataStore();
  if (!store.available()) return NextResponse.json({ error: "metadata_store_unavailable" }, { status: 503 });
  await store.decideCandidate(body.id, body.decision as "approved" | "rejected");
  return NextResponse.json({ ok: true });
}
