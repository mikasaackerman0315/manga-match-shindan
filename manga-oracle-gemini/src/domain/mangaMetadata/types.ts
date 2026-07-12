export type PublicationStatus = "ongoing" | "completed" | "hiatus" | "cancelled" | "unknown";
export type ReviewStatus = "verified" | "partially_verified" | "needs_review" | "unverified";
export type EditionType = "standard" | "digital_standard" | "bunko" | "complete" | "new_edition" | "omnibus" | "split_edition" | "spin_off" | "unknown";

export type MangaMetadataOverride = {
  mangaId: string;
  volumes: number | null;
  publicationStatus: PublicationStatus;
  latestReleaseDate: string | null;
  publisher: string | null;
  officialUrl: string | null;
  verifiedAt: string | null;
  reviewStatus: ReviewStatus;
};

export type MangaVolumeRecord = {
  mangaId: string;
  volumeNumber: number | null;
  isbn10: string | null;
  isbn13: string | null;
  releaseDate: string | null;
  editionType: EditionType;
  sourceType: string;
  sourceUrl: string;
  fetchedAt: string;
};

export type SourceEvidence<T = unknown> = {
  sourceType: string;
  sourceUrl: string;
  fetchedAt: string;
  confidence: number;
  data: T;
};

export type MangaSourceCandidate = {
  sourceId: string;
  title: string;
  authors: string[];
  publisher: string | null;
  productUrl: string | null;
  imageUrl: string | null;
  isbn10: string | null;
  isbn13: string | null;
  volumeNumber: number | null;
  releaseDate: string | null;
  editionType: EditionType;
  sourceType: string;
  sourceUrl: string;
};

export type MangaSourceResult = {
  candidate: MangaSourceCandidate;
  publicationStatus: PublicationStatus;
  totalVolumes: number | null;
  evidence: SourceEvidence[];
};

export interface MangaMetadataProvider {
  name: string;
  searchSeries(input: { title: string; authorNames: string[]; publisherName?: string }): Promise<MangaSourceCandidate[]>;
  fetchSeriesDetails(candidate: MangaSourceCandidate): Promise<MangaSourceResult>;
}

export type CandidateDecision = "pending" | "auto_approved" | "approved" | "rejected" | "needs_review";
export type MangaUpdateCandidate = {
  id: string;
  mangaId: string;
  proposedVolumes: number | null;
  proposedReleaseDate: string | null;
  proposedStatus: PublicationStatus | null;
  confidence: number;
  evidence: SourceEvidence[];
  conflicts: string[];
  decision: CandidateDecision;
  createdAt: string;
};

export type MangaUpdateRun = {
  id: string;
  mode: "dry_run" | "apply";
  startedAt: string;
  finishedAt: string | null;
  processedCount: number;
  successCount: number;
  failureCount: number;
  candidateCount: number;
  errorSummary: string[];
};
