export function parseMetadataCronOptions(request: Request): { dryRun: boolean; limit: number } {
  const url = new URL(request.url);
  const dryRun = url.searchParams.get("dryRun") === "true";
  const requestedLimit = Number(url.searchParams.get("limit") || 20);
  const limit = Number.isFinite(requestedLimit) ? Math.max(1, Math.min(20, Math.trunc(requestedLimit))) : 20;
  return { dryRun, limit };
}
