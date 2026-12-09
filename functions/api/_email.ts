import type { WorkerBindings } from './_types';

export interface BrevoAttachment {
  filename: string;
  content: string;
}

export interface BrevoEmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  fromEmail?: string;
  fromName?: string;
  replyTo?: string;
  attachments?: BrevoAttachment[];
}

export interface BrevoSendResult {
  ok: boolean;
  status: number;
  messageId?: string;
  error?: string;
}

export function resolveBrevoSender(
  env: Partial<WorkerBindings> | Record<string, any> | undefined,
  options?: Pick<BrevoEmailOptions, 'fromEmail' | 'fromName'>
): { email: string; name: string } {
  const configuredEmail =
    typeof env?.BREVO_SENDER_EMAIL === 'string' ? env.BREVO_SENDER_EMAIL.trim() : '';
  const requestedEmail =
    typeof options?.fromEmail === 'string' ? options.fromEmail.trim() : '';

  let email = configuredEmail || requestedEmail || 'alerts@gtmobserver.com';
  if (configuredEmail && requestedEmail) {
    const cfgDomain = configuredEmail.split('@')[1]?.toLowerCase();
    const reqDomain = requestedEmail.split('@')[1]?.toLowerCase();
    if (cfgDomain && reqDomain && cfgDomain === reqDomain) {
      email = requestedEmail;
    }
  }

  const configuredName =
    typeof env?.BREVO_SENDER_NAME === 'string' ? env.BREVO_SENDER_NAME.trim() : '';
  const requestedName =
    typeof options?.fromName === 'string' ? options.fromName.trim() : '';
  const name = requestedName || configuredName || 'GTMObserver';

  return { email, name };
}

export async function sendBrevoEmail(
  env: Partial<WorkerBindings> | Record<string, any> | undefined,
  options: BrevoEmailOptions
): Promise<BrevoSendResult> {
  const apiKey = typeof env?.BREVO_API_KEY === 'string' ? env.BREVO_API_KEY.trim() : '';
  if (!apiKey) {
    return {
      ok: false,
      status: 503,
      error: 'BREVO_API_KEY is not configured.'
    };
  }

  const recipients = (Array.isArray(options.to) ? options.to : [options.to])
    .map((e) => (typeof e === 'string' ? e.trim() : ''))
    .filter((e) => e.length > 0 && e.includes('@'));

  if (recipients.length === 0) {
    return {
      ok: false,
      status: 400,
      error: 'No valid recipient email addresses provided.'
    };
  }

  const sender = resolveBrevoSender(env, options);
  const payload: Record<string, unknown> = {
    sender,
    to: recipients.map((email) => ({ email })),
    subject: options.subject,
    htmlContent: options.html
  };

  if (options.replyTo && options.replyTo.includes('@')) {
    payload.replyTo = { email: options.replyTo.trim() };
  }

  if (Array.isArray(options.attachments) && options.attachments.length > 0) {
    payload.attachment = options.attachments.map((a) => ({
      name: a.filename,
      content: a.content
    }));
  }

  try {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const data: any = await res.json().catch(() => ({}));
    if (!res.ok) {
      const message =
        (typeof data?.message === 'string' && data.message) ||
        (typeof data?.error === 'string' && data.error) ||
        res.statusText ||
        'Brevo request failed';
      return {
        ok: false,
        status: res.status,
        error: message
      };
    }

    return {
      ok: true,
      status: res.status,
      messageId: typeof data?.messageId === 'string' ? data.messageId : undefined
    };
  } catch (err: any) {
    return {
      ok: false,
      status: 500,
      error: err?.message || 'Brevo network error'
    };
  }
}
