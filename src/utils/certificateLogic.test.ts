import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCsvExport,
  createCourseAbbreviation,
  DEFAULT_DRAFT,
  formatDisplayDate,
  generateCredentialId,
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

test('validateCertificateDraft flags missing required fields', () => {
  const validErrors = validateCertificateDraft(DEFAULT_DRAFT.fields);
  assert.deepEqual(validErrors, {});

  const invalidErrors = validateCertificateDraft({
    ...DEFAULT_DRAFT.fields,
    recipientName: '  ',
    courseTitle: '',
    completionDate: '12/18/2026',
  });
  assert.ok(invalidErrors.recipientName);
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

test('parseBatchCsv parses headers, applies defaults, validates rows, and ensures unique IDs', () => {
  const csv = [
    'Recipient Name,Course Title,Completion Date,Duration,Distinction',
    'Clara Lindholm,Interface Craft,2026-12-20,24 Hours,With Honors',
    'David Okafor,,,',
    'Maya Patel,Interface Craft,not-a-date,,',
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
  assert.equal(rows[0].distinction, 'With Honors');

  assert.equal(rows[1].valid, true);
  assert.equal(rows[1].courseTitle, 'Fallback Course');
  assert.equal(rows[1].completionDate, '2026-12-25');
  assert.notEqual(rows[1].credentialId, rows[0].credentialId);

  assert.equal(rows[2].valid, false);
  assert.match(rows[2].error ?? '', /Invalid date/);
});

test('buildCsvExport escapes values and includes header plus rows', () => {
  const output = buildCsvExport(SEED_CERTIFICATES.slice(0, 2));
  const lines = output.split('\n');
  assert.equal(lines.length, 3);
  assert.match(lines[0], /^Credential ID,Recipient Name,Course Title/);
  assert.ok(lines[1].includes('LRL-2026-DSIC-4821'));
});
