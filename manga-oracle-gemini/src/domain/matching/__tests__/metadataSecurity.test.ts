import assert from "node:assert/strict";
import test from "node:test";
import { isMetadataAdminEnabled, isMetadataCronEnabled, isSameOriginJsonMutation, secureTokenMatches } from "../../mangaMetadata/security";

test("metadata admin and cron flags are safe-off", () => {
  assert.equal(isMetadataAdminEnabled(undefined), false);
  assert.equal(isMetadataCronEnabled(undefined), false);
  assert.equal(isMetadataAdminEnabled("TRUE"), true);
});

test("metadata mutations require JSON and reject cross-origin browser requests", () => {
  assert.equal(isSameOriginJsonMutation(new Request("https://example.com/api", { method: "PATCH", headers: { "content-type": "application/json" } })), true);
  assert.equal(isSameOriginJsonMutation(new Request("https://example.com/api", { method: "PATCH", headers: { "content-type": "application/json", origin: "https://example.com" } })), true);
  assert.equal(isSameOriginJsonMutation(new Request("https://example.com/api", { method: "PATCH", headers: { "content-type": "application/json", origin: "https://evil.example" } })), false);
  assert.equal(isSameOriginJsonMutation(new Request("https://example.com/api", { method: "PATCH", headers: { "content-type": "text/plain" } })), false);
});

test("protected metadata routes require an exact bearer token", () => {
  assert.equal(secureTokenMatches("Bearer correct", "correct"), true);
  assert.equal(secureTokenMatches("Bearer wrong", "correct"), false);
  assert.equal(secureTokenMatches(null, "correct"), false);
  assert.equal(secureTokenMatches("Bearer correct", undefined), false);
});
