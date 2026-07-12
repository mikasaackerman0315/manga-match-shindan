export function enabled(value: string | undefined): boolean {
  return `${value || ""}`.trim().toLowerCase() === "true";
}

export function secureTokenMatches(headerValue: string | null, expected: string | undefined): boolean {
  if (!expected || !headerValue?.startsWith("Bearer ")) return false;
  const actual = headerValue.slice(7);
  if (actual.length !== expected.length) return false;
  let difference = 0;
  for (let index = 0; index < actual.length; index += 1) difference |= actual.charCodeAt(index) ^ expected.charCodeAt(index);
  return difference === 0;
}

export function isMetadataAdminEnabled(value = process.env.MANGA_METADATA_ADMIN_ENABLED): boolean { return enabled(value); }
export function isMetadataCronEnabled(value = process.env.MANGA_METADATA_CRON_ENABLED): boolean { return enabled(value); }

export function isSameOriginJsonMutation(request: Request): boolean {
  const contentType = request.headers.get("content-type") || "";
  if (!contentType.toLowerCase().startsWith("application/json")) return false;
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}
