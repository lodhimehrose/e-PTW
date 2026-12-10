import { NextResponse } from "next/server";
import { isAdminEmail } from "@/lib/auth";
import { renderSubmissionPdf } from "@/lib/pdf/render";
import { SMA_EMBLEM_DATA_URL } from "@/lib/pdf/emblem";
import { formDisplayName } from "@/lib/email/send";
import { createAuthServerClient, createServiceClient } from "@/lib/supabase/server";

export async function GET(request: Request, { params }: { params: { ref: string } }) {
  const ref = decodeURIComponent(params.ref);
  const token = new URL(request.url).searchParams.get("token");
  const supabase = createServiceClient();
  const { data: sub } = await supabase
    .from("submissions")
    .select("*, workers(*)")
    .eq("ref_no", ref)
    .maybeSingle();
  if (!sub) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const auth = await createAuthServerClient();
  const { data: { user } } = await auth.auth.getUser();
  const isAdmin = Boolean(user && isAdminEmail(user.email));
  // A deleted submission can only be downloaded by the EHS officer.
  if (sub.deleted_at && !isAdmin) return NextResponse.json({ error: "Not found" }, { status: 404 });
  let allowed = Boolean(token && token === sub.verify_token);
  if (!allowed) {
    allowed = Boolean(
      user && (isAdmin || user.id === sub.owner_id || user.email?.toLowerCase() === sub.contact_email?.toLowerCase()),
    );
  }
  if (!allowed) return NextResponse.json({ error: "Sign in to download this PDF." }, { status: 401 });

  const logoDataUrl: string | undefined = SMA_EMBLEM_DATA_URL;
  const payload = {
    refNo: sub.ref_no,
    type: sub.type,
    formTitle: formDisplayName(sub.type),
    companyName: sub.company_name ?? "",
    status: sub.status,
    data: (sub.data as Record<string, unknown>) ?? {},
    workers: Array.isArray(sub.workers) ? sub.workers : [],
  };
  let pdf: Buffer;
  try {
    pdf = await renderSubmissionPdf({ ...payload, logoDataUrl });
  } catch (error) {
    console.error("PDF render failed, retrying without the logo", error);
    try {
      pdf = await renderSubmissionPdf(payload);
    } catch (retryError) {
      console.error(retryError);
      return NextResponse.json({ error: "Could not build this PDF." }, { status: 500 });
    }
  }
  const filename = `${sub.ref_no} ${formDisplayName(sub.type)}.pdf`.replace(/[^\w.\- ]+/g, "");
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
