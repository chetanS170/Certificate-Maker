import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCsvExport,
  createCourseAbbreviation,
  DEFAULT_DRAFT,
  findKnownRecipientEmail,
  formatDisplayDate,
  generateCredentialId,
  interpolateEmailTemplate,
  isValidEmail,
  normalizeDateInput,
  parseBatchCsv,
  SEED_CERTIFICATES,
  splitCsvLine,
  validateCertificateDraft,
} from './certificateLogic';

test('createCourseAbbreviation strips stop words and caps at 4 letters', () => {
  assert.equal(createCourseAbbreviation('Design Systems & Interface Craft'), 'DSIC');
  assert.equal(createCourseAbbreviation('History of Art and Architecture'), 'HAA');
  assert.equal(createCourseAbbreviation('Typography'), 'TYPO');
  assert.equal(createCourseAbbreviation(''), 'CERT');
});

test('generateCredentialId creates deterministic unique IDs and avoids collisions', () => {
  const id1 = generateCredentialId('Design Systems', 'Elena Vance', '2026-12-18');
  const id2 = generateCredentialId('Design Systems', 'Elena Vance', '2026-12-18');
  assert.equal(id1, id2);
  assert.match(id1, /^LRL-2026-DS-\d{4}$/);

  const collisionAvoid = generateCredentialId(
    'Design Systems',
    'Elena Vance',
    '2026-12-18',
    new Set([id1]),
  );
  assert.notEqual(collisionAvoid, id1);
  assert.match(collisionAvoid, /^LRL-2026-DS-\d{4}$/);
});

test('formatDisplayDate formats ISO date strings cleanly', () => {
  assert.equal(formatDisplayDate('2026-12-18'), 'December 18, 2026');
  assert.equal(formatDisplayDate('2026-01-05'), 'January 5, 2026');
  assert.equal(formatDisplayDate(''), 'Date not set');
});

test('normalizeDateInput handles ISO dates, Excel serial dates, and slash dates', () => {
  assert.equal(normalizeDateInput('2026-12-20'), '2026-12-20');
  assert.equal(normalizeDateInput(46376), '2026-12-20');
  assert.equal(normalizeDateInput('20/12/2026'), '2026-12-20');
  assert.equal(normalizeDateInput('12/20/2026'), '2026-12-20');
  assert.equal(normalizeDateInput(''), '');
});

test('isValidEmail validates common email formats and rejects malformed values', () => {
  assert.equal(isValidEmail('clara.lindholm@example.com'), true);
  assert.equal(isValidEmail('  student+cohort@northstar.edu '), true);
  assert.equal(isValidEmail(''), false);
  assert.equal(isValidEmail('not-an-email'), false);
  assert.equal(isValidEmail('missing@domain'), false);
  assert.equal(isValidEmail('a b@example.com'), false);
});

test('interpolateEmailTemplate replaces known placeholders cleanly', () => {
  const result = interpolateEmailTemplate(
    'Hi {name}, welcome to {course} by {organization} ({date}, ID: {id}, {duration}).',
    {
      recipientName: 'Clara Lindholm',
      courseTitle: 'Interface Craft',
      organizationName: 'Northstar Academy',
      completionDate: '2026-12-20',
      credentialId: 'LRL-2026-IC-1234',
      duration: '24 Hours',
    },
  );
  assert.equal(
    result,
    'Hi Clara Lindholm, welcome to Interface Craft by Northstar Academy (December 20, 2026, ID: LRL-2026-IC-1234, 24 Hours).',
  );
});

test('validateCertificateDraft flags missing required fields and invalid optional email', () => {
  const validErrors = validateCertificateDraft(DEFAULT_DRAFT.fields);
  assert.deepEqual(validErrors, {});

  const invalidErrors = validateCertificateDraft({
    ...DEFAULT_DRAFT.fields,
    recipientName: '  ',
    recipientEmail: 'bad-email',
    courseTitle: '',
    completionDate: '12/18/2026',
  });
  assert.ok(invalidErrors.recipientName);
  assert.ok(invalidErrors.recipientEmail);
  assert.ok(invalidErrors.courseTitle);
  assert.ok(invalidErrors.completionDate);
  assert.equal(invalidErrors.organizationName, undefined);
});

test('splitCsvLine handles quoted commas and escaped quotes', () => {
  assert.deepEqual(splitCsvLine('Elena Vance,"Design, Systems & Craft",2026-12-18'), [
    'Elena Vance',
    'Design, Systems & Craft',
    '2026-12-18',
  ]);
  assert.deepEqual(splitCsvLine('"O""Connor, Liam",Course A,2026-10-01'), [
    'O"Connor, Liam',
    'Course A',
    '2026-10-01',
  ]);
});

test('parseBatchCsv parses Email column, flags invalid emails, applies defaults, and ensures unique IDs', () => {
  const csv = [
    'Recipient Name,Email,Course Title,Completion Date,Duration,Distinction',
    'Clara Lindholm,clara@example.com,Interface Craft,2026-12-20,24 Hours,With Honors',
    'David Okafor,not-an-email,,,',
    'Maya Patel,,Interface Craft,not-a-date,,',
  ].join('\r\n');

  const rows = parseBatchCsv(csv, {
    courseTitle: 'Fallback Course',
    completionDate: '2026-12-25',
    duration: '10 Hours',
    distinction: '',
  });

  assert.equal(rows.length, 3);
  assert.equal(rows[0].valid, true);
  assert.equal(rows[0].recipientName, 'Clara Lindholm');
  assert.equal(rows[0].email, 'clara@example.com');
  assert.equal(rows[0].emailValid, true);
  assert.equal(rows[0].distinction, 'With Honors');

  assert.equal(rows[1].valid, true);
  assert.equal(rows[1].emailValid, false);
  assert.equal(rows[1].emailError, 'Invalid email');
  assert.equal(rows[1].courseTitle, 'Fallback Course');
  assert.equal(rows[1].completionDate, '2026-12-25');
  assert.notEqual(rows[1].credentialId, rows[0].credentialId);

  assert.equal(rows[2].valid, false);
  assert.equal(rows[2].email, '');
  assert.equal(rows[2].emailValid, false);
  assert.match(rows[2].error ?? '', /Invalid date/);
});

test('parseBatchCsv supports headerless rows with Email in column 2', () => {
  const csv = 'Clara Lindholm,clara@example.com,Interface Craft,2026-12-20,24 Hours,Honors';
  const rows = parseBatchCsv(csv, {
    courseTitle: 'Fallback',
    completionDate: '2026-12-25',
    duration: '',
    distinction: '',
  });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].email, 'clara@example.com');
  assert.equal(rows[0].emailValid, true);
  assert.equal(rows[0].courseTitle, 'Interface Craft');
  assert.equal(rows[0].completionDate, '2026-12-20');
});

test('buildCsvExport escapes values and includes Email and Email Sent At headers', () => {
  const output = buildCsvExport(SEED_CERTIFICATES.slice(0, 2));
  const lines = output.split('\n');
  assert.equal(lines.length, 3);
  assert.match(lines[0], /^Credential ID,Recipient Name,Email,Course Title/);
  assert.match(lines[0], /Email Sent At$/);
  assert.ok(lines[1].includes('LRL-2026-DSIC-4821'));
});

test('findKnownRecipientEmail returns newest valid email matching recipient name', () => {
  const records = [
    {
      ...SEED_CERTIFICATES[0],
      id: 'rec-newest',
      fields: {
        ...SEED_CERTIFICATES[0].fields,
        recipientName: 'Elena Vance',
        recipientEmail: 'elena.new@northstar.edu',
      },
    },
    {
      ...SEED_CERTIFICATES[0],
      id: 'rec-invalid',
      fields: {
        ...SEED_CERTIFICATES[0].fields,
        recipientName: 'Marcus Takahashi',
        recipientEmail: 'bad-email',
      },
    },
    {
      ...SEED_CERTIFICATES[1],
      id: 'rec-valid',
      fields: {
        ...SEED_CERTIFICATES[1].fields,
        recipientName: 'Marcus Takahashi',
        recipientEmail: 'marcus@northstar.edu',
      },
    },
  ];

  assert.equal(findKnownRecipientEmail('  elena vance ', records), 'elena.new@northstar.edu');
  assert.equal(findKnownRecipientEmail('marcus takahashi', records), 'marcus@northstar.edu');
  assert.equal(findKnownRecipientEmail('Unknown Person', records), null);
  assert.equal(findKnownRecipientEmail('E', records), null);
});
