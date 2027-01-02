import type { CertificateDraft } from '../types/certificate';
import { ACCENT_INKS, formatDisplayDate, sanitizeFilename } from './certificateLogic';

const CANVAS_WIDTH = 2400;
const CANVAS_HEIGHT = 1697; // ISO A4 landscape ratio (1.414 : 1)

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.trim().split(/\s+/);
  if (words.length === 0 || (words.length === 1 && words[0] === '')) return [''];
  const lines: string[] = [];
  let line = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${line} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      line = candidate;
    } else {
      lines.push(line);
      line = words[i];
    }
  }
  lines.push(line);
  return lines;
}

function drawSeal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  ruleColor: string,
  year: string,
) {
  ctx.save();
  ctx.strokeStyle = ruleColor;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 14, 0, Math.PI * 2);
  ctx.stroke();

  // Minimal botanical ticks around the seal
  ctx.strokeStyle = ruleColor;
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 24; i += 1) {
    const angle = (i / 24) * Math.PI * 2;
    const x1 = cx + Math.cos(angle) * (radius - 10);
    const y1 = cy + Math.sin(angle) * (radius - 10);
    const x2 = cx + Math.cos(angle) * (radius - 3);
    const y2 = cy + Math.sin(angle) * (radius - 3);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('CERTIFIED', cx, cy - 12);
  ctx.font = '500 22px "JetBrains Mono", monospace';
  ctx.fillText(year, cx, cy + 16);
  ctx.restore();
}

function drawCalligraphicSignature(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  color: string,
  seedText: string,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const variant = seedText.length % 3;
  ctx.beginPath();
  if (variant === 0) {
    ctx.moveTo(x, y + 6);
    ctx.bezierCurveTo(x + width * 0.14, y - 42, x + width * 0.24, y - 22, x + width * 0.22, y + 10);
    ctx.bezierCurveTo(x + width * 0.34, y - 16, x + width * 0.44, y + 18, x + width * 0.56, y - 6);
    ctx.bezierCurveTo(x + width * 0.68, y - 22, x + width * 0.8, y + 10, x + width * 0.96, y - 2);
  } else if (variant === 1) {
    ctx.moveTo(x, y - 8);
    ctx.bezierCurveTo(x + width * 0.16, y + 26, x + width * 0.28, y - 34, x + width * 0.38, y + 4);
    ctx.bezierCurveTo(x + width * 0.48, y + 18, x + width * 0.58, y - 22, x + width * 0.72, y + 4);
    ctx.bezierCurveTo(x + width * 0.84, y + 14, x + width * 0.92, y - 8, x + width, y - 4);
  } else {
    ctx.moveTo(x + width * 0.04, y + 10);
    ctx.bezierCurveTo(x + width * 0.18, y - 36, x + width * 0.3, y - 10, x + width * 0.34, y + 6);
    ctx.bezierCurveTo(x + width * 0.46, y - 18, x + width * 0.56, y - 28, x + width * 0.66, y + 8);
    ctx.bezierCurveTo(x + width * 0.76, y - 6, x + width * 0.88, y + 6, x + width * 0.98, y - 6);
  }
  ctx.stroke();
  ctx.restore();
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawSpacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  letterSpacing: number,
  align: 'center' | 'left' | 'right' = 'center',
) {
  const chars = text.split('');
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth = widths.reduce((sum, w) => sum + w, 0) + letterSpacing * Math.max(0, chars.length - 1);

  let cursor = x;
  if (align === 'center') cursor = x - totalWidth / 2;
  if (align === 'right') cursor = x - totalWidth;

  ctx.save();
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i += 1) {
    ctx.fillText(chars[i], cursor, y);
    cursor += widths[i] + letterSpacing;
  }
  ctx.restore();
}

export async function renderCertificateToCanvas(draft: CertificateDraft): Promise<HTMLCanvasElement> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable.');

  const ink = ACCENT_INKS[draft.accentId];
  const { fields, visibility, templateId } = draft;
  const formattedDate = formatDisplayDate(fields.completionDate);
  const year = /^\d{4}/.test(fields.completionDate) ? fields.completionDate.slice(0, 4) : '2026';
  const uploadedSignature = await loadImage(fields.signatureImageUrl);

  // Base paper background
  ctx.fillStyle = ink.paper;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  if (templateId === 'editorial') {
    // Crisp single hairline border
    ctx.strokeStyle = ink.rule;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(86, 86, CANVAS_WIDTH - 172, CANVAS_HEIGHT - 172);

    // Subtle top accent bar
    ctx.fillStyle = ink.primary;
    ctx.fillRect(CANVAS_WIDTH / 2 - 48, 86, 96, 5);

    // Organization header
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ink.primary;
    ctx.font = '600 42px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(fields.organizationName || 'Academy', CANVAS_WIDTH / 2, 224);

    if (visibility.showOrganizationTagline && fields.organizationTagline.trim()) {
      ctx.fillStyle = ink.muted;
      ctx.font = 'italic 400 26px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(fields.organizationTagline, CANVAS_WIDTH / 2, 268);
    }

    // Eyebrow label
    ctx.fillStyle = ink.muted;
    ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
    drawSpacedText(ctx, (fields.eyebrowLabel || 'Certificate of Completion').toUpperCase(), CANVAS_WIDTH / 2, 376, 6, 'center');

    // Main title
    ctx.fillStyle = ink.primary;
    ctx.font = '500 84px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(fields.certificateTitle || 'Certificate of Achievement', CANVAS_WIDTH / 2, 462);

    // Thin divider
    ctx.strokeStyle = ink.rule;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(CANVAS_WIDTH / 2 - 120, 536);
    ctx.lineTo(CANVAS_WIDTH / 2 + 120, 536);
    ctx.stroke();

    // Lead line
    ctx.fillStyle = ink.muted;
    ctx.font = 'italic 400 32px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(fields.presentationLead || 'This certifies that', CANVAS_WIDTH / 2, 616);

    // Recipient name (scaled if long)
    const recipient = fields.recipientName.trim() || 'Recipient Name';
    const recipientSize = recipient.length > 28 ? 94 : recipient.length > 20 ? 114 : 136;
    ctx.fillStyle = ink.primary;
    ctx.font = `500 ${recipientSize}px "Cormorant Garamond", Georgia, serif`;
    ctx.fillText(recipient, CANVAS_WIDTH / 2, 742);

    // Fine rule under name
    ctx.strokeStyle = ink.rule;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(CANVAS_WIDTH / 2 - 360, 822);
    ctx.lineTo(CANVAS_WIDTH / 2 + 360, 822);
    ctx.stroke();

    // Statement
    ctx.fillStyle = ink.muted;
    ctx.font = '400 28px "Plus Jakarta Sans", sans-serif';
    const statementLines = wrapText(ctx, fields.statement, 1400);
    statementLines.forEach((line, idx) => {
      ctx.fillText(line, CANVAS_WIDTH / 2, 898 + idx * 42);
    });

    // Course title
    const courseTop = 898 + statementLines.length * 42 + 48;
    ctx.fillStyle = ink.primary;
    ctx.font = 'italic 600 64px "Cormorant Garamond", Georgia, serif';
    const courseLines = wrapText(ctx, fields.courseTitle || 'Course Title', 1620);
    courseLines.slice(0, 2).forEach((line, idx) => {
      ctx.fillText(line, CANVAS_WIDTH / 2, courseTop + idx * 74);
    });

    // Quiet metadata row
    const metaParts = [formattedDate];
    if (visibility.showDuration && fields.duration.trim()) metaParts.push(fields.duration.trim());
    if (visibility.showDistinction && fields.distinction.trim()) metaParts.push(fields.distinction.trim());
    ctx.fillStyle = ink.muted;
    ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(metaParts.join('   ·   '), CANVAS_WIDTH / 2, courseTop + Math.min(courseLines.length, 2) * 74 + 28);

    // Footer signatories
    const sigY = 1368;
    const leftX = 480;
    const rightX = CANVAS_WIDTH - 480;

    if (visibility.showSecondarySignatory && fields.secondarySignatoryName.trim()) {
      // Left signatory
      if (uploadedSignature) {
        ctx.drawImage(uploadedSignature, leftX - 130, sigY - 96, 260, 74);
      } else {
        drawCalligraphicSignature(ctx, leftX - 120, sigY - 34, 240, ink.primary, fields.instructorName);
      }
      ctx.strokeStyle = ink.rule;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(leftX - 200, sigY);
      ctx.lineTo(leftX + 200, sigY);
      ctx.stroke();

      ctx.fillStyle = ink.primary;
      ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(fields.instructorName || 'Instructor', leftX, sigY + 42);
      ctx.fillStyle = ink.muted;
      ctx.font = '400 20px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(fields.instructorTitle || 'Program Director', leftX, sigY + 74);

      // Right signatory
      drawCalligraphicSignature(ctx, rightX - 115, sigY - 34, 230, ink.primary, fields.secondarySignatoryName);
      ctx.beginPath();
      ctx.moveTo(rightX - 200, sigY);
      ctx.lineTo(rightX + 200, sigY);
      ctx.stroke();

      ctx.fillStyle = ink.primary;
      ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(fields.secondarySignatoryName, rightX, sigY + 42);
      ctx.fillStyle = ink.muted;
      ctx.font = '400 20px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(fields.secondarySignatoryTitle || 'Registrar', rightX, sigY + 74);
    } else {
      const centerX = CANVAS_WIDTH / 2;
      if (uploadedSignature) {
        ctx.drawImage(uploadedSignature, centerX - 130, sigY - 96, 260, 74);
      } else {
        drawCalligraphicSignature(ctx, centerX - 120, sigY - 34, 240, ink.primary, fields.instructorName);
      }
      ctx.strokeStyle = ink.rule;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(centerX - 220, sigY);
      ctx.lineTo(centerX + 220, sigY);
      ctx.stroke();
      ctx.fillStyle = ink.primary;
      ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(fields.instructorName || 'Instructor', centerX, sigY + 42);
      ctx.fillStyle = ink.muted;
      ctx.font = '400 20px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(fields.instructorTitle || 'Program Director', centerX, sigY + 74);
    }

    if (visibility.showSeal) {
      drawSeal(ctx, CANVAS_WIDTH / 2, sigY + 12, 86, ink.primary, ink.rule, year);
    }

    if (visibility.showCredentialId && fields.credentialId.trim()) {
      ctx.fillStyle = ink.muted;
      ctx.font = '400 18px "JetBrains Mono", monospace';
      const footerLine = fields.verificationDomain.trim()
        ? `${fields.credentialId}   ·   ${fields.verificationDomain.trim()}`
        : fields.credentialId;
      ctx.fillText(footerLine, CANVAS_WIDTH / 2, CANVAS_HEIGHT - 138);
    }
  } else if (templateId === 'minimal') {
    // Asymmetric Swiss-Apple grid layout
    ctx.fillStyle = ink.tint;
    ctx.fillRect(0, 0, 120, CANVAS_HEIGHT);
    ctx.strokeStyle = ink.rule;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(120, 0);
    ctx.lineTo(120, CANVAS_HEIGHT);
    ctx.stroke();

    const marginX = 250;
    const rightEdge = CANVAS_WIDTH - 220;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    // Top bar
    ctx.fillStyle = ink.primary;
    ctx.font = '600 38px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(fields.organizationName || 'Academy', marginX, 206);

    if (visibility.showOrganizationTagline && fields.organizationTagline.trim()) {
      ctx.fillStyle = ink.muted;
      ctx.font = '400 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(fields.organizationTagline, marginX, 250);
    }

    if (visibility.showCredentialId && fields.credentialId.trim()) {
      ctx.textAlign = 'right';
      ctx.fillStyle = ink.muted;
      ctx.font = '400 20px "JetBrains Mono", monospace';
      ctx.fillText(fields.credentialId, rightEdge, 206);
      ctx.textAlign = 'left';
    }

    // Horizontal hairline
    ctx.strokeStyle = ink.rule;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(marginX, 318);
    ctx.lineTo(rightEdge, 318);
    ctx.stroke();

    // Eyebrow & title
    ctx.fillStyle = ink.muted;
    ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
    drawSpacedText(ctx, (fields.eyebrowLabel || 'Certificate of Completion').toUpperCase(), marginX, 456, 5, 'left');

    ctx.fillStyle = ink.muted;
    ctx.font = 'italic 400 34px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(fields.presentationLead || 'Presented to', marginX, 558);

    // Massive left-aligned recipient name
    const recipient = fields.recipientName.trim() || 'Recipient Name';
    const recipientSize = recipient.length > 26 ? 104 : recipient.length > 18 ? 128 : 156;
    ctx.fillStyle = ink.primary;
    ctx.font = `500 ${recipientSize}px "Cormorant Garamond", Georgia, serif`;
    ctx.fillText(recipient, marginX, 690);

    // Statement
    ctx.fillStyle = ink.muted;
    ctx.font = '400 30px "Plus Jakarta Sans", sans-serif';
    const statementLines = wrapText(ctx, fields.statement, 1450);
    statementLines.forEach((line, idx) => {
      ctx.fillText(line, marginX, 856 + idx * 46);
    });

    // Course title
    const courseY = 856 + statementLines.length * 46 + 60;
    ctx.fillStyle = ink.primary;
    ctx.font = '600 66px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(fields.courseTitle || 'Course Title', marginX, courseY);

    // Metadata strip
    const metaStartY = 1138;
    ctx.strokeStyle = ink.rule;
    ctx.beginPath();
    ctx.moveTo(marginX, metaStartY - 48);
    ctx.lineTo(rightEdge, metaStartY - 48);
    ctx.stroke();

    const drawMetaCol = (colX: number, label: string, value: string) => {
      ctx.fillStyle = ink.muted;
      ctx.font = '500 17px "Plus Jakarta Sans", sans-serif';
      drawSpacedText(ctx, label.toUpperCase(), colX, metaStartY, 3, 'left');
      ctx.fillStyle = ink.primary;
      ctx.font = '500 26px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(value, colX, metaStartY + 42);
    };

    drawMetaCol(marginX, 'Completed', formattedDate);
    if (visibility.showDuration && fields.duration.trim()) {
      drawMetaCol(marginX + 460, 'Duration', fields.duration.trim());
    }
    if (visibility.showDistinction && fields.distinction.trim()) {
      drawMetaCol(marginX + 940, 'Standing', fields.distinction.trim());
    }

    // Bottom signatories
    const sigY = 1420;
    if (uploadedSignature) {
      ctx.drawImage(uploadedSignature, marginX, sigY - 98, 250, 72);
    } else {
      drawCalligraphicSignature(ctx, marginX, sigY - 34, 240, ink.primary, fields.instructorName);
    }
    ctx.strokeStyle = ink.rule;
    ctx.beginPath();
    ctx.moveTo(marginX, sigY);
    ctx.lineTo(marginX + 380, sigY);
    ctx.stroke();
    ctx.fillStyle = ink.primary;
    ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(fields.instructorName || 'Instructor', marginX, sigY + 40);
    ctx.fillStyle = ink.muted;
    ctx.font = '400 19px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(fields.instructorTitle || 'Program Director', marginX, sigY + 72);

    if (visibility.showSecondarySignatory && fields.secondarySignatoryName.trim()) {
      const s2x = marginX + 520;
      drawCalligraphicSignature(ctx, s2x, sigY - 34, 220, ink.primary, fields.secondarySignatoryName);
      ctx.beginPath();
      ctx.moveTo(s2x, sigY);
      ctx.lineTo(s2x + 380, sigY);
      ctx.stroke();
      ctx.fillStyle = ink.primary;
      ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(fields.secondarySignatoryName, s2x, sigY + 40);
      ctx.fillStyle = ink.muted;
      ctx.font = '400 19px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(fields.secondarySignatoryTitle || 'Registrar', s2x, sigY + 72);
    }

    if (visibility.showSeal) {
      drawSeal(ctx, rightEdge - 92, sigY - 8, 88, ink.primary, ink.rule, year);
    }

    if (visibility.showCredentialId && fields.verificationDomain.trim()) {
      ctx.textAlign = 'right';
      ctx.fillStyle = ink.muted;
      ctx.font = '400 18px "JetBrains Mono", monospace';
      ctx.fillText(fields.verificationDomain.trim(), rightEdge, CANVAS_HEIGHT - 110);
    }
  } else {
    // Archival Seal — double frame formal layout
    ctx.strokeStyle = ink.primary;
    ctx.lineWidth = 3.5;
    ctx.strokeRect(72, 72, CANVAS_WIDTH - 144, CANVAS_HEIGHT - 144);
    ctx.strokeStyle = ink.rule;
    ctx.lineWidth = 2;
    ctx.strokeRect(102, 102, CANVAS_WIDTH - 204, CANVAS_HEIGHT - 204);

    // Subtle corner notches
    const notch = 26;
    const corners: [number, number, number, number][] = [
      [102, 102, 1, 1],
      [CANVAS_WIDTH - 102, 102, -1, 1],
      [102, CANVAS_HEIGHT - 102, 1, -1],
      [CANVAS_WIDTH - 102, CANVAS_HEIGHT - 102, -1, -1],
    ];
    ctx.strokeStyle = ink.primary;
    ctx.lineWidth = 2.5;
    corners.forEach(([cx, cy, dx, dy]) => {
      ctx.beginPath();
      ctx.moveTo(cx + dx * notch, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + dy * notch);
      ctx.stroke();
    });

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Crest emblem at top
    if (visibility.showSeal) {
      drawSeal(ctx, CANVAS_WIDTH / 2, 248, 72, ink.primary, ink.rule, year);
    }

    ctx.fillStyle = ink.primary;
    ctx.font = '600 46px "Cormorant Garamond", Georgia, serif';
    ctx.fillText((fields.organizationName || 'Academy').toUpperCase(), CANVAS_WIDTH / 2, 386);

    if (visibility.showOrganizationTagline && fields.organizationTagline.trim()) {
      ctx.fillStyle = ink.muted;
      ctx.font = 'italic 400 28px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(fields.organizationTagline, CANVAS_WIDTH / 2, 434);
    }

    ctx.fillStyle = ink.muted;
    ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
    drawSpacedText(ctx, (fields.eyebrowLabel || 'Certificate of Completion').toUpperCase(), CANVAS_WIDTH / 2, 526, 7, 'center');

    ctx.fillStyle = ink.primary;
    ctx.font = '500 76px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(fields.certificateTitle || 'Diploma of Completion', CANVAS_WIDTH / 2, 608);

    ctx.fillStyle = ink.muted;
    ctx.font = 'italic 400 32px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(fields.presentationLead || 'Be it known that', CANVAS_WIDTH / 2, 702);

    const recipient = fields.recipientName.trim() || 'Recipient Name';
    const recipientSize = recipient.length > 28 ? 92 : recipient.length > 20 ? 112 : 132;
    ctx.fillStyle = ink.primary;
    ctx.font = `600 ${recipientSize}px "Cormorant Garamond", Georgia, serif`;
    ctx.fillText(recipient, CANVAS_WIDTH / 2, 822);

    ctx.fillStyle = ink.muted;
    ctx.font = '400 27px "Plus Jakarta Sans", sans-serif';
    const statementLines = wrapText(ctx, fields.statement, 1340);
    statementLines.forEach((line, idx) => {
      ctx.fillText(line, CANVAS_WIDTH / 2, 938 + idx * 42);
    });

    const courseTop = 938 + statementLines.length * 42 + 48;
    ctx.fillStyle = ink.primary;
    ctx.font = 'italic 600 62px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(fields.courseTitle || 'Course Title', CANVAS_WIDTH / 2, courseTop);

    const metaParts = [formattedDate];
    if (visibility.showDuration && fields.duration.trim()) metaParts.push(fields.duration.trim());
    if (visibility.showDistinction && fields.distinction.trim()) metaParts.push(fields.distinction.trim());
    ctx.fillStyle = ink.muted;
    ctx.font = '500 23px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(metaParts.join('   ·   '), CANVAS_WIDTH / 2, courseTop + 76);

    const sigY = 1392;
    const leftX = 540;
    const rightX = CANVAS_WIDTH - 540;

    if (visibility.showSecondarySignatory && fields.secondarySignatoryName.trim()) {
      if (uploadedSignature) {
        ctx.drawImage(uploadedSignature, leftX - 125, sigY - 94, 250, 70);
      } else {
        drawCalligraphicSignature(ctx, leftX - 115, sigY - 32, 230, ink.primary, fields.instructorName);
      }
      ctx.strokeStyle = ink.rule;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(leftX - 200, sigY);
      ctx.lineTo(leftX + 200, sigY);
      ctx.stroke();
      ctx.fillStyle = ink.primary;
      ctx.font = '600 25px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(fields.instructorName || 'Instructor', leftX, sigY + 42);
      ctx.fillStyle = ink.muted;
      ctx.font = '400 19px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(fields.instructorTitle || 'Program Director', leftX, sigY + 72);

      drawCalligraphicSignature(ctx, rightX - 115, sigY - 32, 230, ink.primary, fields.secondarySignatoryName);
      ctx.beginPath();
      ctx.moveTo(rightX - 200, sigY);
      ctx.lineTo(rightX + 200, sigY);
      ctx.stroke();
      ctx.fillStyle = ink.primary;
      ctx.font = '600 25px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(fields.secondarySignatoryName, rightX, sigY + 42);
      ctx.fillStyle = ink.muted;
      ctx.font = '400 19px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(fields.secondarySignatoryTitle || 'Registrar', rightX, sigY + 72);
    } else {
      const centerX = CANVAS_WIDTH / 2;
      if (uploadedSignature) {
        ctx.drawImage(uploadedSignature, centerX - 125, sigY - 94, 250, 70);
      } else {
        drawCalligraphicSignature(ctx, centerX - 115, sigY - 32, 230, ink.primary, fields.instructorName);
      }
      ctx.strokeStyle = ink.rule;
      ctx.beginPath();
      ctx.moveTo(centerX - 220, sigY);
      ctx.lineTo(centerX + 220, sigY);
      ctx.stroke();
      ctx.fillStyle = ink.primary;
      ctx.font = '600 25px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(fields.instructorName || 'Instructor', centerX, sigY + 42);
      ctx.fillStyle = ink.muted;
      ctx.font = '400 19px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(fields.instructorTitle || 'Program Director', centerX, sigY + 72);
    }

    if (visibility.showCredentialId && fields.credentialId.trim()) {
      ctx.fillStyle = ink.muted;
      ctx.font = '400 18px "JetBrains Mono", monospace';
      const footerLine = fields.verificationDomain.trim()
        ? `${fields.credentialId}   ·   ${fields.verificationDomain.trim()}`
        : fields.credentialId;
      ctx.fillText(footerLine, CANVAS_WIDTH / 2, CANVAS_HEIGHT - 148);
    }
  }

  return canvas;
}

export async function renderCertificateToPngBase64(
  draft: CertificateDraft,
): Promise<{ base64: string; filename: string }> {
  const canvas = await renderCertificateToCanvas(draft);
  const dataUrl = canvas.toDataURL('image/png');
  const commaIndex = dataUrl.indexOf(',');
  const base64 = commaIndex >= 0 ? dataUrl.slice(commaIndex + 1) : dataUrl;
  const filename = `${sanitizeFilename(draft.fields.recipientName)}-${sanitizeFilename(draft.fields.courseTitle)}.png`;
  return { base64, filename };
}

export async function downloadCertificatePng(draft: CertificateDraft): Promise<void> {
  const canvas = await renderCertificateToCanvas(draft);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Could not encode PNG image.');

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${sanitizeFilename(draft.fields.recipientName)}-${sanitizeFilename(draft.fields.courseTitle)}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadTextFile(content: string, filename: string, mimeType = 'text/csv;charset=utf-8'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
