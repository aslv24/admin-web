// @ts-check

const { createHash } = require("node:crypto");

/** @param {string} token */
function hashStaffInvitationToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

/** @param {unknown} token */
function isStaffInvitationToken(token) {
  return typeof token === "string" && /^[A-Za-z0-9_-]{40,60}$/.test(token);
}

/** @param {{ email?: string | null } | null} user */
function hasInvitationEmail(user) {
  return Boolean(typeof user?.email === "string" && user.email.trim());
}

exports.hashStaffInvitationToken = hashStaffInvitationToken;
exports.isStaffInvitationToken = isStaffInvitationToken;
exports.hasInvitationEmail = hasInvitationEmail;
