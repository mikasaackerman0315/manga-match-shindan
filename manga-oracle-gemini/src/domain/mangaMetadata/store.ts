import type { MangaMetadataOverride, MangaUpdateCandidate, MangaUpdateRun } from "./types";

export interface MangaMetadataStore {
  available(): boolean;
  listCandidates(limit?: number): Promise<MangaUpdateCandidate[]>;
  saveCandidates(candidates: MangaUpdateCandidate[]): Promise<void>;
  decideCandidate(id: string, decision: "approved" | "rejected"): Promise<void>;
  listOverrides(): Promise<MangaMetadataOverride[]>;
  saveRun(run: MangaUpdateRun): Promise<void>;
}

export class DisabledMetadataStore implements MangaMetadataStore {
  available(): boolean { return false; }
  async listCandidates(): Promise<MangaUpdateCandidate[]> { return []; }
  async saveCandidates(_candidates: MangaUpdateCandidate[]): Promise<void> { throw new Error("metadata_store_disabled"); }
  async decideCandidate(_id: string, _decision: "approved" | "rejected"): Promise<void> { throw new Error("metadata_store_disabled"); }
  async listOverrides(): Promise<MangaMetadataOverride[]> { return []; }
  async saveRun(_run: MangaUpdateRun): Promise<void> { throw new Error("metadata_store_disabled"); }
}

export class PostgrestMetadataStore implements MangaMetadataStore {
  constructor(
    private baseUrl = process.env.MANGA_DB_REST_URL || "",
    private token = process.env.MANGA_DB_SERVICE_TOKEN || "",
    private fetchFn: typeof fetch = fetch,
  ) {}
  available(): boolean { return Boolean(this.baseUrl && this.token); }
  private async request(path: string, init: RequestInit = {}): Promise<unknown> {
    if (!this.available()) throw new Error("metadata_store_disabled");
    const response = await this.fetchFn(`${this.baseUrl.replace(/\/$/, "")}/${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${this.token}`,
        apikey: this.token,
        "Content-Type": "application/json",
        Prefer: "return=representation,resolution=merge-duplicates",
        ...(init.headers || {}),
      },
      signal: AbortSignal.timeout(12_000),
    });
    if (!response.ok) throw new Error(`metadata_store_${response.status}`);
    const text = await response.text();
    return text ? JSON.parse(text) : null;
  }
  async listCandidates(limit = 100): Promise<MangaUpdateCandidate[]> {
    const safeLimit = Math.max(1, Math.min(500, Math.trunc(limit) || 100));
    const rows = await this.request(`manga_update_candidates?select=*&order=created_at.desc&limit=${safeLimit}`) as Array<Record<string, unknown>>;
    return rows.map((row) => ({
      id: String(row.id || ""),
      mangaId: String(row.manga_id || row.mangaId || ""),
      proposedVolumes: typeof (row.proposed_volumes ?? row.proposedVolumes) === "number" ? Number(row.proposed_volumes ?? row.proposedVolumes) : null,
      proposedReleaseDate: typeof (row.proposed_release_date ?? row.proposedReleaseDate) === "string" ? String(row.proposed_release_date ?? row.proposedReleaseDate) : null,
      proposedStatus: typeof (row.proposed_status ?? row.proposedStatus) === "string"
        ? String(row.proposed_status ?? row.proposedStatus) as MangaUpdateCandidate["proposedStatus"]
        : null,
      confidence: Number(row.confidence || 0),
      evidence: Array.isArray(row.evidence) ? row.evidence as MangaUpdateCandidate["evidence"] : [],
      conflicts: Array.isArray(row.conflicts) ? row.conflicts.map(String) : [],
      decision: String(row.decision || "pending") as MangaUpdateCandidate["decision"],
      createdAt: String(row.created_at || row.createdAt || ""),
    }));
  }
  async saveCandidates(candidates: MangaUpdateCandidate[]): Promise<void> {
    if (!candidates.length) return;
    await this.request("manga_update_candidates?on_conflict=id", { method: "POST", body: JSON.stringify(candidates.map((candidate) => ({
      id: candidate.id, manga_id: candidate.mangaId, proposed_volumes: candidate.proposedVolumes,
      proposed_release_date: candidate.proposedReleaseDate, proposed_status: candidate.proposedStatus,
      confidence: candidate.confidence, evidence: candidate.evidence, conflicts: candidate.conflicts,
      decision: candidate.decision, created_at: candidate.createdAt,
    }))) });
  }
  async decideCandidate(id: string, decision: "approved" | "rejected"): Promise<void> {
    await this.request(`manga_update_candidates?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ decision, decided_at: new Date().toISOString() }) });
  }
  async listOverrides(): Promise<MangaMetadataOverride[]> {
    const rows = await this.request("manga_metadata_overrides?select=*") as Array<Record<string, unknown>>;
    return rows.map((row) => ({
      mangaId: String(row.manga_id || row.mangaId || ""),
      volumes: typeof row.volumes === "number" ? row.volumes : null,
      publicationStatus: String(row.publication_status || row.publicationStatus || "unknown") as MangaMetadataOverride["publicationStatus"],
      latestReleaseDate: typeof (row.latest_release_date ?? row.latestReleaseDate) === "string" ? String(row.latest_release_date ?? row.latestReleaseDate) : null,
      publisher: typeof row.publisher === "string" ? row.publisher : null,
      officialUrl: typeof (row.official_url ?? row.officialUrl) === "string" ? String(row.official_url ?? row.officialUrl) : null,
      verifiedAt: typeof (row.verified_at ?? row.verifiedAt) === "string" ? String(row.verified_at ?? row.verifiedAt) : null,
      reviewStatus: String(row.review_status || row.reviewStatus || "unverified") as MangaMetadataOverride["reviewStatus"],
    }));
  }
  async saveRun(run: MangaUpdateRun): Promise<void> {
    await this.request("manga_update_runs?on_conflict=id", {
      method: "POST",
      body: JSON.stringify({
        id: run.id,
        mode: run.mode,
        started_at: run.startedAt,
        finished_at: run.finishedAt,
        processed_count: run.processedCount,
        success_count: run.successCount,
        failure_count: run.failureCount,
        candidate_count: run.candidateCount,
        error_summary: run.errorSummary,
      }),
    });
  }
}

export function createMetadataStore(): MangaMetadataStore {
  const store = new PostgrestMetadataStore();
  return store.available() ? store : new DisabledMetadataStore();
}

export function isMetadataPersistenceEnabled(value = process.env.MANGA_METADATA_PERSISTENCE_ENABLED): boolean {
  return `${value || ""}`.trim().toLowerCase() === "true";
}
