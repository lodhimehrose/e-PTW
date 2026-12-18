"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Mail, Pencil, Trash2, UserPlus } from "lucide-react";
import { addTeamMember, removeTeamMember, resendTeamInvite, updateTeamMember } from "@/app/actions/team";
import { PERMISSIONS, ROLE_PRESETS, type Permission } from "@/lib/team-permissions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { notify } from "@/components/notice-bar";

export type TeamRow = {
  id: string;
  email: string;
  full_name: string | null;
  job_title: string | null;
  role: string;
  permissions: string[];
  active: boolean;
  created_at: string;
  invited_by: string | null;
};

type Draft = { email: string; fullName: string; jobTitle: string; role: string; permissions: Permission[]; active: boolean };

const blank: Draft = { email: "", fullName: "", jobTitle: "", role: "Viewer", permissions: ["view"], active: true };

function MemberForm({
  draft,
  setDraft,
  editingEmail,
}: {
  draft: Draft;
  setDraft: (draft: Draft) => void;
  editingEmail?: string;
}) {
  const presetNames = ROLE_PRESETS.map((preset) => preset.role);
  const isCustom = !presetNames.includes(draft.role);
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label>Full name</Label>
          <Input value={draft.fullName} onChange={(e) => setDraft({ ...draft, fullName: e.target.value })} />
        </div>
        <div>
          <Label>Email</Label>
          {editingEmail ? <Input value={editingEmail} disabled /> : <Input type="email" value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} />}
        </div>
        <div>
          <Label>Job title (optional)</Label>
          <Input value={draft.jobTitle} placeholder="e.g. FM Engineer" onChange={(e) => setDraft({ ...draft, jobTitle: e.target.value })} />
        </div>
        <div>
          <Label>Role name</Label>
          <Input value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value })} />
        </div>
      </div>

      <div>
        <p className="text-sm font-semibold text-foreground">Start from a role</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {ROLE_PRESETS.map((preset) => (
            <button
              key={preset.role}
              type="button"
              onClick={() => setDraft({ ...draft, role: preset.role, permissions: [...preset.permissions] })}
              className={`rounded-full border px-3.5 py-1.5 text-sm font-medium ${
                draft.role === preset.role
                  ? "border-sma-navy bg-sma-navy text-white dark:border-sma-gold dark:bg-sma-gold dark:text-sma-navy-deep"
                  : "border-border bg-card text-foreground hover:border-sma-gold/60"
              }`}
            >
              {preset.role}
            </button>
          ))}
          {isCustom && <span className="rounded-full border border-sma-gold/60 bg-accent px-3.5 py-1.5 text-sm font-medium">Custom: {draft.role || "unnamed"}</span>}
        </div>
      </div>

      <div>
        <p className="text-sm font-semibold text-foreground">Access</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {PERMISSIONS.map((permission) => {
            const on = draft.permissions.includes(permission.key);
            const locked = permission.key === "view";
            return (
              <label
                key={permission.key}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${on ? "border-sma-gold/60 bg-accent/60" : "border-border"} ${locked ? "opacity-80" : ""}`}
              >
                <Checkbox
                  checked={on}
                  disabled={locked}
                  onCheckedChange={(checked) =>
                    setDraft({
                      ...draft,
                      permissions: checked
                        ? Array.from(new Set([...draft.permissions, permission.key]))
                        : draft.permissions.filter((key) => key !== permission.key),
                    })
                  }
                  className="mt-0.5"
                />
                <span>
                  <span className="block text-sm font-semibold text-foreground">{permission.label}</span>
                  <span className="block text-xs text-muted-foreground">{permission.hint}</span>
                </span>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function TeamManager({ members }: { members: TeamRow[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState<Draft>(blank);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [edit, setEdit] = useState<Draft>(blank);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);

  function run(fn: () => Promise<{ ok: boolean; error?: string; notice?: string }>, after?: () => void) {
    start(async () => {
      const result = await fn();
      if (!result.ok) {
        notify(result.error || "Something went wrong.", "error");
        return;
      }
      if (result.notice) notify(result.notice, "ok");
      after?.();
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {!adding ? (
        <Button onClick={() => setAdding(true)}>
          <UserPlus className="h-4 w-4" /> Add team user
        </Button>
      ) : (
        <section className="animate-rise space-y-5 rounded-3xl bg-card p-6 shadow-md ring-1 ring-border sm:p-8">
          <h2 className="text-lg font-bold text-foreground">Add team user</h2>
          <MemberForm draft={draft} setDraft={setDraft} />
          <div className="flex flex-wrap gap-3">
            <Button
              disabled={pending}
              onClick={() =>
                run(
                  () => addTeamMember({ email: draft.email, fullName: draft.fullName, jobTitle: draft.jobTitle, role: draft.role, permissions: draft.permissions }),
                  () => {
                    setDraft(blank);
                    setAdding(false);
                  },
                )
              }
            >
              {pending ? "Adding…" : "Add and send invitation"}
            </Button>
            <Button variant="outline" onClick={() => { setAdding(false); setDraft(blank); }}>
              Cancel
            </Button>
          </div>
        </section>
      )}

      <div className="overflow-x-auto rounded-2xl border border-border/80 bg-card shadow-md">
        <table className="w-full text-sm">
          <thead className="bg-muted/70 text-left text-xs uppercase tracking-[0.1em] text-muted-foreground">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">Role</th>
              <th className="p-3">Access</th>
              <th className="p-3">Status</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {members.map((member) => (
              <tr key={member.id} className="border-t border-border/70 align-top">
                {editingId === member.id ? (
                  <td colSpan={5} className="p-5">
                    <MemberForm draft={edit} setDraft={setEdit} editingEmail={member.email} />
                    <label className="mt-4 flex items-center gap-2 text-sm font-medium">
                      <Checkbox checked={edit.active} onCheckedChange={(checked) => setEdit({ ...edit, active: Boolean(checked) })} />
                      Active (untick to block sign-in to the admin panel)
                    </label>
                    <div className="mt-4 flex flex-wrap gap-3">
                      <Button
                        disabled={pending}
                        onClick={() =>
                          run(
                            () => updateTeamMember(member.id, { fullName: edit.fullName, jobTitle: edit.jobTitle, role: edit.role, permissions: edit.permissions, active: edit.active }),
                            () => setEditingId(null),
                          )
                        }
                      >
                        {pending ? "Saving…" : "Save changes"}
                      </Button>
                      <Button variant="outline" onClick={() => setEditingId(null)}>Cancel</Button>
                    </div>
                  </td>
                ) : (
                  <>
                    <td className="p-3">
                      <p className="font-semibold text-foreground">{member.full_name || member.email}</p>
                      <p className="text-xs text-muted-foreground">{member.email}</p>
                      {member.job_title && <p className="text-xs text-muted-foreground">{member.job_title}</p>}
                    </td>
                    <td className="p-3 font-medium">{member.role}</td>
                    <td className="p-3">
                      <div className="flex max-w-md flex-wrap gap-1">
                        {PERMISSIONS.filter((p) => member.permissions.includes(p.key) || p.key === "view").map((p) => (
                          <span key={p.key} className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-foreground">{p.label}</span>
                        ))}
                      </div>
                    </td>
                    <td className="p-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${member.active ? "bg-emerald-50 text-emerald-800 ring-emerald-300" : "bg-slate-100 text-slate-600 ring-slate-300"}`}>
                        {member.active ? "Active" : "Blocked"}
                      </span>
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(member.id);
                            setEdit({
                              email: member.email,
                              fullName: member.full_name || "",
                              jobTitle: member.job_title || "",
                              role: member.role,
                              permissions: (member.permissions as Permission[]).length ? (member.permissions as Permission[]) : ["view"],
                              active: member.active,
                            });
                          }}
                          className="inline-flex items-center gap-1.5 rounded-md bg-muted px-2 py-1 text-xs font-semibold text-foreground hover:bg-sma-navy hover:text-white"
                        >
                          <Pencil className="h-3 w-3" /> Edit
                        </button>
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => run(() => resendTeamInvite(member.id))}
                          className="inline-flex items-center gap-1.5 rounded-md bg-muted px-2 py-1 text-xs font-semibold text-foreground hover:bg-sma-navy hover:text-white"
                        >
                          <Mail className="h-3 w-3" /> Send sign-in link
                        </button>
                        {confirmRemove === member.id ? (
                          <span className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={pending}
                              onClick={() => run(() => removeTeamMember(member.id), () => setConfirmRemove(null))}
                              className="rounded-md bg-red-600 px-2 py-1 text-xs font-semibold text-white hover:bg-red-700"
                            >
                              Remove from team
                            </button>
                            <button type="button" onClick={() => setConfirmRemove(null)} className="rounded-md bg-muted px-2 py-1 text-xs font-semibold">
                              Cancel
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmRemove(member.id)}
                            className="inline-flex items-center gap-1.5 rounded-md bg-red-50 px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-600 hover:text-white"
                          >
                            <Trash2 className="h-3 w-3" /> Remove
                          </button>
                        )}
                      </div>
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {!members.length && <p className="p-6 text-center text-sm text-muted-foreground">No team users yet. Add the first one above.</p>}
      </div>
    </div>
  );
}
