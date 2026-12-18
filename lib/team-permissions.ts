// Pure data, safe to use in middleware and the browser.

/** What a team user can be allowed to do in the admin panel. */
export const PERMISSIONS = [
  { key: "view", label: "View dashboard and submissions", hint: "Open permits, gate passes, documents and download PDFs." },
  { key: "approve", label: "Approve and reject", hint: "Make the approval decision on permits and gate passes." },
  { key: "edit", label: "Edit submissions", hint: "Change details, EHSQ classification, SMA signatures and gate passes." },
  { key: "gate", label: "Gate log and revalidation", hint: "Record gate entry/exit and daily revalidation (security)." },
  { key: "delete", label: "Delete and restore", hint: "Move submissions to Deleted, restore them or delete them for good." },
  { key: "export", label: "Export", hint: "Download the submissions list to Excel." },
  { key: "settings", label: "Settings", hint: "Change notification emails, buildings and other settings." },
  { key: "team", label: "Manage team", hint: "Add team users, set their role and access." },
] as const;

export type Permission = (typeof PERMISSIONS)[number]["key"];

export const ALL_PERMISSIONS: Permission[] = PERMISSIONS.map((p) => p.key);

/** Ready-made roles. The admin can still tick or untick any access for a person. */
export const ROLE_PRESETS: { role: string; permissions: Permission[] }[] = [
  { role: "Administrator", permissions: ALL_PERMISSIONS },
  { role: "Approver", permissions: ["view", "approve", "edit", "gate", "export"] },
  { role: "Reviewer", permissions: ["view", "edit", "export"] },
  { role: "Security", permissions: ["view", "gate"] },
  { role: "Viewer", permissions: ["view"] },
];

/** Which permission each admin page needs. */
export const PAGE_PERMISSIONS: { prefix: string; permission: Permission }[] = [
  { prefix: "/admin/team", permission: "team" },
  { prefix: "/admin/settings", permission: "settings" },
  { prefix: "/admin/deleted", permission: "delete" },
  { prefix: "/admin/submissions", permission: "view" },
  { prefix: "/admin/status", permission: "view" },
  { prefix: "/admin/qr", permission: "view" },
];

export function cleanPermissions(list: unknown): Permission[] {
  const allowed = new Set<string>(ALL_PERMISSIONS);
  const picked = Array.isArray(list) ? list.map(String).filter((item) => allowed.has(item)) : [];
  // Everyone on the team can at least see the dashboard.
  return Array.from(new Set(["view", ...picked])) as Permission[];
}

export function pagePermission(path: string): Permission {
  return PAGE_PERMISSIONS.find((item) => path.startsWith(item.prefix))?.permission ?? "view";
}
