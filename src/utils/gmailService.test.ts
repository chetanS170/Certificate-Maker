import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRawCertificateEmail,
  classifyGmailApiError,
  encodeMimeHeader,
  GmailAuthError,
  GmailConfigError,
} from './gmailService';

test('encodeMimeHeader preserves plain ASCII and strips CRLF header injection', () => {
  assert.equal(encodeMimeHeader('Certificate Ready'), 'Certificate Ready');
  assert.equal(encodeMimeHeader('Hello\r\nBcc: evil@example.com'), 'Hello Bcc: evil@example.com');
});

test('encodeMimeHeader encodes non-ASCII subjects with RFC 2047 UTF-8 Base64', () => {
  const encoded = encodeMimeHeader('Certificate — Design Systems');
  assert.match(encoded, /^=\?UTF-8\?B\?[A-Za-z0-9+/=]+\?=$/);
  const base64Part = encoded.slice('=?UTF-8?B?'.length, -2);
  assert.equal(Buffer.from(base64Part, 'base64').toString('utf8'), 'Certificate — Design Systems');
});

test('buildRawCertificateEmail emits valid multipart/mixed MIME with PNG attachment and trailing CRLF', () => {
  const raw = buildRawCertificateEmail({
    to: 'clara@example.com',
    subject: 'Your Certificate — Design Systems',
    body: 'Hi Clara,\nCongratulations!',
    pngBase64: Buffer.from('fake-png-bytes').toString('base64'),
    filename: 'clara-lindholm.png',
  });

  assert.match(raw, /^To: clara@example\.com\r\n/);
  assert.match(raw, /\r\nSubject: =\?UTF-8\?B\?/);
  assert.match(raw, /\r\nContent-Type: multipart\/mixed; boundary="laurel_boundary_/);
  assert.match(raw, /Content-Type: text\/plain; charset="UTF-8"/);
  assert.match(raw, /Content-Type: image\/png; name="clara-lindholm\.png"/);
  assert.match(raw, /Content-Disposition: attachment; filename="clara-lindholm\.png"/);
  assert.ok(raw.includes(Buffer.from('Hi Clara,\nCongratulations!').toString('base64')));
  assert.ok(raw.includes(Buffer.from('fake-png-bytes').toString('base64')));
  assert.ok(raw.endsWith('--\r\n'));
});

test('classifyGmailApiError distinguishes expired session, missing scope, disabled API, and other errors', () => {
  const expired = classifyGmailApiError(401, { error: { message: 'Invalid Credentials' } });
  assert.ok(expired instanceof GmailAuthError);

  const missingScope = classifyGmailApiError(403, {
    error: {
      status: 'PERMISSION_DENIED',
      message: 'Request had insufficient authentication scopes.',
      errors: [{ reason: 'insufficientPermissions' }],
    },
  });
  assert.ok(missingScope instanceof GmailAuthError);
  assert.match(missingScope.message, /send permission/i);

  const disabledApi = classifyGmailApiError(403, {
    error: {
      message: 'Gmail API has not been used in project 123 before or it is disabled.',
      errors: [{ reason: 'accessNotConfigured' }],
    },
  });
  assert.ok(disabledApi instanceof GmailConfigError);
  assert.match(disabledApi.message, /Gmail API is not enabled/i);

  const badReq = classifyGmailApiError(400, { error: { message: 'Invalid To header' } });
  assert.equal(badReq instanceof GmailAuthError, false);
  assert.equal(badReq instanceof GmailConfigError, false);
  assert.match(badReq.message, /Invalid To header/);
});
