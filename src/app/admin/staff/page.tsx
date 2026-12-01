"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Pencil, Trash2, CheckCircle, AlertTriangle } from "lucide-react";
import { getAccessToken } from "@/services/auth.service";
import { fetchStaffUsers, updateStaffUser } from "@/services/users.service";
import type { StaffUser, UserRole } from "@/types/user";

type ModalMode = "create" | "edit" | null;
type CreatedCredentials = { email: string; password: string } | null;

export default function StaffPage() {
  const [staff, setStaff] = useState<StaffUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [editingStaff, setEditingStaff] = useState<StaffUser | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [createdCreds, setCreatedCreds] = useState<CreatedCredentials>(null);

  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formRole, setFormRole] = useState<UserRole>("staff");

  const loadStaff = async () => {
    setLoading(true);
    try {
      const data = await fetchStaffUsers();
      setStaff(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadStaff();
  }, []);

  const stats = useMemo(() => {
    return {
      total: staff.length,
      admins: staff.filter((s) => s.role === "admin").length,
      staffMembers: staff.filter((s) => s.role === "staff").length,
    };
  }, [staff]);

  const openCreateModal = () => {
    setFormName("");
    setFormEmail("");
    setFormRole("staff");
    setCreatedCreds(null);
    setModalMode("create");
  };

  const openEditModal = (member: StaffUser) => {
    setEditingStaff(member);
    setFormName(member.name);
    setFormRole(member.role);
    setModalMode("edit");
  };

  const closeModal = () => {
    setModalMode(null);
    setEditingStaff(null);
    setCreatedCreds(null);
  };

  const getHeaders = async () => {
    const accessToken = await getAccessToken();
    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken ?? ""}`,
    };
  };

  const handleSave = async () => {
    setSaving(true);

    try {
      if (modalMode === "create") {
        const res = await fetch("/api/staff", {
          method: "POST",
          headers: await getHeaders(),
          body: JSON.stringify({
            name: formName,
            email: formEmail,
            role: formRole,
          }),
        });

        const result = await res.json();
        if (!result.error) {
          setCreatedCreds(result);
        }
      }

      if (modalMode === "edit" && editingStaff) {
        await updateStaffUser(editingStaff.id, { name: formName, role: formRole });
        closeModal();
      }

      await loadStaff();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await fetch("/api/staff", {
      method: "DELETE",
      headers: await getHeaders(),
      body: JSON.stringify({ id }),
    });

    setDeleteConfirm(null);
    await loadStaff();
  };

  const getRoleBadge = (role: string) => {
    return role === "admin"
      ? "bg-accent/15 text-accent"
      : "bg-emerald-500/15 text-emerald-500";
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-accent border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Staff Management</h1>
        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 bg-accent text-white px-4 py-2 rounded-xl"
        >
          <Plus size={16} /> Add Staff
        </button>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border border-border bg-card">
          <p className="text-sm text-zinc-500">Total Staff</p>
          <h2 className="text-2xl font-bold">{stats.total}</h2>
        </div>

        <div className="p-4 rounded-xl border border-border bg-card">
          <p className="text-sm text-zinc-500">Admins</p>
          <h2 className="text-2xl font-bold text-accent">{stats.admins}</h2>
        </div>

        <div className="p-4 rounded-xl border border-border bg-card">
          <p className="text-sm text-zinc-500">Staff Members</p>
          <h2 className="text-2xl font-bold text-emerald-500">{stats.staffMembers}</h2>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-background/50 text-zinc-500">
            <tr>
              <th className="p-4 text-left">Name</th>
              <th className="p-4 text-left">Role</th>
              <th className="p-4 text-left">Venue ID</th>
              <th className="p-4 text-left">Joined</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>

          <tbody>
            {staff.map((member) => (
              <tr
                key={member.id}
                className="border-t border-border hover:bg-background/40"
              >
                <td className="p-4 font-medium">{member.name}</td>

                <td className="p-4">
                  <span
                    className={`px-3 py-1 rounded-full text-xs ${getRoleBadge(member.role)}`}
                  >
                    {member.role}
                  </span>
                </td>

                <td className="p-4 text-zinc-400">{member.venue_id?.slice(0, 8)}...</td>

                <td className="p-4 text-zinc-400">
                  {new Date(member.created_at).toLocaleDateString("en-US", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </td>

                <td className="p-4 text-right">
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => openEditModal(member)}
                      className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-background hover:shadow-md transition-all text-sm font-medium"
                    >
                      <Pencil size={14} className="text-yellow-400" />
                      Edit
                    </button>

                    <button
                      onClick={() => setDeleteConfirm(member.id)}
                      className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-background hover:shadow-md transition-all text-sm font-medium"
                    >
                      <Trash2 size={14} className="text-red-500" />
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalMode && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
          <div className="bg-card p-6 rounded-xl w-full max-w-md space-y-4">
            {createdCreds ? (
              <div className="text-center space-y-2">
                <CheckCircle className="mx-auto text-green-500" />
                <p>Account created successfully</p>
                <p>Email: {createdCreds.email}</p>
                <p>Password: {createdCreds.password}</p>
                <button onClick={closeModal}>Close</button>
              </div>
            ) : (
              <>
                <h2 className="font-bold">
                  {modalMode === "create" ? "Add Staff" : "Edit Staff"}
                </h2>

                <input
                  placeholder="Name"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full p-3 border rounded"
                />

                {modalMode === "create" && (
                  <input
                    placeholder="Email"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full p-3 border rounded"
                  />
                )}

                <select
                  value={formRole}
                  onChange={(e) => setFormRole(e.target.value as UserRole)}
                  className="w-full p-3 border rounded"
                >
                  <option value="staff">Staff</option>
                  <option value="admin">Admin</option>
                </select>

                <div className="flex justify-end gap-2">
                  <button onClick={closeModal}>Cancel</button>
                  <button
                    onClick={handleSave}
                    className="bg-accent text-white px-4 py-2 rounded"
                  >
                    {saving ? "Saving..." : "Save"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
          <div className="bg-card p-6 rounded-xl space-y-4 text-center">
            <AlertTriangle className="mx-auto text-red-500" />
            <p>Are you sure you want to delete?</p>
            <div className="flex justify-center gap-3">
              <button onClick={() => setDeleteConfirm(null)}>Cancel</button>
              <button onClick={() => handleDelete(deleteConfirm)} className="text-red-500">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
