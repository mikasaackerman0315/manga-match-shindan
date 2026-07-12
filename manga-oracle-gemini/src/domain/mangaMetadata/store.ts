import type { MangaMetadataOverride, MangaUpdateCandidate } from "./types";

export interface MangaMetadataStore {
  available(): boolean;
  listCandidates(limit?: number): Promise<MangaUpdateCandidate[]>;
  saveCandidates(candidates: MangaUpdateCandidate[]): Promise<void>;
  decideCandidate(id: string, decision: "approved" | "rejected"): Promise<void>;
  listOverrides(): Promise<MangaMetadataOverride[]>;
}

export class DisabledMetadataStore implements MangaMetadataStore {
  available(): boolean { return false; }
  async listCandidates(): Promise<MangaUpdateCandidate[]> { return []; }
  async saveCandidates(): Promise<void> { throw new Error("metadata_store_disabled"); }
  async decideCandidate(): Promise<void> { throw new Error("metadata_store_disabled"); }
  async listOverrides(): Promise<MangaMetadataOverride[]> { return []; }
}

export class PostgrestMetadataStore implements MangaMetadataStore {
  constructor(
    private baseUrl = process.env.MANGA_DB_REST_URL || "",
    private token = process.env.MANGA_DB_SERVICE_TOKEN || "",
  ) {}
  available(): boolean { return Boolean(this.baseUrl && this.token); }
  private async request(path: string, init: RequestInit = {}): Promise<unknown> {
    if (!this.available()) throw new Error("metadata_store_disabled");
    const response = await fetch(`${this.baseUrl.replace(/\/$/, "")}/${path}`, {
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
    return await this.request(`manga_update_candidates?select=*&order=created_at.desc&limit=${limit}`) as MangaUpdateCandidate[];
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
    return await this.request("manga_metadata_overrides?select=*") as MangaMetadataOverride[];
  }
}

export function createMetadataStore(): MangaMetadataStore {
  const store = new PostgrestMetadataStore();
  return store.available() ? store : new DisabledMetadataStore();
}

export function isMetadataPersistenceEnabled(value = process.env.MANGA_METADATA_PERSISTENCE_ENABLED): boolean {
  return `${value || ""}`.trim().toLowerCase() === "true";
}
