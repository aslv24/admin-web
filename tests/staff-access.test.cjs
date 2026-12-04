const test = require("node:test");
const assert = require("node:assert/strict");
const {
  getBearerToken,
  getVerifiedUser,
  mayInviteStaff,
  mayManageStaffTarget,
  resolveBranchActor,
} = require("../src/lib/staff-access.js");

const branchAdminMembership = {
  user_id: "admin-a1",
  role: "branch_admin",
  venue_id: "venue-a1",
};
const staffActor = {
  userId: "staff-a1",
  role: "staff",
  venueId: "venue-a1",
};

test("missing, malformed, and server-rejected authentication has no identity", async () => {
  assert.equal(getBearerToken(null), null);
  assert.equal(getBearerToken("Basic abc"), null);
  assert.equal(getBearerToken("Bearer token extra"), null);
  assert.equal(getBearerToken("Bearer valid-token"), "valid-token");
  let verifyCalls = 0;
  const verifyToken = async (token) => {
    verifyCalls += 1;
    return token === "valid-token" ? { id: "auth-user" } : null;
  };
  assert.equal(await getVerifiedUser(null, verifyToken), null);
  assert.equal(await getVerifiedUser("Bearer invalid-token", verifyToken), null);
  assert.deepEqual(await getVerifiedUser("Bearer valid-token", verifyToken), { id: "auth-user" });
  assert.equal(verifyCalls, 2);
  assert.equal(resolveBranchActor(branchAdminMembership, null), null);
});

test("role is derived only from the canonical membership", () => {
  assert.equal(resolveBranchActor({ ...branchAdminMembership, role: "owner" }, "admin-a1"), null);
  assert.equal(resolveBranchActor(null, "admin-a1"), null);
  assert.deepEqual(
    resolveBranchActor(branchAdminMembership, "admin-a1"),
    { userId: "admin-a1", role: "branch_admin", venueId: "venue-a1" }
  );
  assert.deepEqual(
    resolveBranchActor({ user_id: "staff-a1", role: "staff", venue_id: "venue-a1" }, "staff-a1"),
    { userId: "staff-a1", role: "staff", venueId: "venue-a1" }
  );
});

test("membership must belong to the verified Auth user and include one venue", () => {
  assert.equal(resolveBranchActor({ ...branchAdminMembership, user_id: "other-user" }, "admin-a1"), null);
  assert.equal(resolveBranchActor({ ...branchAdminMembership, venue_id: null }, "admin-a1"), null);
});

test("staff cannot invite accounts, and invitation role or venue cannot be supplied", () => {
  const branchAdmin = { userId: "admin-a1", role: "branch_admin", venueId: "venue-a1" };
  assert.equal(mayInviteStaff(branchAdmin, {}), true);
  assert.equal(mayInviteStaff(branchAdmin, { name: "Alex", email: "alex@example.test" }), true);
  assert.equal(mayInviteStaff(staffActor, { name: "Alex", email: "alex@example.test" }), false);
  assert.equal(mayInviteStaff(branchAdmin, { role: "branch_admin" }), false);
  assert.equal(mayInviteStaff(branchAdmin, { role: "staff" }), false);
  assert.equal(mayInviteStaff(branchAdmin, { venue_id: "venue-b1" }), false);
  assert.equal(mayInviteStaff(branchAdmin, { user_id: "attacker" }), false);
  assert.equal(mayInviteStaff(branchAdmin, { userId: "attacker" }), false);
});

test("branch admins cannot access cross-venue or cross-group staff", () => {
  const membership = { user_id: "staff-a1", role: "staff", venue_id: "venue-a1" };
  const profile = { id: "staff-a1" };
  const branchAdmin = { userId: "admin-a1", role: "branch_admin", venueId: "venue-a1" };

  assert.equal(mayManageStaffTarget(branchAdmin, membership, profile), true);
  assert.equal(mayManageStaffTarget(staffActor, membership, profile), false);
  assert.equal(mayManageStaffTarget(branchAdmin, { ...membership, venue_id: "venue-b1" }, profile), false);
  assert.equal(mayManageStaffTarget(branchAdmin, membership, { id: "other-user" }), false);
});

test("branch admins cannot promote or delete arbitrary users", () => {
  const branchAdmin = { userId: "admin-a1", role: "branch_admin", venueId: "venue-a1" };
  const staffMembership = { user_id: "staff-a1", role: "staff", venue_id: "venue-a1" };
  const staffProfile = { id: "staff-a1" };

  assert.equal(mayManageStaffTarget(branchAdmin, { ...staffMembership, role: "branch_admin" }, staffProfile), false);
  assert.equal(mayManageStaffTarget(branchAdmin, staffMembership, { id: "another-user" }), false);
  assert.equal(mayManageStaffTarget(branchAdmin, null, null), false);
});
