import { formFor } from "@/lib/forms";
import { selectedKeys, statementsFrom, type FormField } from "@/lib/forms/shared";
import { FORM_07_UNDERTAKINGS, CRITICAL_WORK_OPTIONS, LIGHT_WORK_OPTIONS } from "@/lib/forms/form-07";
import { SAFETY_CONTROLS } from "@/lib/safety-controls";
import { displayValue, ehsqClassification, otherText, type FormApproval } from "@/lib/forms/record";

type Worker = { id?: string; full_name: string; trade: string; emirates_id: string; eid_expiry: string; mobile?: string };
type Vehicle = { id?: string; vehicle_type: string | null; plate_no: string | null; driver_name: string | null };
type Tool = { id?: string; description: string | null; quantity: string | null; serial_id: string | null };
type GateLog = { id?: string; date?: string; time_in?: string | null; workers_in?: number | null; time_out?: string | null; workers_out?: number | null; guard_name?: string | null; created_at?: string };

const text = displayValue;

function Box({ on }: { on: boolean }) {
  return (
    <span className={`mr-1 inline-flex h-3.5 w-3.5 items-center justify-center border text-[10px] font-bold leading-none ${on ? "border-green-600 bg-green-600 text-white" : "border-slate-700 bg-white text-slate-900"}`}>
      {on ? "✓" : ""}
    </span>
  );
}

export function OfficialFormView({
  type,
  refNo,
  status,
  values,
  approval,
  workers,
  vehicles = [],
  tools = [],
  gateLogs = [],
  signatureUrl,
  documents = [],
}: {
  type: string;
  refNo: string;
  status: string;
  /** Values under the form's keys, from loadFormRecord. */
  values: Record<string, unknown>;
  approval?: FormApproval | null;
  workers: Worker[];
  vehicles?: Vehicle[];
  tools?: Tool[];
  gateLogs?: GateLog[];
  signatureUrl?: string | null;
  documents?: { file_name: string | null; href: string | null }[];
}) {
  const form = formFor(type, values);
  const ehsq = ehsqClassification(values);
  const approvedLike = Boolean(approval);
  const statements = statementsFrom(values.undertakings, FORM_07_UNDERTAKINGS);

  function fieldValue(field: FormField) {
    return values[field.key];
  }

  return (
    <article className="official-form max-w-full overflow-x-auto text-slate-900" style={{ colorScheme: "light", background: "#fff" }}>
      <div className="official-sheet min-w-0 border border-[#808080] bg-white sm:min-w-[760px]" style={{ background: "#fff" }}>
        <header className="official-head grid grid-cols-1 items-center gap-3 border-b border-[#808080] p-3 sm:grid-cols-[110px_1fr_210px]">
          <img src="/sma-emblem.png" alt="Sharjah Maritime Academy" className="h-20 w-auto object-contain" />
          <div>
            <p className="text-[11px] font-bold tracking-[0.14em] text-[#13294B]">SHARJAH MARITIME ACADEMY</p>
            <h2 className="text-lg font-bold text-[#13294B]">{form.title}</h2>
          </div>
          <div className="text-left text-[11px] italic text-slate-700 sm:text-right">
            <p>{form.reference}</p>
            <p>For Official Use Only</p>
            <p className="mt-1 not-italic font-bold text-slate-900">{form.numberLabel} {refNo}</p>
            <p className={`not-italic text-sm font-bold capitalize ${status === "rejected" || status === "cancelled" ? "text-red-700" : status === "approved" || status === "approved_with_conditions" || status === "active" ? "text-green-700" : "text-slate-900"}`}>{status.replace(/_/g, " ")}</p>
          </div>
        </header>
        <div className="h-1 bg-[#B8963E]" />
        <div className="bg-[#F5F5F5] px-3 py-2 text-[11px] leading-5 text-slate-700">
          {form.instructions.map((line) => <p key={line}>{line}</p>)}
        </div>

        {form.sections.filter((section) => section.id !== "approval" || !approvedLike).map((section) => (
          <section key={section.id}>
            <div className="grid grid-cols-[120px_1fr] bg-[#13294B] text-white">
              <p className="px-2 py-1 text-[11px] font-bold">{section.code}</p>
              <p className="px-2 py-1 text-[11px] font-bold">{section.title}</p>
            </div>
        <div className="official-fields" style={{ display: "grid", gridTemplateColumns: "repeat(24, minmax(0, 1fr))" }}>
              {section.fields.map((field) => {
                if (field.type === "table" && (field.key === "workers" || field.key === "supervisor")) {
                  return (
                    <div key={field.key} className="overflow-x-auto" style={{ gridColumn: "1 / -1" }}>
                      <table className="w-full border-collapse text-[11px]">
                        <thead>
                          <tr className="bg-[#F5F5F5] text-left text-slate-700">
                            {["S/N", "Full name", "Designation / Trade", "Emirates ID No.", "EID expiry", "Mobile", "EID copy"].map((heading) => (
                              <th key={heading} className="border border-[#808080] px-1 py-1 font-bold">{heading}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {workers.map((worker, index) => {
                            const file = documents.find((doc) => (doc.file_name || "").toLowerCase().includes(worker.full_name.toLowerCase().slice(0, 8)));
                            return (
                              <tr key={worker.id || worker.emirates_id}>
                                <td className="border border-[#808080] px-1 py-1">{index + 1}</td>
                                <td className="border border-[#808080] px-1 py-1">{worker.full_name}</td>
                                <td className="border border-[#808080] px-1 py-1">{worker.trade}</td>
                                <td className="border border-[#808080] px-1 py-1">{worker.emirates_id}</td>
                                <td className="border border-[#808080] px-1 py-1">{String(worker.eid_expiry).slice(0, 10)}</td>
                                <td className="border border-[#808080] px-1 py-1">{worker.mobile}</td>
                                <td className="border border-[#808080] px-1 py-1">{file?.href ? <a className="underline" href={file.href}>View</a> : "—"}</td>
                              </tr>
                            );
                          })}
                          {!workers.length && <tr><td className="border border-[#808080] px-1 py-1 text-slate-700" colSpan={7}>None listed</td></tr>}
                        </tbody>
                      </table>
                    </div>
                  );
                }
                if (field.type === "table" && field.key === "vehicles") {
                  return <SimpleTable key={field.key} headers={["Vehicle", "Plate", "Driver"]} rows={vehicles.map((item) => [item.vehicle_type || "", item.plate_no || "", item.driver_name || ""])} />;
                }
                if (field.type === "table" && field.key === "tools") {
                  return <SimpleTable key={field.key} headers={["Item", "Qty", "Serial"]} rows={tools.map((item) => [item.description || "", item.quantity || "", item.serial_id || ""])} />;
                }
                if (field.type === "table" && field.key === "gateLog") {
                  return <SimpleTable key={field.key} headers={["Date", "Time in", "Workers in", "Time out", "Workers out", "Guard"]} rows={gateLogs.map((g) => [String(g.date || ""), String(g.time_in || "").slice(0, 5), String(g.workers_in ?? ""), String(g.time_out || "").slice(0, 5), String(g.workers_out ?? ""), String(g.guard_name || "")])} />;
                }
                if (field.type === "checkboxGroup" || field.type === "radio") {
                  const picked = selectedKeys(fieldValue(field), field.options || []);
                  return (
                    <div key={field.key} className="border border-[#808080] p-2" style={{ gridColumn: "1 / -1" }}>
                      <p className="mb-1 text-[11px] font-bold text-slate-700">{field.label}</p>
                      <div className="flex flex-wrap gap-x-3 gap-y-1">
                        {(field.options || []).map((option) => (
                          <span key={option.key} className="inline-flex items-center text-[11px] text-slate-900">
                            <Box on={picked.includes(option.key)} /> {option.label}
                          </span>
                        ))}
                      </div>
                      {otherText(values, field.key) && <p className="mt-1 text-[11px] text-slate-900">Others: {otherText(values, field.key)}</p>}
                    </div>
                  );
                }
                if (field.type === "statement") {
                  const match = statements.find((item) => item.text === field.label);
                  const accepted = match ? match.accepted : Boolean(values[field.key] || values.declarantName);
                  return (
                    <p key={field.key} className="border border-[#808080] px-2 py-1 text-[11px] leading-5 text-slate-900" style={{ gridColumn: "1 / -1" }}>
                      <Box on={accepted} /> {field.label}
                    </p>
                  );
                }
                if (field.type === "signature") {
                  const raw = values[field.key];
                  const drawn = field.key === "signature" ? signatureUrl : typeof raw === "string" && raw.startsWith("data:image") ? raw : "";
                  const caption = field.key === "signature" ? text(values.declarantName) : text(values[field.key.replace("Signature", "Name")]);
                  return (
                    <div key={field.key} className="border border-[#808080] p-2" style={{ gridColumn: "span 8 / span 8" }}>
                      <p className="text-[11px] font-bold text-slate-700">{field.label}</p>
                      {drawn ? <img src={drawn} alt={field.label} className="mt-1 h-14 bg-[#13294B] object-contain" /> : <p className="text-[11px] text-slate-700">—</p>}
                      <p className="text-[11px] text-slate-900">{caption}</p>
                      {field.key === "signature" && <p className="text-[11px] text-slate-700">{text(values.submittedAt || values.signedDate)}</p>}
                    </div>
                  );
                }
                if (field.type === "fileList") {
                  return (
                    <div key={field.key} className="border border-[#808080] p-2 text-[11px] text-slate-900" style={{ gridColumn: "1 / -1" }}>
                      <p className="font-bold text-slate-700">{field.label}</p>
                      {documents.length ? documents.map((doc) => <p key={doc.file_name}>{doc.href ? <a className="underline" href={doc.href}>{doc.file_name}</a> : doc.file_name}</p>) : <p>—</p>}
                    </div>
                  );
                }
                const span = field.span ?? 12;
                const defaults: Record<string, string> = { fmDesignation: "FM", securityDesignation: "Security Supervisor", ehsqDesignation: "EHSQ Officer" };
                const shownValue = text(fieldValue(field)) || defaults[field.key] || "";
                return (
                  <div key={field.key} className="border border-[#808080] p-2" style={{ gridColumn: `span ${span} / span ${span}` }}>
                    <p className="text-[10px] font-bold uppercase text-slate-700">{field.label}</p>
                    <p className="whitespace-pre-wrap text-[12px] text-slate-900">{shownValue || "—"}</p>
                  </div>
                );
              })}
            </div>
          </section>
        ))}

        {ehsq && (
          <section>
            <div className="grid grid-cols-[120px_1fr] bg-[#13294B] text-white">
              <p className="px-2 py-1 text-[11px] font-bold">SMA USE</p>
              <p className="px-2 py-1 text-[11px] font-bold">EHSQ WORK CLASSIFICATION</p>
            </div>
            {[
              { label: "Type of work", options: ["Light Works", "Critical Works"], picked: ehsq.workType, other: "" },
              { label: "Normal activity", options: LIGHT_WORK_OPTIONS, picked: ehsq.lightWorks, other: "" },
              { label: "Critical works", options: CRITICAL_WORK_OPTIONS, picked: ehsq.criticalWorks, other: ehsq.criticalOther },
              { label: "Safety controls confirmed", options: SAFETY_CONTROLS, picked: ehsq.safetyControls, other: ehsq.safetyOther },
            ]
              .filter((group) => group.picked.length || group.label === "Type of work")
              .map((group) => (
                <div key={group.label} className="border border-[#808080] p-2">
                  <p className="mb-1 text-[11px] font-bold text-slate-700">{group.label}</p>
                  <div className="flex flex-wrap gap-x-3 gap-y-1">
                    {group.options.map((option) => (
                      <span key={option} className="inline-flex items-center text-[11px] text-slate-900">
                        <Box on={group.picked.map((item) => item.toLowerCase()).includes(option.toLowerCase())} /> {option}
                      </span>
                    ))}
                  </div>
                  {group.other && <p className="mt-1 text-[11px]">Others: {group.other}</p>}
                </div>
              ))}
            {ehsq.by && <p className="border border-[#808080] px-2 py-1 text-[11px]">Classified by {ehsq.by}{ehsq.at ? ` on ${text(ehsq.at)}` : ""}</p>}
          </section>
        )}

        {approval && (
          <section>
            <div className="grid grid-cols-[120px_1fr] bg-[#13294B] text-white">
              <p className="px-2 py-1 text-[11px] font-bold">SMA APPROVAL</p>
              <p className="px-2 py-1 text-[11px] font-bold">HEALTH &amp; SAFETY DECISION</p>
            </div>
            <div className="border border-[#808080] p-3 text-[12px] text-slate-900">
              <p className="inline-block border-2 border-[#00A651] px-3 py-1 text-sm font-bold text-[#00A651]">
                {approval.conditions ? "APPROVED WITH CONDITIONS" : "APPROVED"}
              </p>
              <p className="mt-2">Approved by: <strong>{approval.adminName}</strong></p>
              <p>Date: {text(approval.signedAt)}</p>
              {approval.conditions && <p>Conditions: {approval.conditions}</p>}
            </div>
          </section>
        )}

        {form.hse.length > 0 && (
          <section className="hse-instructions">
            <div className="grid grid-cols-[120px_1fr] bg-[#13294B] text-white">
              <p className="px-2 py-1 text-[11px] font-bold">SECTION VI</p>
              <p className="px-2 py-1 text-[11px] font-bold">HEALTH, SAFETY AND ENVIRONMENT REQUIREMENTS (including but not limited to the following)</p>
            </div>
            <div className="grid gap-2 md:grid-cols-2">
            {form.hse.map((block) => (
              <div key={block.id} className="border border-[#808080] p-2">
                <p className="bg-[#DCE6F3] px-2 py-1 text-[11px] font-bold text-[#13294B]">{block.id}) {block.title}</p>
                <ul className="mt-1 space-y-0.5 text-[11px] leading-4 text-slate-900">
                  {block.items.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </div>
            ))}
            </div>
            <div className="flex flex-wrap gap-2 border border-[#808080] p-2 text-[11px] font-bold">
              <span className="bg-green-600 px-2 py-1 text-white">GREEN TAG – Safe for use</span>
              <span className="bg-yellow-300 px-2 py-1 text-slate-900">YELLOW TAG – Use with caution</span>
              <span className="bg-red-600 px-2 py-1 text-white">RED TAG – Do not use</span>
            </div>
          </section>
        )}
      </div>
    </article>
  );
}

function SimpleTable({ headers, rows }: { headers: string[]; rows: string[][] }) {
  return (
    <div style={{ gridColumn: "1 / -1" }}>
      <table className="w-full border-collapse text-[11px]">
        <thead>
          <tr>{headers.map((header) => <th key={header} className="border border-[#808080] bg-[#F5F5F5] px-1 py-1 text-left font-bold text-slate-700">{header}</th>)}</tr>
        </thead>
        <tbody>
          {rows.length === 0 && <tr><td className="border border-[#808080] px-1 py-1 text-slate-700" colSpan={headers.length}>None listed</td></tr>}
          {rows.map((row, index) => (
            <tr key={index}>{row.map((cell, cellIndex) => <td key={cellIndex} className="border border-[#808080] px-1 py-1 text-slate-900">{cell || "—"}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
