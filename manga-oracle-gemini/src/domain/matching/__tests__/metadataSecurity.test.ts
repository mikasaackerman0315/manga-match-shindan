import assert from "node:assert/strict";
import test from "node:test";
import { isMetadataAdminEnabled, isMetadataCronEnabled, secureTokenMatches } from "../../mangaMetadata/security";

test("metadata admin and cron flags are safe-off", () => {
  assert.equal(isMetadataAdminEnabled(undefined), false);
  assert.equal(isMetadataCronEnabled(undefined), false);
  assert.equal(isMetadataAdminEnabled("TRUE"), true);
});

test("protected metadata routes require an exact bearer token", () => {
  assert.equal(secureTokenMatches("Bearer correct", "correct"), true);
  assert.equal(secureTokenMatches("Bearer wrong", "correct"), false);
  assert.equal(secureTokenMatches(null, "correct"), false);
  assert.equal(secureTokenMatches("Bearer correct", undefined), false);
});
