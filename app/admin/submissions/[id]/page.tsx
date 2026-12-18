import Link from "next/link";
import { createAuthServerClient, createServiceClient } from "@/lib/supabase/server";
import { can, staffFor } from "@/lib/team";
import { StatusBadge } from "@/components/status-badge";
import { SubmissionActions } from "@/components/admin/submission-actions";
import { EditSubmissionForm, IssueGatePassForm } from "@/components/admin/submission-tools";
import { getSignedUrl } from "@/lib/storage";
import { EhsqClassification } from "@/components/admin/ehsq-classification";
import { GatePassEditor } from "@/components/admin/gate-pass-editor";
import { OfficialFormView } from "@/components/admin/official-form-view";
import { loadFormRecord } from "@/lib/forms/record";
import { AdminSignOff } from "@/components/admin/admin-sign-off";
import { MoveToTrashButton, TrashRowActions } from "@/components/admin/trash-buttons";
import { TRASH_DAYS } from "@/lib/trash";

function labelize(key: string) {
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/_/g, " ")
    .replace(/^./, (s) => s.toUpperCase());
}

const hiddenKeys = new Set([
  "honeypot",
  "signatureDataUrl",
  "uploads",
  "workers",
  "vehicles",
  "tools",
]);

export default async function SubmissionDetailPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { tab?: string };
}) {
  const supabase = createServiceClient();
  const auth = await createAuthServerClient();
  const { data: { user: me } } = await auth.auth.getUser();
  const staff = await staffFor(me);
  const mayApprove = can(staff, "approve");
  const mayEdit = can(staff, "edit");
  const mayDelete = can(staff, "delete");
  const { data: sub } = await supabase
    .from("submissions")
    .select("*, workers(*), documents(*), vehicles(*), tools(*), revalidations(*), gate_logs(*)")
    .eq("id", params.id)
    .single();

  const { data: audit } = await supabase
    .from("audit_log")
    .select("*")
    .eq("submission_id", params.id)
    .order("created_at", { ascending: false });

  if (!sub) return <p>Not found</p>;

  const data = (sub.data ?? {}) as Record<string, unknown>;
  const entries = Object.entries(data).filter(([key]) => !hiddenKeys.has(key));
  const editable = entries
    .filter(([, value]) => typeof value === "string" || typeof value === "number")
    .map(([key, value]) => ({ key, label: labelize(key), value: String(value ?? "") }));

  let pdfLink: string | null = null;
  if (sub.pdf_url) {
    try {
      pdfLink = await getSignedUrl(sub.pdf_url);
    } catch {
      pdfLink = null;
    }
  }

  const documents = await Promise.all(
    (sub.documents ?? []).map(async (doc: { id: string; file_url: string; file_name: string | null; doc_type: string }) => {
      let href: string | null = null;
      try {
        href = await getSignedUrl(doc.file_url);
      } catch {
        href = null;
      }
      return { ...doc, href };
    }),
  );

  let signatureUrl: string | null = null;
  if (sub.signature_url) {
    try {
      signatureUrl = await getSignedUrl(sub.signature_url);
    } catch {
      signatureUrl = null;
    }
  }

  const { data: linkedGate } = sub.type === "gate_pass"
    ? { data: null }
    : await supabase
        .from("submissions")
        .select("*, workers(*), vehicles(*), tools(*), gate_logs(*)")
        .eq("linked_ref_no", sub.ref_no)
        .eq("type", "gate_pass")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

  const tab = searchParams.tab || "permit";
  const gate = linkedGate;

  // Load each form with its values filled in (a gate pass also takes details from its permit).
  const signed = async (path: string | null) => {
    if (!path) return null;
    try {
      return await getSignedUrl(path);
    } catch {
      return null;
    }
  };
  const viewFor = async (key: string) => {
    const record = await loadFormRecord(supabase, { id: key });
    if (!record) return null;
    const docs = await Promise.all(record.documents.map(async (doc) => ({ file_name: doc.file_name, href: await signed(doc.file_url) })));
    return { record, docs, signatureUrl: await signed(record.signaturePath) };
  };
  const permitView = tab === "permit" ? await viewFor(sub.id) : null;
  const gateView = tab === "gate" && gate ? await viewFor(gate.id) : null;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {sub.deleted_at && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <span>
            This submission is in <Link href="/admin/deleted" className="font-semibold underline">Deleted</Link>. It will be
            removed permanently {TRASH_DAYS} days after it was deleted.
          </span>
          {mayDelete && <TrashRowActions id={sub.id} />}
        </div>
      )}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-sma-gold">
            {sub.ref_no}
          </p>
          <h1 className="text-2xl font-bold text-foreground">{sub.ref_no}</h1>
          <p className="text-muted-foreground">{sub.company_name}</p>
          <div className="mt-2">
            <StatusBadge status={sub.status} urgent={sub.type === "ptw_emergency"} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <a href={`/api/pdf/${sub.ref_no}`} className="text-sm underline">Download PDF</a>
          <Link href="/admin/submissions" className="text-sm underline">Back to list</Link>
          {!sub.deleted_at && mayDelete && <MoveToTrashButton id={sub.id} redirectTo="/admin/submissions" />}
        </div>
      </div>
      <nav className="flex flex-wrap gap-2 text-sm">
        {[
          ["permit", "Permit"],
          ["gate", "Gate Pass"],
          ["documents", "Documents"],
          ["history", "History"],
        ].map(([key, label]) => (
          <Link key={key} href={`/admin/submissions/${sub.id}?tab=${key}`} className="rounded-full border border-border px-3 py-1">
            {label}
          </Link>
        ))}
      </nav>

      {tab === "permit" && permitView && (
        <OfficialFormView
          type={permitView.record.type}
          refNo={permitView.record.refNo}
          status={permitView.record.status}
          values={permitView.record.values}
          approval={permitView.record.approval}
          workers={permitView.record.workers}
          vehicles={permitView.record.vehicles}
          tools={permitView.record.tools}
          gateLogs={permitView.record.gateLogs}
          signatureUrl={permitView.signatureUrl}
          documents={permitView.docs}
        />
      )}

      {tab === "gate" && gate && (
        <div className="space-y-4">
          {gateView && (
            <OfficialFormView
              type={gateView.record.type}
              refNo={gateView.record.refNo}
              status={gateView.record.status}
              values={gateView.record.values}
              approval={gateView.record.approval}
              workers={gateView.record.workers}
              vehicles={gateView.record.vehicles}
              tools={gateView.record.tools}
              gateLogs={gateView.record.gateLogs}
              signatureUrl={gateView.signatureUrl}
              documents={gateView.docs}
            />
          )}
          {mayEdit && ["draft", "pending"].includes(gate.status) && (
            <GatePassEditor
              id={gate.id}
              purpose={String(gateView?.record.values.purpose || "")}
              building={gate.building ?? ""}
              maxWorkers={gate.max_workers ?? (gate.workers ?? []).length}
              workers={gate.workers ?? []}
            />
          )}
        </div>
      )}
      {tab === "gate" && !gate && <p className="text-sm text-muted-foreground">No gate pass has been created for this record yet.</p>}

      {tab === "documents" && (
      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="font-semibold text-foreground">Documents</h2>
        {pdfLink && (
          <a href={pdfLink} target="_blank" rel="noreferrer" className="mt-3 block text-sm font-medium underline">
            View submitted PDF
          </a>
        )}
        {documents.length === 0 && !pdfLink && (
          <p className="mt-3 text-sm text-muted-foreground">No files were attached.</p>
        )}
        <ul className="mt-3 space-y-4 text-sm">
          {documents.map((doc) => (
            <li key={doc.id}>
              {doc.href ? (
                <a href={doc.href} target="_blank" rel="noreferrer" className="font-medium underline">
                  {doc.file_name || doc.doc_type}
                </a>
              ) : (
                <span>{doc.file_name || doc.doc_type} (file unavailable)</span>
              )}
              {doc.href && /\.(png|jpe?g|gif|webp|bmp)$/i.test(doc.file_name || "") && (
                // Signed storage URLs are temporary, so a plain image is used.
                <img src={doc.href} alt={doc.file_name || "Attachment"} className="mt-2 max-h-64 rounded-lg border border-border" />
              )}
            </li>
          ))}
        </ul>
      </section>
      )}

      {mayEdit && sub.type !== "gate_pass" && (
        <EhsqClassification
          id={sub.id}
          workType={data.ehsqWorkType ?? data.workType}
          lightWorks={data.ehsqLightWorks ?? data.lightWorks}
          criticalWorks={data.ehsqCriticalWorks ?? data.criticalWorks}
          safetyControls={data.ehsqSafetyControls ?? data.safetyControls}
          safetyOther={data.ehsqSafetyOther ?? data.safetyOther}
          criticalOther={data.ehsqCriticalOther ?? data.criticalOther}
          showSafety
        />
      )}
      {mayEdit && sub.type !== "gate_pass" && <AdminSignOff id={sub.id} data={data} />}

      {mayApprove && <SubmissionActions id={sub.id} type={sub.type} />}

      {mayEdit && (
        <EditSubmissionForm
          id={sub.id}
          companyName={sub.company_name ?? ""}
          contactEmail={sub.contact_email ?? ""}
          building={sub.building ?? ""}
          fields={editable}
        />
      )}

      {mayEdit && sub.type !== "gate_pass" && (
        <IssueGatePassForm
          permitId={sub.id}
          companyName={sub.company_name ?? ""}
          contactEmail={sub.contact_email ?? ""}
          building={sub.building ?? ""}
        />
      )}

      {tab === "history" && (
      <div>
        <h3 className="font-medium">Audit log</h3>
        <ul className="text-xs text-muted-foreground">
          {(audit ?? []).map((entry: { id: string; action: string; note: string; created_at: string }) => (
            <li key={entry.id}>
              {entry.created_at} — {entry.action}: {entry.note}
            </li>
          ))}
        </ul>
      </div>
      )}
    </div>
  );
}
