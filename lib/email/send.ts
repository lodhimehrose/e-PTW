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
  cc?: string | string[];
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

/**
 * Microsoft 365 sending through Microsoft Graph with OAuth 2.0 (client credentials).
 * Needs an Entra ID app registration with the Mail.Send application permission:
 * M365_TENANT_ID, M365_CLIENT_ID, M365_CLIENT_SECRET and M365_SENDER (the mailbox, e.g. ehs@sma.ac.ae).
 */
function m365Config() {
  const tenant = process.env.M365_TENANT_ID;
  const clientId = process.env.M365_CLIENT_ID;
  const clientSecret = process.env.M365_CLIENT_SECRET;
  const sender = process.env.M365_SENDER;
  if (!tenant || !clientId || !clientSecret || !sender) return null;
  return { tenant, clientId, clientSecret, sender };
}

let graphToken: { value: string; expiresAt: number } | null = null;

async function m365AccessToken(cfg: NonNullable<ReturnType<typeof m365Config>>) {
  if (graphToken && graphToken.expiresAt > Date.now() + 60_000) return graphToken.value;
  const res = await fetch(`https://login.microsoftonline.com/${encodeURIComponent(cfg.tenant)}/oauth2/v2.0/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      scope: "https://graph.microsoft.com/.default",
      grant_type: "client_credentials",
    }),
  });
  const json = (await res.json().catch(() => ({}))) as { access_token?: string; expires_in?: number; error_description?: string };
  if (!res.ok || !json.access_token) {
    throw new Error(`Microsoft 365 sign-in failed: ${json.error_description?.split("\r\n")[0] ?? res.status}`);
  }
  graphToken = { value: json.access_token, expiresAt: Date.now() + (json.expires_in ?? 3600) * 1000 };
  return graphToken.value;
}

async function sendViaM365(cfg: NonNullable<ReturnType<typeof m365Config>>, opts: EmailOptions) {
  const token = await m365AccessToken(cfg);
  const recipients = (Array.isArray(opts.to) ? opts.to : [opts.to]).map((address) => ({ emailAddress: { address } }));
  const res = await fetch(`https://graph.microsoft.com/v1.0/users/${encodeURIComponent(cfg.sender)}/sendMail`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      message: {
        subject: opts.subject,
        body: { contentType: "HTML", content: brandHtml(opts.html) },
        toRecipients: recipients,
        ccRecipients: (opts.cc ? (Array.isArray(opts.cc) ? opts.cc : [opts.cc]) : []).map((address) => ({ emailAddress: { address } })),
        attachments: opts.attachments?.map((a) => ({
          "@odata.type": "#microsoft.graph.fileAttachment",
          name: a.filename,
          contentType: a.filename.toLowerCase().endsWith(".pdf") ? "application/pdf" : "application/octet-stream",
          contentBytes: a.content.toString("base64"),
        })),
      },
      saveToSentItems: true,
    }),
  });
  if (!res.ok) {
    const detail = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
    throw new Error(`Microsoft 365 send failed: ${detail?.error?.message ?? res.status}`);
  }
}

/** Which email service is active, for display. */
export function activeEmailService() {
  if (m365Config()) return "Microsoft 365 (OAuth)";
  if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) return "Gmail";
  if (process.env.RESEND_API_KEY) return "Resend";
  return "None";
}

export async function sendEmail(opts: EmailOptions) {
  // Microsoft 365 is used when it is set up; otherwise Gmail; otherwise Resend; otherwise the email is skipped.
  const m365 = m365Config();
  if (m365) {
    try {
      await sendViaM365(m365, opts);
      return { ok: true as const };
    } catch (error) {
      console.error(error);
      return { ok: false as const, error: error instanceof Error ? error.message : "Microsoft 365 send failed" };
    }
  }

  const viaGmail = gmail();
  if (viaGmail) {
    try {
      await viaGmail.transport.sendMail({
        from: `"${process.env.EMAIL_FROM_NAME || "SMA e-Permit Portal"}" <${viaGmail.user}>`,
        to: opts.to,
        cc: opts.cc,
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
    cc: opts.cc,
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
