import React from "react";
import { Document, Page, Text, View, StyleSheet, Image, Svg, Path } from "@react-pdf/renderer";
import { formFor } from "@/lib/forms";
import { selectedKeys, statementsFrom, type FormField } from "@/lib/forms/shared";
import { FORM_07_UNDERTAKINGS, CRITICAL_WORK_OPTIONS, LIGHT_WORK_OPTIONS } from "@/lib/forms/form-07";
import { SAFETY_CONTROLS } from "@/lib/safety-controls";
import { displayValue, ehsqClassification, otherText, type FormApproval } from "@/lib/forms/record";

const navy = "#13294B";
const gold = "#B8963E";
const green = "#00A651";

const styles = StyleSheet.create({
  page: { padding: 28, paddingBottom: 42, fontSize: 7.5, fontFamily: "Helvetica", color: "#111" },
  header: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: "#808080", padding: 6 },
  title: { fontFamily: "Helvetica-Bold", fontSize: 11, color: navy },
  italic: { fontFamily: "Helvetica-Oblique", fontSize: 7 },
  gold: { height: 3, backgroundColor: gold, marginBottom: 4 },
  instructions: { backgroundColor: "#F5F5F5", padding: 4, marginBottom: 4 },
  section: { flexDirection: "row", backgroundColor: navy, color: "white", marginTop: 6 },
  sectionCode: { width: 70, fontFamily: "Helvetica-Bold", fontSize: 7, padding: 3 },
  sectionTitle: { flex: 1, fontFamily: "Helvetica-Bold", fontSize: 7, padding: 3 },
  grid: { flexDirection: "row", flexWrap: "wrap", borderLeftWidth: 0.75, borderTopWidth: 0.75, borderColor: "#808080" },
  cell: { borderRightWidth: 0.75, borderBottomWidth: 0.75, borderColor: "#808080", padding: 3, minHeight: 20 },
  label: { fontFamily: "Helvetica-Bold", fontSize: 6, color: "#444", marginBottom: 1 },
  value: { fontSize: 7.5 },
  box: { width: 9, height: 9, borderWidth: 0.9, borderColor: "#111", marginRight: 3 },
  boxOn: { width: 9, height: 9, borderWidth: 0.9, borderColor: green, backgroundColor: green, marginRight: 3 },
  th: { fontFamily: "Helvetica-Bold", fontSize: 6.5, backgroundColor: "#F2F2F2", padding: 2, borderRightWidth: 0.75, borderBottomWidth: 0.75, borderColor: "#808080" },
  td: { fontSize: 7, padding: 2, borderRightWidth: 0.75, borderBottomWidth: 0.75, borderColor: "#808080" },
  footer: { position: "absolute", bottom: 16, left: 28, right: 28, fontSize: 6, fontFamily: "Helvetica-Oblique", color: "#555" },
  stamp: { padding: 5, borderWidth: 2, borderColor: green, color: green, fontFamily: "Helvetica-Bold", fontSize: 12, textAlign: "center" },
});

export type PdfSubmission = {
  refNo: string;
  type: string;
  formTitle: string;
  companyName: string;
  status: string;
  /** Values under the keys the form layout uses (see loadFormRecord). */
  data: Record<string, unknown>;
  workers?: Array<{ full_name: string; trade: string; emirates_id: string; eid_expiry: string; mobile?: string }>;
  vehicles?: Array<{ vehicle_type: string | null; plate_no: string | null; driver_name: string | null }>;
  tools?: Array<{ description: string | null; quantity: string | null; serial_id: string | null }>;
  gateLogs?: import("@/lib/forms/record").FormGateLog[];
  documentNames?: string[];
  approved?: Partial<FormApproval> & { adminName: string; signedAt: string; conditions?: string; qrDataUrl?: string };
  logoDataUrl?: string;
  signatureDataUrl?: string;
};

/** Text the built-in PDF fonts can print. */
function show(value: unknown) {
  const raw = displayValue(value) || "-";
  return raw
    .replace(/[\u2012\u2013\u2014\u2212]/g, "-")
    .replace(/\u2265/g, ">=")
    .replace(/\u2264/g, "<=")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, "\"")
    .replace(/\u00A0/g, " ")
    .replace(/[^\x09\x0A\x0D\x20-\x7E]/g, "");
}

/** A tick box. Drawn as a shape so it always prints (text inside a tiny box gets dropped). */
function Check({ on }: { on: boolean }) {
  if (!on) return <View style={styles.box} />;
  return (
    <View style={styles.boxOn}>
      <Svg width={7.2} height={7.2} viewBox="0 0 10 10">
        <Path d="M1.8 5.3 L4.1 7.6 L8.4 2.6" stroke="#FFFFFF" strokeWidth={1.8} fill="none" />
      </Svg>
    </View>
  );
}

function width(span?: number) {
  return `${((span ?? 12) / 24) * 100}%`;
}

function Table({ headers, rows, widths }: { headers: string[]; rows: string[][]; widths: number[] }) {
  return (
    <View style={{ width: "100%", borderLeftWidth: 0.75, borderColor: "#808080" }} wrap={false}>
      <View style={{ flexDirection: "row" }}>
        {headers.map((heading, index) => (
          <Text key={heading} style={[styles.th, { width: `${widths[index]}%` }]}>{show(heading)}</Text>
        ))}
      </View>
      {rows.length === 0 && (
        <View style={{ flexDirection: "row" }}>
          <Text style={[styles.td, { width: "100%" }]}>None listed</Text>
        </View>
      )}
      {rows.map((row, rowIndex) => (
        <View key={rowIndex} style={{ flexDirection: "row" }}>
          {row.map((cell, index) => (
            <Text key={index} style={[styles.td, { width: `${widths[index]}%` }]}>{show(cell)}</Text>
          ))}
        </View>
      ))}
    </View>
  );
}

function TickList({ label, options, picked, other }: { label: string; options: { key: string; label: string }[]; picked: string[]; other?: string }) {
  return (
    <View style={[styles.cell, { width: "100%" }]} wrap={false}>
      <Text style={styles.label}>{show(label)}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 1 }}>
        {options.map((option) => (
          <View key={option.key} style={{ flexDirection: "row", alignItems: "center", width: "50%", marginBottom: 2 }}>
            <Check on={picked.includes(option.key)} />
            <Text style={{ flex: 1 }}>{show(option.label)}</Text>
          </View>
        ))}
      </View>
      {other ? <Text style={{ marginTop: 1 }}>Others: {show(other)}</Text> : null}
    </View>
  );
}

function optionsOf(labels: string[]) {
  return labels.map((label) => ({ key: label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), label }));
}

export function SubmissionPdf({ sub }: { sub: PdfSubmission }) {
  const values = sub.data;
  const form = formFor(sub.type, values);
  const statements = statementsFrom(values.undertakings, FORM_07_UNDERTAKINGS);
  const workers = sub.workers ?? [];
  const ehsq = ehsqClassification(values);

  function renderField(field: FormField) {
    if (field.type === "table") {
      if (field.key === "workers" || field.key === "supervisor") {
        return (
          <View key={field.key} style={{ width: "100%" }}>
            <Table
              headers={["S/N", "Full name", "Designation / Trade", "Emirates ID No.", "EID expiry", "Mobile"]}
              widths={[6, 26, 18, 20, 14, 16]}
              rows={workers.map((w, i) => [String(i + 1), w.full_name, w.trade, w.emirates_id, String(w.eid_expiry || "").slice(0, 10), w.mobile || ""])}
            />
          </View>
        );
      }
      if (field.key === "vehicles") {
        return <View key={field.key} style={{ width: "100%" }}><Table headers={["Vehicle type", "Plate no.", "Driver"]} widths={[34, 33, 33]} rows={(sub.vehicles ?? []).map((v) => [v.vehicle_type || "", v.plate_no || "", v.driver_name || ""])} /></View>;
      }
      if (field.key === "tools") {
        return <View key={field.key} style={{ width: "100%" }}><Table headers={["Tool / equipment", "Qty", "Serial / ID"]} widths={[50, 15, 35]} rows={(sub.tools ?? []).map((t) => [t.description || "", t.quantity || "", t.serial_id || ""])} /></View>;
      }
      if (field.key === "gateLog") {
        return <View key={field.key} style={{ width: "100%" }}><Table headers={["Date", "Time in", "Workers in", "Time out", "Workers out", "Guard"]} widths={[18, 14, 14, 14, 14, 26]} rows={(sub.gateLogs ?? []).map((g) => [String(g.date || ""), String(g.time_in || "").slice(0, 5), String(g.workers_in ?? ""), String(g.time_out || "").slice(0, 5), String(g.workers_out ?? ""), String(g.guard_name || "")])} /></View>;
      }
      return null;
    }
    if (field.type === "checkboxGroup" || field.type === "radio") {
      return (
        <TickList
          key={field.key}
          label={field.label}
          options={field.options || []}
          picked={selectedKeys(values[field.key], field.options || [])}
          other={otherText(values, field.key)}
        />
      );
    }
    if (field.type === "statement") {
      const match = statements.find((item) => item.text === field.label);
      const accepted = match ? match.accepted : Boolean(values[field.key] || values.declarantName);
      return (
        <View key={field.key} style={[styles.cell, { width: "100%", flexDirection: "row", alignItems: "flex-start", minHeight: 0 }]} wrap={false}>
          <Check on={accepted} />
          <Text style={{ flex: 1 }}>{show(field.label)}</Text>
        </View>
      );
    }
    if (field.type === "signature") {
      const image = field.key === "signature" ? sub.signatureDataUrl : typeof values[field.key] === "string" && String(values[field.key]).startsWith("data:image") ? String(values[field.key]) : "";
      const who = field.key === "signature" ? values.declarantName : values[field.key.replace("Signature", "Name")];
      return (
        <View key={field.key} style={[styles.cell, { width: width(field.span) }]} wrap={false}>
          <Text style={styles.label}>{show(field.label)}</Text>
          {image ? <Image src={image} style={{ width: 110, height: 34, objectFit: "contain", backgroundColor: navy }} /> : <Text>-</Text>}
          <Text style={{ marginTop: 1 }}>{show(who)}</Text>
        </View>
      );
    }
    if (field.type === "fileList") {
      const names = sub.documentNames ?? [];
      return (
        <View key={field.key} style={[styles.cell, { width: "100%" }]} wrap={false}>
          <Text style={styles.label}>{show(field.label)}</Text>
          {names.length ? names.map((name) => <Text key={name}>{show(name)}</Text>) : <Text>-</Text>}
        </View>
      );
    }
    const defaults: Record<string, string> = { fmDesignation: "FM", securityDesignation: "Security Supervisor", ehsqDesignation: "EHSQ Officer" };
    const shown = displayValue(values[field.key]) || defaults[field.key] || "";
    return (
      <View key={field.key} style={[styles.cell, { width: width(field.span) }]} wrap={false}>
        <Text style={styles.label}>{show(field.label)}</Text>
        <Text style={styles.value}>{show(shown)}</Text>
      </View>
    );
  }

  const approvedLike = sub.approved && ["approved", "approved_with_conditions", "active", "expired", "closed"].includes(sub.status);
  const sectionsToPrint = form.sections.filter((section) => section.id !== "approval" || !approvedLike);

  return (
    <Document title={`${sub.refNo} ${sub.formTitle}`} author="SMA e-Permit Portal" creator="SMA e-Permit Portal" producer="SMA e-Permit Portal">
      <Page size="A4" style={styles.page}>
        <View style={styles.header} fixed>
          <View style={{ width: 64 }}>{sub.logoDataUrl ? <Image src={sub.logoDataUrl} style={{ width: 50, height: 50 }} /> : <Text>SMA</Text>}</View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 7, color: navy, letterSpacing: 1 }}>SHARJAH MARITIME ACADEMY</Text>
            <Text style={styles.title}>{show(form.title)}</Text>
            <Text style={styles.italic}>{show(form.reference)}</Text>
          </View>
          <View style={{ width: 150, alignItems: "flex-end" }}>
            <Text style={styles.italic}>For Official Use Only</Text>
            <Text style={{ fontFamily: "Helvetica-Bold" }}>{show(form.numberLabel)} {show(sub.refNo)}</Text>
            <Text style={{ fontFamily: "Helvetica-Bold", textTransform: "capitalize", color: sub.status === "rejected" ? "#B91C1C" : approvedLike ? green : "#111" }}>
              {show(sub.status.replace(/_/g, " "))}
            </Text>
          </View>
        </View>
        <View style={styles.gold} fixed />
        <View style={styles.instructions}>
          {form.instructions.map((line) => <Text key={line}>{show(line)}</Text>)}
        </View>

        {sectionsToPrint.map((section) => (
          <View key={section.id}>
            <View style={styles.section} wrap={false} minPresenceAhead={40}>
              <Text style={styles.sectionCode}>{show(section.code)}</Text>
              <Text style={styles.sectionTitle}>{show(section.title)}</Text>
            </View>
            <View style={styles.grid}>{section.fields.map(renderField)}</View>
          </View>
        ))}

        {ehsq && (
          <View wrap={false}>
            <View style={styles.section}>
              <Text style={styles.sectionCode}>SMA USE</Text>
              <Text style={styles.sectionTitle}>EHSQ WORK CLASSIFICATION</Text>
            </View>
            <View style={styles.grid}>
              <TickList label="Type of work" options={optionsOf(["Light Works", "Critical Works"])} picked={selectedKeys(ehsq.workType, optionsOf(["Light Works", "Critical Works"]))} />
              {ehsq.lightWorks.length > 0 && <TickList label="Normal activity" options={optionsOf(LIGHT_WORK_OPTIONS)} picked={selectedKeys(ehsq.lightWorks, optionsOf(LIGHT_WORK_OPTIONS))} />}
              {ehsq.criticalWorks.length > 0 && <TickList label="Critical works" options={optionsOf(CRITICAL_WORK_OPTIONS)} picked={selectedKeys(ehsq.criticalWorks, optionsOf(CRITICAL_WORK_OPTIONS))} other={ehsq.criticalOther} />}
              {ehsq.safetyControls.length > 0 && <TickList label="Safety controls confirmed" options={optionsOf(SAFETY_CONTROLS)} picked={selectedKeys(ehsq.safetyControls, optionsOf(SAFETY_CONTROLS))} other={ehsq.safetyOther} />}
              {ehsq.by ? <View style={[styles.cell, { width: "100%" }]}><Text>Classified by {show(ehsq.by)}{ehsq.at ? ` on ${show(ehsq.at)}` : ""}</Text></View> : null}
            </View>
          </View>
        )}

        {approvedLike && sub.approved && (
          <View wrap={false}>
            <View style={styles.section}>
              <Text style={styles.sectionCode}>SMA APPROVAL</Text>
              <Text style={styles.sectionTitle}>HEALTH & SAFETY DECISION</Text>
            </View>
            <View style={[styles.grid, { flexDirection: "row", alignItems: "stretch" }]}>
              <View style={[styles.cell, { width: "72%" }]}>
                <Text style={styles.stamp}>{sub.approved.conditions ? "APPROVED WITH CONDITIONS" : "APPROVED"}</Text>
                <Text style={{ marginTop: 4 }}>Approved by: {show(sub.approved.adminName)}</Text>
                <Text>Date: {show(sub.approved.signedAt)}</Text>
                {sub.approved.conditions ? <Text>Conditions: {show(sub.approved.conditions)}</Text> : null}
                <Text style={{ marginTop: 3, fontFamily: "Helvetica-Oblique", fontSize: 6.5 }}>Scan the QR code at the gate to check this permit is valid.</Text>
              </View>
              <View style={[styles.cell, { width: "28%", alignItems: "center", justifyContent: "center" }]}>
                {sub.approved.qrDataUrl ? <Image src={sub.approved.qrDataUrl} style={{ width: 80, height: 80 }} /> : <Text>-</Text>}
              </View>
            </View>
          </View>
        )}

        <Text style={styles.footer} fixed>SMA e-Permit Portal. Uncontrolled if printed.</Text>
      </Page>
      {form.hse.length > 0 && (
        <Page size="A4" style={styles.page}>
          <View style={styles.section}>
            <Text style={styles.sectionCode}>SECTION VI</Text>
            <Text style={styles.sectionTitle}>HEALTH, SAFETY AND ENVIRONMENT REQUIREMENTS</Text>
          </View>
          <Text style={{ marginTop: 4, marginBottom: 4 }}>Instructions for the contractor and for SMA. These requirements apply to the work and are not a checklist.</Text>
          {form.hse.map((block) => (
            <View key={block.id} style={{ marginTop: 4 }} wrap={false}>
              <Text style={{ backgroundColor: "#DCE6F3", fontFamily: "Helvetica-Bold", color: navy, padding: 2 }}>{show(block.id)}) {show(block.title)}</Text>
              {block.items.map((item) => (
                <Text key={item} style={{ marginTop: 1 }}>{show(item)}</Text>
              ))}
            </View>
          ))}
          <Text style={styles.footer} fixed>SMA e-Permit Portal. Uncontrolled if printed.</Text>
        </Page>
      )}
    </Document>
  );
}
