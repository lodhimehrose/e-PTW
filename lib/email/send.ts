import { Resend } from "resend";
import nodemailer from "nodemailer";

const resend = () => {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  return new Resend(key);
};

function brandHtml(body: string) {
  return `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
    <div style="background:#13294B;color:white;padding:16px;font-weight:bold">SMA e-Permit Portal</div>
    <div style="height:4px;background:#B8963E"></div>
    <div style="padding:20px;color:#333">${body}</div>
  </div>`;
}

type EmailOptions = {
  to: string | string[];
  subject: string;
  html: string;
  attachments?: { filename: string; content: Buffer }[];
};

/** Gmail sending: GMAIL_USER plus a 16-character Google App Password in GMAIL_APP_PASSWORD. */
function gmail() {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "");
  if (!user || !pass) return null;
  return {
    user,
    transport: nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user, pass },
    }),
  };
}

export async function sendEmail(opts: EmailOptions) {
  // Gmail is used when it is set up; otherwise Resend; otherwise the email is skipped.
  const viaGmail = gmail();
  if (viaGmail) {
    try {
      await viaGmail.transport.sendMail({
        from: `"${process.env.EMAIL_FROM_NAME || "SMA e-Permit Portal"}" <${viaGmail.user}>`,
        to: opts.to,
        subject: opts.subject,
        html: brandHtml(opts.html),
        attachments: opts.attachments?.map((a) => ({ filename: a.filename, content: a.content })),
      });
      return { ok: true as const };
    } catch (error) {
      console.error("Gmail send failed:", error);
      return { ok: false as const, error: error instanceof Error ? error.message : "Gmail send failed" };
    }
  }

  const client = resend();
  if (!client) {
    console.warn("No email service set up (GMAIL_USER/GMAIL_APP_PASSWORD or RESEND_API_KEY) — email skipped:", opts.subject);
    return { ok: false as const, skipped: true };
  }
  const from = process.env.EMAIL_FROM ?? "onboarding@resend.dev";
  const { error } = await client.emails.send({
    from,
    to: opts.to,
    subject: opts.subject,
    html: brandHtml(opts.html),
    attachments: opts.attachments?.map((a) => ({
      filename: a.filename,
      content: a.content,
    })),
  });
  if (error) {
    console.error(error);
    return { ok: false as const, error: error.message };
  }
  return { ok: true as const };
}

export function formDisplayName(type: string) {
  if (type === "gate_pass") return "Contractor Gate Pass";
  if (type === "ptw_emergency") return "Emergency Permit to Work";
  return "Standard Permit to Work";
}
