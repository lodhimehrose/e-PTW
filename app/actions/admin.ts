"use server";

import { requireAdmin } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { buildSubmissionPdf } from "@/lib/pdf/build";
import { uploadBuffer } from "@/lib/storage";
import { formDisplayName, sendEmail } from "@/lib/email/send";
import { APPROVAL_CONTACTS } from "@/lib/constants";

export type Decision = "approved" | "approved_with_conditions" | "rejected";

export async function decideSubmission(
  id: string,
  decision: Decision,
  note: string,
) {
  const { user, staff } = await requireAdmin("approve");
  const supabase = createServiceClient();

  const { data: sub } = await supabase
    .from("submissions")
    .select("*, workers(*)")
    .eq("id", id)
    .single();

  if (!sub) return { ok: false as const, error: "Not found" };
  if (decision === "rejected" && !note.trim()) {
    return { ok: false as const, error: "Rejection reason required" };
  }

  const { data: settings } = await supabase.from("settings").select("*").limit(1).single();
  const adminName = staff.isOwner ? settings?.admin_name || user.email || "EHS Officer" : staff.name;

  const status =
    decision === "rejected"
      ? "rejected"
      : decision === "approved_with_conditions"
        ? "approved_with_conditions"
        : "approved";

  const now = new Date().toISOString();
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const verifyUrl = `${site}/verify/${sub.verify_token}`;

  const saved = await supabase
    .from("submissions")
    .update({
      status,
      decision_note: note || null,
      approved_at: decision === "rejected" ? null : now,
      data: { ...((sub.data as Record<string, unknown>) ?? {}), decidedBy: adminName, decidedByEmail: user.email ?? "" },
    })
    .eq("id", id);
  if (saved.error) return { ok: false as const, error: "Could not save the decision." };

  await supabase.from("audit_log").insert({
    submission_id: id,
    action: status,
    note,
    actor: user.email,
  });

  if (sub.type !== "gate_pass") {
    await supabase
      .from("submissions")
      .update({
        status,
        decision_note: note || (decision === "rejected" ? null : "Issued with the approved permit"),
        approved_at: decision === "rejected" ? null : now,
      })
      .eq("linked_ref_no", sub.ref_no)
      .eq("type", "gate_pass");
  }

  if (decision !== "rejected") {
    // Build the complete approved permit (all details, ticks, signatures, approval and QR code).
    const attachments: { filename: string; content: Buffer }[] = [];
    try {
      const built = await buildSubmissionPdf(supabase, { id });
      if (built) {
        const approvedPdfPath = `${id}/approved.pdf`;
        await uploadBuffer(approvedPdfPath, built.pdf, "application/pdf");
        await supabase.from("submissions").update({ approved_pdf_url: approvedPdfPath }).eq("id", id);
        attachments.push({ filename: `${sub.ref_no} ${formDisplayName(sub.type)} (approved).pdf`, content: built.pdf });
      }
      if (sub.type !== "gate_pass") {
        const { data: gate } = await supabase
          .from("submissions")
          .select("id, ref_no, type")
          .eq("linked_ref_no", sub.ref_no)
          .eq("type", "gate_pass")
          .is("deleted_at", null)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (gate) {
          const gatePdf = await buildSubmissionPdf(supabase, { id: gate.id });
          if (gatePdf) attachments.push({ filename: `${gate.ref_no} Gate Pass (approved).pdf`, content: gatePdf.pdf });
        }
      }
    } catch (error) {
      console.error("Approved PDF was not created", error);
    }

    // To the person who submitted it, copied to Engr. Khalifa and SMA security.
    const submitter = String(sub.contact_email || "").trim();
    const copies = APPROVAL_CONTACTS.filter((address) => address.toLowerCase() !== submitter.toLowerCase());
    const approvedMail = await sendEmail({
      to: submitter ? [submitter] : [...copies],
      cc: submitter ? [...copies] : undefined,
      subject: `Approved – ${formDisplayName(sub.type)} ${sub.ref_no} – ${sub.company_name}`,
      html: `<p>Dear ${sub.company_name},</p>
        <p>Your ${formDisplayName(sub.type)} <strong>${sub.ref_no}</strong> has been <strong>${status === "approved_with_conditions" ? "approved with conditions" : "approved"}</strong> by ${adminName}.</p>
        ${note ? `<p><strong>Conditions:</strong> ${note}</p>` : ""}
        <p>The signed permit is attached${attachments.length > 1 ? ", together with the gate pass" : ""}. Keep a copy on site and show the QR code at the gate.</p>
        <p><a href="${verifyUrl}">Check this permit online</a></p>`,
      attachments: attachments.length ? attachments : undefined,
    });
    if (!approvedMail.ok) console.error("Approval email was not sent", approvedMail);
  } else if (sub.contact_email) {
    // Rejections go only to the person who submitted the request.
    const rejectedMail = await sendEmail({
      to: sub.contact_email,
      subject: `Not approved – ${formDisplayName(sub.type)} ${sub.ref_no}`,
      html: `<p>Dear ${sub.company_name},</p>
        <p>Your ${formDisplayName(sub.type)} <strong>${sub.ref_no}</strong> was not approved.</p>
        <p><strong>Reason:</strong> ${note}</p>
        <p>Please correct the points above and <a href="${site}">submit a new request</a>.</p>`,
    });
    if (!rejectedMail.ok) console.error("Rejection email was not sent", rejectedMail);
  }

  revalidatePath("/admin");
  revalidatePath("/admin/submissions");
  revalidatePath(`/admin/submissions/${id}`);
  return { ok: true as const, status };
}

export async function updateSubmissionStatus(
  id: string,
  status: string,
  note?: string,
) {
  const { user } = await requireAdmin("approve");
  const supabase = createServiceClient();
  await supabase
    .from("submissions")
    .update({
      status,
      closed_at: ["closed", "cancelled"].includes(status)
        ? new Date().toISOString()
        : null,
    })
    .eq("id", id);
  await supabase.from("audit_log").insert({
    submission_id: id,
    action: status,
    note,
    actor: user.email,
  });
  revalidatePath("/admin");
  revalidatePath("/admin/submissions");
  revalidatePath(`/admin/submissions/${id}`);
  return { ok: true as const };
}

export async function addRevalidation(
  submissionId: string,
  date: string,
  workersOnSite: number,
  remarks: string,
) {
  const { user } = await requireAdmin("gate");
  const supabase = createServiceClient();
  await supabase.from("revalidations").insert({
    submission_id: submissionId,
    date,
    workers_on_site: workersOnSite,
    remarks,
    signed_at: new Date().toISOString(),
  });
  await supabase.from("audit_log").insert({
    submission_id: submissionId,
    action: "revalidated",
    note: `${workersOnSite} workers — ${remarks}`,
    actor: user.email,
  });
  revalidatePath(`/admin/submissions/${submissionId}`);
  return { ok: true as const };
}

export async function addGateLog(
  submissionId: string,
  entry: {
    date: string;
    timeIn: string;
    workersIn: number;
    timeOut?: string;
    workersOut?: number;
    guardName: string;
  },
) {
  await requireAdmin("gate");
  const supabase = createServiceClient();
  await supabase.from("gate_logs").insert({
    submission_id: submissionId,
    date: entry.date,
    time_in: entry.timeIn,
    workers_in: entry.workersIn,
    time_out: entry.timeOut || null,
    workers_out: entry.workersOut ?? null,
    guard_name: entry.guardName,
  });
  revalidatePath(`/admin/submissions/${submissionId}`);
  return { ok: true as const };
}

export async function saveSettings(form: {
  gatePassRecipients: string;
  ptwStandardRecipients: string;
  ptwEmergencyRecipients: string;
  adminName: string;
  maxPermitDays: number;
  emergencyMaxHours: number;
  buildings: string;
}) {
  await requireAdmin("settings");
  const supabase = createServiceClient();
  const { data: row } = await supabase.from("settings").select("id").limit(1).single();
  const buildings = form.buildings
    .split("\n")
    .map((b) => b.trim())
    .filter(Boolean);
  await supabase
    .from("settings")
    .update({
      gate_pass_recipients: form.gatePassRecipients,
      ptw_standard_recipients: form.ptwStandardRecipients,
      ptw_emergency_recipients: form.ptwEmergencyRecipients,
      admin_name: form.adminName,
      max_permit_days: form.maxPermitDays,
      emergency_max_hours: form.emergencyMaxHours,
      buildings,
      updated_at: new Date().toISOString(),
    })
    .eq("id", row?.id);
  revalidatePath("/admin/settings");
  return { ok: true as const };
}

export async function updateSubmissionFields(
  id: string,
  fields: {
    companyName: string;
    contactEmail: string;
    building: string;
    data: Record<string, string>;
  },
) {
  const { user } = await requireAdmin("edit");
  const supabase = createServiceClient();
  const { data: sub } = await supabase
    .from("submissions")
    .select("data")
    .eq("id", id)
    .single();
  if (!sub) return { ok: false as const, error: "Not found" };
  const data = {
    ...((sub.data as Record<string, unknown>) ?? {}),
    ...fields.data,
  };
  await supabase
    .from("submissions")
    .update({
      company_name: fields.companyName,
      contact_email: fields.contactEmail,
      building: fields.building || null,
      data,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  await supabase.from("audit_log").insert({
    submission_id: id,
    action: "edited",
    note: "Admin corrected form details",
    actor: user.email,
  });
  revalidatePath(`/admin/submissions/${id}`);
  return { ok: true as const };
}

export async function issueGatePass(
  permitId: string,
  input: {
    companyName: string;
    contactEmail: string;
    building: string;
    purpose: string;
    entryFrom: string;
    entryTo: string;
  },
) {
  const { user } = await requireAdmin("edit");
  const supabase = createServiceClient();
  const { data: permit } = await supabase
    .from("submissions")
    .select("id, ref_no, type, owner_id, company_name, contact_email, building")
    .eq("id", permitId)
    .single();
  if (!permit) return { ok: false as const, error: "Permit not found" };
  if (permit.type === "gate_pass") {
    return { ok: false as const, error: "This record is already a gate pass." };
  }

  const { data: refNo, error: refErr } = await supabase.rpc("next_ref_no", {
    p_type: "gate_pass",
  });
  if (refErr || !refNo) return { ok: false as const, error: "Could not create a reference number." };

  const { data: row, error } = await supabase
    .from("submissions")
    .insert({
      type: "gate_pass",
      ref_no: refNo,
      status: "approved",
      company_name: input.companyName || permit.company_name,
      contact_email: input.contactEmail || permit.contact_email,
      building: input.building || permit.building,
      owner_id: permit.owner_id,
      linked_ref_no: permit.ref_no,
      approved_at: new Date().toISOString(),
      data: {
        purpose: input.purpose,
        entryFrom: input.entryFrom,
        entryTo: input.entryTo,
        issuedByAdmin: true,
        linkedPermitRef: permit.ref_no,
      },
    })
    .select("id, ref_no")
    .single();

  if (error || !row) return { ok: false as const, error: error?.message ?? "Could not issue gate pass." };

  await supabase.from("audit_log").insert({
    submission_id: row.id,
    action: "gate_pass_issued",
    note: `Issued from ${permit.ref_no}`,
    actor: user.email,
  });
  revalidatePath("/admin/submissions");
  return { ok: true as const, id: row.id as string, refNo: row.ref_no as string };
}

export async function saveAdminSignatures(
  id: string,
  input: { fmName: string; fmSignature?: string; securityName: string; securitySignature?: string; ehsqName: string; ehsqSignature?: string },
) {
  const { user } = await requireAdmin("edit");
  const supabase = createServiceClient();
  const { data: current } = await supabase.from("submissions").select("data").eq("id", id).single();
  if (!current) return { ok: false as const, error: "Not found" };
  await supabase.from("submissions").update({
    data: {
      ...((current.data as Record<string, unknown>) ?? {}),
      fmName: input.fmName.trim(),
      fmDesignation: "FM",
      fmSignature: input.fmSignature || "",
      securityName: input.securityName.trim(),
      securityDesignation: "Security Supervisor",
      securitySignature: input.securitySignature || "",
      ehsqName: input.ehsqName.trim(),
      ehsqDesignation: "EHSQ Officer",
      ehsqSignature: input.ehsqSignature || "",
    },
  }).eq("id", id);
  await supabase.from("audit_log").insert({
    submission_id: id,
    action: "admin_signatures",
    note: "FM, Security Supervisor and EHSQ Officer signatures saved",
    actor: user.email,
  });
  revalidatePath(`/admin/submissions/${id}`);
  return { ok: true as const };
}

export async function saveWorkClassification(
  id: string,
  input: { workType: string[]; lightWorks: string[]; criticalWorks: string[]; safetyControls?: string[]; safetyOther?: string; criticalOther?: string },
) {
  const { user } = await requireAdmin("edit");
  const supabase = createServiceClient();
  const { data: current } = await supabase.from("submissions").select("data").eq("id", id).single();
  if (!current) return { ok: false as const, error: "Not found" };
  await supabase
    .from("submissions")
    .update({
      data: {
        ...((current.data as Record<string, unknown>) ?? {}),
        // Kept apart from the contractor's own ticks, so both show on the permit.
        ehsqWorkType: input.workType,
        ehsqLightWorks: input.lightWorks,
        ehsqCriticalWorks: input.criticalWorks,
        ehsqSafetyControls: input.safetyControls ?? [],
        ehsqSafetyOther: input.safetyOther || "",
        ehsqCriticalOther: input.criticalOther || "",
        ehsqClassifiedBy: user.email || "",
        ehsqClassifiedAt: new Date().toISOString(),
      },
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  await supabase.from("audit_log").insert({
    submission_id: id,
    action: "ehsq_classification",
    note: input.workType.join(", ") || "Classification cleared",
    actor: user.email,
  });
  revalidatePath(`/admin/submissions/${id}`);
  return { ok: true as const };
}

export async function saveGatePass(
  id: string,
  input: { purpose: string; building: string; workers: { id: string; fullName: string; trade: string; mobile: string }[] },
) {
  const { user } = await requireAdmin("edit");
  const supabase = createServiceClient();
  const { data: current } = await supabase.from("submissions").select("data, status").eq("id", id).single();
  if (!current) return { ok: false as const, error: "Not found" };
  if (!["draft", "pending"].includes(current.status)) {
    return { ok: false as const, error: "This gate pass is locked after approval. Use Amend to open a new revision." };
  }
  await supabase
    .from("submissions")
    .update({
      building: input.building,
      data: { ...((current.data as Record<string, unknown>) ?? {}), purpose: input.purpose },
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  for (const worker of input.workers) {
    await supabase.from("workers").update({ full_name: worker.fullName, trade: worker.trade, mobile: worker.mobile }).eq("id", worker.id);
  }
  await supabase.from("audit_log").insert({
    submission_id: id,
    action: "gate_pass_edited",
    note: "Company purpose, location, or workers updated before approval",
    actor: user.email,
  });
  revalidatePath("/admin/submissions");
  return { ok: true as const };
}
