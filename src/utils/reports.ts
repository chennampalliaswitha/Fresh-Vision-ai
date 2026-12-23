import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import JSZip from 'jszip';
import { InspectionResult, PythonArtifact } from '../types';

/** Neutralize CSV formula injection (Excel/Sheets) and follow RFC 4180 quoting */
export function escapeCsvCell(value: string | number | boolean | undefined | null): string {
  const raw = String(value ?? '');
  const trimmed = raw.replace(/\r?\n/g, ' ');
  const neutralized = /^[=+\-@\t\r]/.test(trimmed) ? `'${trimmed}` : trimmed;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function buildCsvString(records: InspectionResult[]): string {
  const headers = [
    'Inspection ID',
    'Timestamp (UTC)',
    'File Name',
    'Produce Type',
    'Predicted Class',
    'Freshness Verdict',
    'Confidence (%)',
    'Fresh Probability (%)',
    'Rotten Probability (%)',
    'Quality Score (/100)',
    'Shelf Life Estimate',
    'Recommended Action',
    'Visual Indicators',
    'Processing Time (ms)',
    'Model Engine',
  ];

  const rows = records.map((r) =>
    [
      r.id,
      r.timestamp,
      r.fileName,
      r.produceType,
      r.predictedClass,
      r.freshness,
      r.confidence.toFixed(1),
      r.freshProbability.toFixed(1),
      r.rottenProbability.toFixed(1),
      r.qualityScore,
      r.shelfLifeEstimate,
      r.recommendedAction,
      r.visualIndicators.join('; '),
      r.processingTimeMs,
      r.modelEngine,
    ].map(escapeCsvCell)
  );

  return [headers.map(escapeCsvCell).join(','), ...rows.map((row) => row.join(','))].join('\n');
}

export function downloadCsvReport(records: InspectionResult[], fileName?: string): void {
  const csv = buildCsvString(records);
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download =
    fileName ??
    (records.length === 1
      ? `freshvision-${records[0].id}.csv`
      : `freshvision-batch-${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadSinglePdfReport(
  record: InspectionResult,
  gradCamDataUrl?: string
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header band
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('FreshVision AI — Quality Inspection Report', 14, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(203, 213, 225);
  doc.text(`Inspection ID: ${record.id}   |   Timestamp: ${new Date(record.timestamp).toUTCString()}`, 14, 19);

  // Verdict bar
  const isFresh = record.freshness === 'Fresh';
  doc.setFillColor(isFresh ? 240 : 254, isFresh ? 253 : 242, isFresh ? 244 : 242);
  doc.setDrawColor(isFresh ? 21 : 185, isFresh ? 128 : 28, isFresh ? 61 : 28);
  doc.roundedRect(14, 32, pageWidth - 28, 18, 2, 2, 'FD');

  doc.setTextColor(isFresh ? 21 : 185, isFresh ? 128 : 28, isFresh ? 61 : 28);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(`Verdict: ${record.predictedClass.toUpperCase()}`, 19, 41);

  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Confidence: ${record.confidence.toFixed(1)}%   |   Quality Score: ${record.qualityScore}/100   |   Fresh/Rotten Split: ${record.freshProbability.toFixed(1)}% / ${record.rottenProbability.toFixed(1)}%`,
    19,
    47
  );

  // Images side by side (Original + Grad-CAM)
  let nextY = 58;
  try {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text('Original Inspection Image', 14, nextY);
    doc.text('Grad-CAM Attention Explanation', pageWidth / 2 + 4, nextY);

    if (record.imageDataUrl) {
      doc.addImage(record.imageDataUrl, 'JPEG', 14, nextY + 3, 86, 64, undefined, 'FAST');
    }
    if (gradCamDataUrl) {
      doc.addImage(gradCamDataUrl, 'PNG', pageWidth / 2 + 4, nextY + 3, 86, 64, undefined, 'FAST');
    }
    nextY += 74;
  } catch {
    nextY += 6;
  }

  // Summary metadata table
  autoTable(doc, {
    startY: nextY,
    head: [['Inspection Field', 'Recorded Value']],
    body: [
      ['Source File', record.fileName],
      ['Produce Type', record.produceType],
      ['Freshness Classification', record.freshness],
      ['Confidence Score', `${record.confidence.toFixed(1)}%`],
      ['Quality Index', `${record.qualityScore} / 100`],
      ['Estimated Shelf Life', record.shelfLifeEstimate],
      ['Recommended Action', record.recommendedAction],
      ['Inference Latency', `${record.processingTimeMs} ms`],
      ['Model Engine', record.modelEngine],
    ],
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 8.8, textColor: [30, 41, 59] },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 55 } },
    margin: { left: 14, right: 14 },
  });

  const afterMetaY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? nextY + 60;

  // Top candidates table
  if (record.topCandidates.length > 0) {
    autoTable(doc, {
      startY: afterMetaY + 7,
      head: [['Rank', 'Candidate Class', 'Freshness Label', 'Probability (%)']],
      body: record.topCandidates.map((c, idx) => [
        String(idx + 1),
        c.className,
        c.freshness,
        `${c.probability.toFixed(1)}%`,
      ]),
      theme: 'striped',
      headStyles: { fillColor: [15, 118, 110], textColor: 255, fontSize: 9 },
      bodyStyles: { fontSize: 8.6, textColor: [30, 41, 59] },
      margin: { left: 14, right: 14 },
    });
  }

  const afterCandY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? afterMetaY + 40;

  // Explainability & visual cues
  if (afterCandY < 245) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text('Explainable AI Summary & Visual Indicators', 14, afterCandY + 9);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(51, 65, 85);
    const wrappedExp = doc.splitTextToSize(record.explanation, pageWidth - 28);
    doc.text(wrappedExp, 14, afterCandY + 15);

    let bulletY = afterCandY + 15 + wrappedExp.length * 4.2 + 3;
    record.visualIndicators.forEach((cue) => {
      if (bulletY < 276) {
        doc.text(`• ${cue}`, 16, bulletY);
        bulletY += 4.5;
      }
    });
  }

  // Footer governance note
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Advisory note: Automated visual screening supplements—and does not replace—food safety microbiology or certified human quality assurance.',
    14,
    288
  );

  doc.save(`freshvision-report-${record.id}.pdf`);
}

export function downloadBatchPdfReport(records: InspectionResult[]): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 22, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('FreshVision AI — Batch Quality Inspection Log', 14, 11);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  const freshCount = records.filter((r) => r.freshness === 'Fresh').length;
  const rottenCount = records.length - freshCount;
  doc.text(
    `Generated: ${new Date().toUTCString()}   |   Total Samples: ${records.length}   |   Fresh: ${freshCount}   |   Rotten: ${rottenCount}`,
    14,
    17
  );

  autoTable(doc, {
    startY: 28,
    head: [
      [
        'ID',
        'Time (Local)',
        'File',
        'Class',
        'Verdict',
        'Confidence',
        'Quality',
        'Shelf Life',
        'Recommended Action',
      ],
    ],
    body: records.map((r) => [
      r.id,
      new Date(r.timestamp).toLocaleString(),
      r.fileName,
      r.predictedClass,
      r.freshness,
      `${r.confidence.toFixed(1)}%`,
      `${r.qualityScore}/100`,
      r.shelfLifeEstimate,
      r.recommendedAction,
    ]),
    theme: 'grid',
    headStyles: { fillColor: [15, 118, 110], textColor: 255, fontSize: 8.2 },
    bodyStyles: { fontSize: 7.8, textColor: [30, 41, 59] },
    margin: { left: 12, right: 12 },
  });

  doc.save(`freshvision-batch-report-${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function downloadTextFile(fileName: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function downloadPythonProjectZip(artifacts: PythonArtifact[]): Promise<void> {
  const zip = new JSZip();
  artifacts.forEach((art) => {
    zip.file(art.fileName, art.code);
  });
  zip.file(
    'README.md',
    `# FreshVision AI — EfficientNet-B0 & Flask Reference Package\n\nGenerated from the FreshVision AI 5-Stage Curriculum Workbench.\n\n## Setup\n\`\`\`bash\npip install -r requirements.txt\npython train_efficientnet.py\npython app.py\n\`\`\`\n`
  );
  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'freshvision-ai-efficientnet-flask.zip';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
