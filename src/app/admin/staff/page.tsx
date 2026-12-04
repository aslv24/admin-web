"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, Check, Copy, MailPlus, Pencil, Trash2, UserPlus, X } from "lucide-react";
import {
  createStaffInvitation,
  deleteStaffUser,
  fetchStaffManagement,
  revokeStaffInvitation,
  StaffInvitation,
  updateStaffUser,
} from "@/services/users.service";
import type { StaffUser } from "@/types/user";

type ModalMode = "invite" | "edit" | null;

export default function StaffPage() {
  const [staff, setStaff] = useState<StaffUser[]>([]);
  const [invitations, setInvitations] = useState<StaffInvitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [editingStaff, setEditingStaff] = useState<StaffUser | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [invitePath, setInvitePath] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadStaff = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await fetchStaffManagement();
      setStaff(result.staff);
      setInvitations(result.invitations);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Staff data could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadStaff(); }, [loadStaff]);

  const totalStaff = useMemo(() => staff.length, [staff]);

  function openInvite() {
    setFormName("");
    setFormEmail("");
    setInvitePath("");
    setCopied(false);
    setError("");
    setNotice("");
    setEditingStaff(null);
    setModalMode("invite");
  }

  function openEdit(member: StaffUser) {
    setEditingStaff(member);
    setFormName(member.name);
    setError("");
    setNotice("");
    setModalMode("edit");
  }

  function closeModal() {
    setModalMode(null);
    setEditingStaff(null);
    setInvitePath("");
  }

  async function handleSave() {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      if (modalMode === "invite") {
        const result = await createStaffInvitation({ name: formName, email: formEmail });
        setInvitePath(new URL(result.invitePath, window.location.origin).toString());
        setNotice("Invitation created. Copy and share the link with the invited staff member.");
        await loadStaff();
      } else if (modalMode === "edit" && editingStaff) {
        await updateStaffUser(editingStaff.id, { name: formName });
        setNotice("Staff profile updated.");
        closeModal();
        await loadStaff();
      }
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Staff request could not be completed.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setError("");
    setNotice("");
    try {
      await deleteStaffUser(id);
      setDeleteConfirm(null);
      setNotice("Staff account removed.");
      await loadStaff();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Staff account could not be removed.");
    }
  }

  async function handleRevoke(id: string) {
    setError("");
    setNotice("");
    try {
      await revokeStaffInvitation(id);
      setNotice("Invitation revoked.");
      await loadStaff();
    } catch (revokeError) {
      setError(revokeError instanceof Error ? revokeError.message : "Invitation could not be revoked.");
    }
  }

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(invitePath);
      setCopied(true);
    } catch {
      setError("Copy failed. Select and copy the invitation link.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-bold">Staff Management</h1><p className="mt-1 text-sm text-zinc-500">Manage Staff assigned to your venue.</p></div>
        <button onClick={openInvite} className="flex items-center gap-2 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white"><MailPlus size={16} /> Invite Staff</button>
      </div>

      {(error || notice) && <div role={error ? "alert" : "status"} className={`rounded-xl border p-3 text-sm ${error ? "border-red-500/20 bg-red-500/10 text-red-400" : "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"}`}>{error || notice}</div>}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-4"><p className="text-sm text-zinc-500">Venue Staff</p><h2 className="text-2xl font-bold">{totalStaff}</h2></div>
        <div className="rounded-xl border border-border bg-card p-4"><p className="text-sm text-zinc-500">Pending invitations</p><h2 className="text-2xl font-bold">{invitations.length}</h2></div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="border-b border-border px-4 py-3 font-semibold">Staff accounts</div>
        {loading ? <p className="p-6 text-sm text-zinc-500">Loading staff...</p> : staff.length === 0 ? <p className="p-6 text-sm text-zinc-500">No staff accounts are assigned to this venue.</p> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-sm">
            <thead className="bg-background/50 text-zinc-500"><tr><th className="p-4 text-left">Name</th><th className="p-4 text-left">Email</th><th className="p-4 text-left">Role</th><th className="p-4 text-left">Joined</th><th className="p-4 text-right">Actions</th></tr></thead>
            <tbody>{staff.map((member) => <tr key={member.id} className="border-t border-border">
              <td className="p-4 font-medium">{member.name}</td><td className="p-4 text-zinc-400">{member.email}</td><td className="p-4">Staff</td>
              <td className="p-4 text-zinc-400">{new Date(member.created_at).toLocaleDateString()}</td>
              <td className="p-4"><div className="flex justify-end gap-2">
                <button onClick={() => openEdit(member)} aria-label={`Edit ${member.name}`} className="rounded-lg border border-border p-2"><Pencil size={14} /></button>
                <button onClick={() => setDeleteConfirm(member.id)} aria-label={`Remove ${member.name}`} className="rounded-lg border border-border p-2 text-red-500"><Trash2 size={14} /></button>
              </div></td>
            </tr>)}</tbody>
          </table></div>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="border-b border-border px-4 py-3 font-semibold">Pending invitations</div>
        {loading ? <p className="p-6 text-sm text-zinc-500">Loading invitations...</p> : invitations.length === 0 ? <p className="p-6 text-sm text-zinc-500">No pending invitations.</p> : (
          <div className="divide-y divide-border">{invitations.map((invitation) => <div key={invitation.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div><p className="font-medium">{invitation.name} <span className="font-normal text-zinc-500">({invitation.email})</span></p><p className="mt-1 text-xs text-zinc-500">Expires {new Date(invitation.expires_at).toLocaleString()}</p></div>
            <button onClick={() => void handleRevoke(invitation.id)} className="rounded-lg border border-border px-3 py-2 text-xs font-medium hover:border-red-500/40 hover:text-red-500">Revoke</button>
          </div>)}</div>
        )}
      </section>

      {modalMode && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
        <section className="w-full max-w-md space-y-4 rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center justify-between"><h2 className="font-semibold">{modalMode === "invite" ? "Invite Staff" : "Edit Staff Profile"}</h2><button onClick={closeModal} aria-label="Close"><X size={18} /></button></div>
          {invitePath ? <div className="space-y-3"><p className="text-sm text-zinc-500">This one-time invitation link expires in 48 hours. Anyone who possesses the link may claim it, so share it privately with the invited person. It is shown only after creation; copy it now.</p><input readOnly value={invitePath} onFocus={(event) => event.currentTarget.select()} className="w-full rounded-xl border border-border bg-background p-3 text-xs" /><button onClick={() => void copyInvite()} className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white">{copied ? <Check size={16} /> : <Copy size={16} />}{copied ? "Copied" : "Copy invitation link"}</button></div> : <>
            {modalMode === "invite" && <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">The invitation link is a bearer credential. Anyone who possesses it may claim the invitation, so share it privately with the invited person.</p>}
            {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
            <label className="block space-y-2 text-sm"><span>Name</span><input required maxLength={120} value={formName} onChange={(event) => setFormName(event.target.value)} className="w-full rounded-xl border border-border bg-background p-3" /></label>
            {modalMode === "invite" && <label className="block space-y-2 text-sm"><span>Email</span><input required type="email" maxLength={254} value={formEmail} onChange={(event) => setFormEmail(event.target.value)} className="w-full rounded-xl border border-border bg-background p-3" /></label>}
            {modalMode === "edit" && <p className="text-xs text-zinc-500">Role and venue assignment cannot be changed here.</p>}
            <div className="flex justify-end gap-2"><button onClick={closeModal} className="rounded-lg border border-border px-3 py-2 text-sm">Cancel</button><button disabled={saving} onClick={() => void handleSave()} className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{saving ? "Saving..." : modalMode === "invite" ? "Create Invitation" : "Save Name"}</button></div>
          </>}
        </section>
      </div>}

      {deleteConfirm && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"><section className="space-y-4 rounded-2xl border border-border bg-card p-6 text-center"><AlertTriangle className="mx-auto text-red-500" /><p>Remove this Staff account from your venue?</p><div className="flex justify-center gap-3"><button onClick={() => setDeleteConfirm(null)} className="rounded-lg border border-border px-4 py-2">Cancel</button><button onClick={() => void handleDelete(deleteConfirm)} className="rounded-lg bg-red-600 px-4 py-2 text-white">Remove Staff</button></div></section></div>}
    </div>
  );
}
