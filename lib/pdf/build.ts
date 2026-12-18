import type { SupabaseClient } from "@supabase/supabase-js";
import QRCode from "qrcode";
import { formDisplayName } from "@/lib/email/send";
import { loadFormRecord, type FormRecord } from "@/lib/forms/record";
import { SMA_EMBLEM_DATA_URL } from "@/lib/pdf/emblem";
import { renderSubmissionPdf } from "@/lib/pdf/render";
import type { PdfSubmission } from "@/lib/pdf/documents";

async function storageDataUrl(supabase: SupabaseClient, path: string | null) {
  if (!path) return undefined;
  try {
    const { data } = await supabase.storage.from("submissions").download(path);
    if (!data) return undefined;
    const buffer = Buffer.from(await data.arrayBuffer());
    const type = path.toLowerCase().endsWith(".jpg") || path.toLowerCase().endsWith(".jpeg") ? "image/jpeg" : "image/png";
    return `data:${type};base64,${buffer.toString("base64")}`;
  } catch {
    return undefined;
  }
}

/** Everything the PDF needs for one submission, filled from the database (and its linked permit). */
export async function pdfPayloadFor(supabase: SupabaseClient, record: FormRecord): Promise<PdfSubmission> {
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  let qrDataUrl: string | undefined;
  if (record.approval && record.verifyToken) {
    try {
      qrDataUrl = await QRCode.toDataURL(`${site}/verify/${record.verifyToken}`, { margin: 1, width: 200 });
    } catch {
      qrDataUrl = undefined;
    }
  }
  return {
    refNo: record.refNo,
    type: record.type,
    formTitle: formDisplayName(record.type),
    companyName: record.companyName,
    status: record.status,
    data: record.values,
    workers: record.workers,
    vehicles: record.vehicles,
    tools: record.tools,
    gateLogs: record.gateLogs,
    documentNames: record.documents.map((doc) => doc.file_name || "").filter(Boolean),
    approved: record.approval ? { ...record.approval, qrDataUrl } : undefined,
    logoDataUrl: SMA_EMBLEM_DATA_URL,
    signatureDataUrl: await storageDataUrl(supabase, record.signaturePath),
  };
}

/** Build the complete PDF for a submission by id or reference number. */
export async function buildSubmissionPdf(supabase: SupabaseClient, key: { id?: string; refNo?: string }) {
  const record = await loadFormRecord(supabase, key);
  if (!record) return null;
  const payload = await pdfPayloadFor(supabase, record);
  try {
    return { record, pdf: await renderSubmissionPdf(payload) };
  } catch (error) {
    console.error("PDF render failed, retrying without images", error);
    const pdf = await renderSubmissionPdf({ ...payload, logoDataUrl: undefined, signatureDataUrl: undefined });
    return { record, pdf };
  }
}
