// @ts-check

/**
 * Resolve a canonical NIGHTLIFE role only from the caller's trusted membership.
 * @param {{ user_id?: unknown, role?: unknown, venue_id?: unknown } | null} membership
 * @param {string | null | undefined} authUserId
 * @returns {{ userId: string, role: "branch_admin" | "staff", venueId: string } | null}
 */
function resolveBranchActor(membership, authUserId) {
  if (!authUserId || !membership || membership.user_id !== authUserId) return null;
  if (typeof membership.venue_id !== "string") return null;
  if (membership.role !== "branch_admin" && membership.role !== "staff") return null;
  return { userId: authUserId, role: membership.role, venueId: membership.venue_id };
}

/**
 * Staff administration is branch-admin-only. Caller-controlled roles and
 * venue assignments are not accepted as part of an invitation request.
 * @param {{ userId: string, role: string, venueId: string }} actor
 * @param {{ role?: unknown, venue_id?: unknown, venueId?: unknown, user_id?: unknown, userId?: unknown }} payload
 * @returns {boolean}
 */
function mayInviteStaff(actor, payload) {
  return actor.role === "branch_admin" && !["role", "venue_id", "venueId", "user_id", "userId"].some((key) => Object.hasOwn(payload, key));
}

/**
 * @param {{ userId: string, role: string, venueId: string }} actor
 * @param {{ user_id?: unknown, role?: unknown, venue_id?: unknown } | null} targetMembership
 * @param {{ id?: unknown } | null} targetProfile
 * @returns {boolean}
 */
function mayManageStaffTarget(actor, targetMembership, targetProfile) {
  return Boolean(
    actor.role === "branch_admin" &&
    targetMembership &&
    targetProfile &&
    targetMembership.user_id !== actor.userId &&
    targetMembership.user_id === targetProfile.id &&
    targetMembership.role === "staff" &&
    targetMembership.venue_id === actor.venueId
  );
}

/** @param {string | null} authorization */
function getBearerToken(authorization) {
  const match = authorization?.match(/^Bearer\s+(\S+)$/i);
  return match?.[1] ?? null;
}

/**
 * Resolve an Authorization header only through the supplied server verifier.
 * @template {{ id: string }} T
 * @param {string | null} authorization
 * @param {(token: string) => Promise<T | null>} verifyToken
 * @returns {Promise<T | null>}
 */
async function getVerifiedUser(authorization, verifyToken) {
  const token = getBearerToken(authorization);
  if (!token) return null;
  try {
    const user = await verifyToken(token);
    return user && typeof user.id === "string" && user.id ? user : null;
  } catch {
    return null;
  }
}

exports.resolveBranchActor = resolveBranchActor;
exports.mayInviteStaff = mayInviteStaff;
exports.mayManageStaffTarget = mayManageStaffTarget;
exports.getBearerToken = getBearerToken;
exports.getVerifiedUser = getVerifiedUser;
