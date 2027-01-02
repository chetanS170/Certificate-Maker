export interface SendEmailPayload {
  to: string;
  subject: string;
  body: string;
  pngBase64: string;
  filename: string;
}

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function toBase64Url(base64: string): string {
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function chunkBase64(base64: string, width = 76): string {
  const clean = base64.replace(/\s+/g, '');
  const lines: string[] = [];
  for (let i = 0; i < clean.length; i += width) {
    lines.push(clean.slice(i, i + width));
  }
  return lines.join('\r\n');
}

export function encodeMimeHeader(value: string): string {
  const sanitized = value.replace(/[\r\n]+/g, ' ').trim();
  if (/^[\x20-\x7E]*$/.test(sanitized)) {
    return sanitized;
  }
  return `=?UTF-8?B?${utf8ToBase64(sanitized)}?=`;
}

export function buildRawCertificateEmail(payload: SendEmailPayload): string {
  const boundary = `laurel_boundary_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const safeTo = payload.to.replace(/[\r\n<>"]/g, '').trim();
  const safeFilename = payload.filename.replace(/[\r\n"]/g, '').trim() || 'certificate.png';

  const mimeParts = [
    `To: ${safeTo}`,
    `Subject: ${encodeMimeHeader(payload.subject)}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    chunkBase64(utf8ToBase64(payload.body)),
    '',
    `--${boundary}`,
    `Content-Type: image/png; name="${safeFilename}"`,
    'Content-Transfer-Encoding: base64',
    `Content-Disposition: attachment; filename="${safeFilename}"`,
    '',
    chunkBase64(payload.pngBase64),
    '',
    `--${boundary}--`,
    '',
  ];

  return mimeParts.join('\r\n');
}

export class GmailAuthError extends Error {
  constructor(message = 'Gmail session expired. Please reconnect your Google account.') {
    super(message);
    this.name = 'GmailAuthError';
  }
}

export class GmailConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GmailConfigError';
  }
}

interface GoogleErrorBody {
  error?: {
    code?: number;
    message?: string;
    status?: string;
    errors?: Array<{ reason?: string; message?: string }>;
  };
}

export function classifyGmailApiError(status: number, body: GoogleErrorBody | null): Error {
  const rawMessage = body?.error?.message?.trim() || '';
  const apiStatus = body?.error?.status?.trim() || '';
  const reason = body?.error?.errors?.[0]?.reason?.trim() || '';

  if (status === 401) {
    return new GmailAuthError(
      'Your Gmail session expired. Please click Sign in with Google to reconnect.',
    );
  }

  const lowerMsg = rawMessage.toLowerCase();
  const isMissingScope =
    status === 403 &&
    (reason === 'insufficientPermissions' ||
      apiStatus === 'PERMISSION_DENIED' && lowerMsg.includes('insufficient authentication scopes') ||
      lowerMsg.includes('insufficient permission') ||
      lowerMsg.includes('access_token_scope_insufficient'));

  if (isMissingScope) {
    return new GmailAuthError(
      'Gmail send permission was not granted. Click Sign in with Google and check the box to allow sending email.',
    );
  }

  const isApiDisabled =
    status === 403 &&
    (reason === 'accessNotConfigured' ||
      lowerMsg.includes('has not been used in project') ||
      lowerMsg.includes('is disabled'));

  if (isApiDisabled) {
    return new GmailConfigError(
      'The Gmail API is not enabled for this Google Cloud project yet. Enable Gmail API in Google Cloud Console and try again.',
    );
  }

  if (status === 403 && lowerMsg.includes('mail service not enabled')) {
    return new GmailConfigError(
      'This Google account does not have Gmail enabled. Sign in with a Gmail account to send certificates.',
    );
  }

  if (rawMessage) {
    return new Error(`Gmail error (${status}): ${rawMessage}`);
  }

  return new Error(`Failed to send email (HTTP ${status}).`);
}

export async function sendCertificateViaGmail(
  accessToken: string,
  payload: SendEmailPayload,
): Promise<{ id: string }> {
  const rawMime = buildRawCertificateEmail(payload);
  const raw = toBase64Url(utf8ToBase64(rawMime));

  let response: Response;
  try {
    response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ raw }),
    });
  } catch (err) {
    throw new Error(
      err instanceof Error && err.message
        ? `Network error contacting Gmail: ${err.message}`
        : 'Network error contacting Gmail. Check your connection or disable extensions blocking fetch.',
    );
  }

  if (!response.ok) {
    let body: GoogleErrorBody | null = null;
    try {
      body = (await response.json()) as GoogleErrorBody;
    } catch {
      body = null;
    }
    throw classifyGmailApiError(response.status, body);
  }

  const data = (await response.json()) as { id?: string };
  return { id: data.id ?? '' };
}
