const test = require("node:test");
const assert = require("node:assert/strict");
const {
  hashStaffInvitationToken,
  isStaffInvitationToken,
  hasInvitationEmail,
} = require("../src/lib/staff-invitations.js");

const validToken = "a".repeat(48);

test("invitation tokens must be URL-safe random-token shaped values", () => {
  assert.equal(isStaffInvitationToken(validToken), true);
  assert.equal(isStaffInvitationToken("short"), false);
  assert.equal(isStaffInvitationToken("a".repeat(61)), false);
  assert.equal(isStaffInvitationToken("contains space and too many chars"), false);
  assert.equal(isStaffInvitationToken(null), false);
});

test("token hashing is deterministic SHA-256 hex and does not return the raw token", () => {
  const hash = hashStaffInvitationToken(validToken);
  assert.match(hash, /^[a-f0-9]{64}$/);
  assert.notEqual(hash, validToken);
  assert.equal(hashStaffInvitationToken(validToken), hash);
});

test("an Auth email is required, but email confirmation status is irrelevant", () => {
  assert.equal(hasInvitationEmail({ email: "staff@example.test", email_confirmed_at: null }), true);
  assert.equal(hasInvitationEmail({ email: "staff@example.test" }), true);
  assert.equal(hasInvitationEmail({ email: null, email_confirmed_at: "2026-12-02T00:00:00Z" }), false);
  assert.equal(hasInvitationEmail({ email: " " }), false);
  assert.equal(hasInvitationEmail(null), false);
});
