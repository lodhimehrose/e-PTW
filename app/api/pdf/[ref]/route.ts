import { NextResponse } from "next/server";
import { staffFor } from "@/lib/team";
import { buildSubmissionPdf } from "@/lib/pdf/build";
import { formDisplayName } from "@/lib/email/send";
import { createAuthServerClient, createServiceClient } from "@/lib/supabase/server";

export async function GET(request: Request, { params }: { params: { ref: string } }) {
  const ref = decodeURIComponent(params.ref);
  const token = new URL(request.url).searchParams.get("token");
  const supabase = createServiceClient();
  const { data: sub } = await supabase
    .from("submissions")
    .select("id, ref_no, type, deleted_at, verify_token, owner_id, contact_email")
    .eq("ref_no", ref)
    .maybeSingle();
  if (!sub) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const auth = await createAuthServerClient();
  const { data: { user } } = await auth.auth.getUser();
  const isAdmin = Boolean(await staffFor(user));
  // A deleted submission can only be downloaded by the EHS team.
  if (sub.deleted_at && !isAdmin) return NextResponse.json({ error: "Not found" }, { status: 404 });
  let allowed = Boolean(token && token === sub.verify_token);
  if (!allowed) {
    allowed = Boolean(
      user && (isAdmin || user.id === sub.owner_id || user.email?.toLowerCase() === sub.contact_email?.toLowerCase()),
    );
  }
  if (!allowed) return NextResponse.json({ error: "Sign in to download this PDF." }, { status: 401 });

  let pdf: Buffer;
  try {
    const built = await buildSubmissionPdf(supabase, { id: sub.id });
    if (!built) return NextResponse.json({ error: "Not found" }, { status: 404 });
    pdf = built.pdf;
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not build this PDF." }, { status: 500 });
  }
  const filename = `${sub.ref_no} ${formDisplayName(sub.type)}.pdf`.replace(/[^\w.\- ]+/g, "");
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
