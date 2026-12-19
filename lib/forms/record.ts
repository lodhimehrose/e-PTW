import type { SupabaseClient } from "@supabase/supabase-js";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

export type FormWorker = { id?: string; full_name: string; trade: string; emirates_id: string; eid_expiry: string; mobile?: string };
export type FormVehicle = { id?: string; vehicle_type: string | null; plate_no: string | null; driver_name: string | null };
export type FormTool = { id?: string; description: string | null; quantity: string | null; serial_id: string | null };
export type FormGateLog = { id?: string; date?: string; time_in?: string | null; workers_in?: number | null; time_out?: string | null; workers_out?: number | null; guard_name?: string | null; created_at?: string };
export type FormDocument = { id?: string; file_name: string | null; file_url: string; doc_type?: string };

export type FormApproval = {
  decision: string;
  adminName: string;
  signedAt: string;
  conditions?: string;
};

/** Everything needed to show or print a submitted form, with values under the keys the form layout uses. */
export type FormRecord = {
  id: string;
  type: string;
  refNo: string;
  status: string;
  companyName: string;
  values: Record<string, unknown>;
  workers: FormWorker[];
  vehicles: FormVehicle[];
  tools: FormTool[];
  gateLogs: FormGateLog[];
  documents: FormDocument[];
  signaturePath: string | null;
  approval: FormApproval | null;
  verifyToken: string | null;
};

const RELATIONS = "*, workers(*), documents(*), vehicles(*), tools(*), gate_logs(*)";
const APPROVED = new Set(["approved", "approved_with_conditions", "active", "expired", "closed"]);

/** "Other" free text that goes with each tick list. */
export const OTHER_TEXT_KEYS: Record<string, string[]> = {
  risks: ["riskOther"],
  criticalWorks: ["criticalOther", "criticalWorksOther"],
  lightWorks: ["lightOther", "lightWorksOther"],
  safetyControls: ["safetyOther"],
  ppe: ["ppeOther"],
  equipment: ["equipmentOther"],
  ehsqCriticalWorks: ["ehsqCriticalOther"],
  ehsqSafetyControls: ["ehsqSafetyOther"],
};

function first(...values: unknown[]) {
  for (const value of values) {
    if (value == null) continue;
    if (typeof value === "string" && !value.trim()) continue;
    if (Array.isArray(value) && !value.length) continue;
    return value;
  }
  return undefined;
}

/** Dates in the database hold the local time the contractor typed, so read them as text. */
function dateOf(value: unknown) {
  const text = typeof value === "string" ? value : "";
  return /^\d{4}-\d{2}-\d{2}/.test(text) ? text.slice(0, 10) : "";
}

function timeOf(value: unknown) {
  const text = typeof value === "string" ? value : "";
  const match = text.match(/T(\d{2}:\d{2})/);
  return match ? match[1] : /^\d{2}:\d{2}$/.test(text) ? text : "";
}

function localDateTime(value: unknown) {
  const date = dateOf(value);
  const time = timeOf(value);
  return date ? `${date}${time ? `T${time}` : ""}` : "";
}

function buildValues(sub: Row, linked: Row | null, workers: FormWorker[], approval: FormApproval | null) {
  const data = (sub.data ?? {}) as Record<string, unknown>;
  const base = (linked?.data ?? {}) as Record<string, unknown>;
  const lead = workers[0];
  const isGate = sub.type === "gate_pass";
  // A gate pass borrows the permit's details, but not the EHSQ classification or SMA signatures.
  const borrowed = Object.fromEntries(Object.entries(base).filter(([key]) => !/^(ehsq|fm|security)/.test(key)));
  const source = isGate ? { ...borrowed, ...data } : data;

  const values: Record<string, unknown> = {
    ...source,
    companyName: first(sub.company_name, data.companyName, linked?.company_name, base.companyName) ?? "",
    contactEmail: first(sub.contact_email, data.contactEmail, linked?.contact_email) ?? "",
    applicantEmail: first(data.applicantEmail, sub.contact_email, linked?.contact_email) ?? "",
    building: first(sub.building, data.building, linked?.building, base.building) ?? "",
    tradeLicenseNo: first(data.tradeLicenseNo, base.tradeLicenseNo),
    tradeLicenseExpiry: first(data.tradeLicenseExpiry, base.tradeLicenseExpiry),
    maxWorkers: first(data.maxWorkers, sub.max_workers, linked?.max_workers, workers.length || undefined),
    workerCount: workers.length,
  };

  if (sub.type === "ptw_standard") {
    values.workDescription = first(data.workDescription, data.description);
    values.startDate = first(data.startDate, dateOf(sub.start_at));
    values.endDate = first(data.endDate, dateOf(sub.end_at));
    values.timeFrom = first(data.timeFrom, timeOf(sub.start_at));
    values.timeTo = first(data.timeTo, timeOf(sub.end_at));
  }

  if (sub.type === "ptw_emergency") {
    values.workScope = first(data.workScope, data.description, data.workDescription, data.riskOther);
    values.validFrom = first(data.validFrom, localDateTime(sub.start_at));
    values.validUntil = first(data.validUntil, localDateTime(sub.end_at));
    values.timeFrom = first(data.timeFrom, timeOf(data.validFrom), timeOf(sub.start_at));
    values.timeTo = first(data.timeTo, timeOf(data.validUntil), timeOf(sub.end_at));
  }

  if (isGate) {
    values.permitType = first(
      data.permitType,
      linked ? (linked.type === "ptw_emergency" ? "Emergency" : "Standard") : undefined,
      String(data.form || "").toUpperCase().includes("08A") ? "Emergency" : undefined,
    );
    values.sourcePermit = first(data.sourcePermit, data.linkedPermitRef, sub.linked_ref_no);
    values.supervisorName = first(data.supervisorName, base.supervisorName, base.declarantName, lead?.full_name);
    values.supervisorPhone = first(data.supervisorPhone, base.supervisorPhone, base.applicantPhone, lead?.mobile);
    values.department = first(data.department, base.department);
    values.purpose = first(data.purpose, base.workDescription, base.description, base.riskOther);
    values.entryFrom = first(data.entryFrom, dateOf(sub.start_at), base.startDate, dateOf(base.validFrom), dateOf(linked?.start_at));
    values.entryTo = first(data.entryTo, dateOf(sub.end_at), base.endDate, dateOf(base.validUntil), dateOf(linked?.end_at));
    values.hoursFrom = first(data.hoursFrom, data.timeFrom, base.timeFrom, timeOf(linked?.start_at));
    values.hoursTo = first(data.hoursTo, data.timeTo, base.timeTo, timeOf(linked?.end_at));
    values.declarantName = first(data.declarantName, base.declarantName);
    values.declarantDesignation = first(data.declarantDesignation, base.declarantDesignation);
    values.signedDate = first(data.signedDate, dateOf(data.submittedAt), dateOf(base.submittedAt), dateOf(sub.created_at));
    values.undertakings = first(data.undertakings, base.undertakings);
    values.declaration = first(data.declaration, data.declarantName || base.declarantName ? true : undefined);
  }

  if (approval) {
    const decision = approval.decision.replace(/_/g, " ");
    values.approval = `${decision.charAt(0).toUpperCase()}${decision.slice(1)} by ${approval.adminName} on ${approval.signedAt.slice(0, 10)}${approval.conditions ? `. Conditions: ${approval.conditions}` : ""}`;
  }

  return values;
}

/**
 * Load a submission with everything its form shows. A gate pass issued from a permit takes the
 * company, trade license, supervisor, workers, vehicles and signature from that permit.
 */
export async function loadFormRecord(supabase: SupabaseClient, idOrRef: { id?: string; refNo?: string }): Promise<FormRecord | null> {
  let query = supabase.from("submissions").select(RELATIONS);
  query = idOrRef.id ? query.eq("id", idOrRef.id) : query.eq("ref_no", idOrRef.refNo ?? "");
  const { data: sub } = await query.maybeSingle();
  if (!sub) return null;

  let linked: Row | null = null;
  if (sub.type === "gate_pass" && sub.linked_ref_no) {
    const { data } = await supabase.from("submissions").select(RELATIONS).eq("ref_no", sub.linked_ref_no).maybeSingle();
    linked = data ?? null;
  }

  let adminName = "EHS Officer";
  if (APPROVED.has(sub.status) && sub.approved_at) {
    const { data: settings } = await supabase.from("settings").select("admin_name").limit(1).maybeSingle();
    adminName = String(settings?.admin_name || adminName);
  }
  return recordFromRows(sub, linked, adminName);
}

/** Build a form record from database rows (with their workers, documents, vehicles, tools and gate logs). */
export function recordFromRows(sub: Row, linked: Row | null, adminName = "EHS Officer"): FormRecord {
  const own = (key: string) => (Array.isArray(sub[key]) ? sub[key] : []);
  const from = (key: string) => (linked && Array.isArray(linked[key]) ? linked[key] : []);
  const workers: FormWorker[] = own("workers").length ? own("workers") : from("workers");
  const vehicles: FormVehicle[] = own("vehicles").length ? own("vehicles") : from("vehicles");
  const tools: FormTool[] = own("tools").length ? own("tools") : from("tools");
  const documents: FormDocument[] = [...own("documents"), ...from("documents")];

  let approval: FormApproval | null = null;
  if (APPROVED.has(sub.status) && sub.approved_at) {
    approval = {
      decision: sub.status === "approved_with_conditions" ? "approved_with_conditions" : "approved",
      adminName: String((sub.data as Record<string, unknown> | null)?.decidedBy || adminName),
      signedAt: String(sub.approved_at),
      conditions: sub.status === "approved_with_conditions" ? sub.decision_note || undefined : undefined,
    };
  }

  return {
    id: sub.id,
    type: sub.type,
    refNo: sub.ref_no,
    status: sub.status,
    companyName: String(sub.company_name || linked?.company_name || ""),
    values: buildValues(sub, linked, workers, approval),
    workers,
    vehicles,
    tools,
    gateLogs: own("gate_logs"),
    documents,
    signaturePath: sub.signature_url || linked?.signature_url || null,
    approval,
    verifyToken: sub.verify_token ?? null,
  };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Readable text for any stored value: dates as "14 Dec 2026", date-times as "14 Dec 2026 09:00". */
export function displayValue(value: unknown): string {
  if (value == null || value === "") return "";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) {
    return value.map((item) => (item == null || typeof item === "object" ? "" : displayValue(item))).filter(Boolean).join(", ");
  }
  if (typeof value === "object") return "";
  const text = String(value);
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?(Z|[+-]\d{2}(?::?\d{2})?)?)?$/);
  if (!iso) return text;
  const [, y, m, d, hh, mm, zone] = iso;
  if (hh && zone) {
    // A real timestamp (for example when it was submitted): show it in UAE time.
    const date = new Date(text);
    if (!Number.isNaN(date.getTime())) {
      const uae = new Date(date.getTime() + 4 * 60 * 60 * 1000);
      return `${uae.getUTCDate()} ${MONTHS[uae.getUTCMonth()]} ${uae.getUTCFullYear()} ${String(uae.getUTCHours()).padStart(2, "0")}:${String(uae.getUTCMinutes()).padStart(2, "0")}`;
    }
  }
  const day = `${Number(d)} ${MONTHS[Number(m) - 1] ?? m} ${y}`;
  return hh ? `${day} ${hh}:${mm}` : day;
}

/** The "Other" text typed next to a tick list, if any. */
export function otherText(values: Record<string, unknown>, key: string) {
  for (const candidate of OTHER_TEXT_KEYS[key] ?? []) {
    const text = values[candidate];
    if (typeof text === "string" && text.trim()) return text.trim();
  }
  return "";
}

/** The EHSQ officer's own classification, kept apart from what the contractor ticked. */
export function ehsqClassification(values: Record<string, unknown>) {
  const list = (key: string) => (Array.isArray(values[key]) ? (values[key] as unknown[]).map(String) : []);
  const result = {
    workType: list("ehsqWorkType"),
    lightWorks: list("ehsqLightWorks"),
    criticalWorks: list("ehsqCriticalWorks"),
    safetyControls: list("ehsqSafetyControls"),
    criticalOther: String(values.ehsqCriticalOther || ""),
    safetyOther: String(values.ehsqSafetyOther || ""),
    by: String(values.ehsqClassifiedBy || ""),
    at: String(values.ehsqClassifiedAt || ""),
  };
  const any = result.workType.length || result.lightWorks.length || result.criticalWorks.length || result.safetyControls.length;
  return any ? result : null;
}
