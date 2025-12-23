import { ScanResult, Vulnerability } from './types';
import jsPDF from 'jspdf';

export function generateReport(vulnerabilities: Vulnerability[], metadata: any): ScanResult {
  const summary = {
    totalVulnerabilities: vulnerabilities.length,
    criticalCount: vulnerabilities.filter(v => v.severity === 'Critical').length,
    highCount: vulnerabilities.filter(v => v.severity === 'High').length,
    mediumCount: vulnerabilities.filter(v => v.severity === 'Medium').length,
    lowCount: vulnerabilities.filter(v => v.severity === 'Low').length,
    riskScore: calculateRiskScore(vulnerabilities),
  };

  return {
    scanId: metadata.scanId,
    targetUrl: metadata.targetUrl,
    startTime: metadata.startTime,
    endTime: new Date(),
    duration: Date.now() - metadata.startTime.getTime(),
    summary,
    vulnerabilities: vulnerabilities.sort((a, b) => {
      const severityOrder = { Critical: 0, High: 1, Medium: 2, Low: 3 };
      return severityOrder[a.severity] - severityOrder[b.severity];
    }),
    metadata: {
      pagesScraped: 1,
      formsFound: metadata.formsFound || 0,
      inputsFound: metadata.inputsFound || 0,
      testsPerformed: metadata.testsPerformed || 0,
    },
  };
}

function calculateRiskScore(vulnerabilities: Vulnerability[]): number {
  const weights = { Critical: 10, High: 5, Medium: 2, Low: 1 };
  const total = vulnerabilities.reduce((sum, v) => sum + weights[v.severity], 0);
  return Math.min(100, total * 2);
}

export function generatePDF(scanResult: ScanResult): Buffer {
  const doc = new jsPDF();
  let yPosition = 20;

  // Title
  doc.setFontSize(20);
  doc.text('Security Vulnerability Report', 20, yPosition);
  yPosition += 15;

  // Summary
  doc.setFontSize(12);
  doc.text(`Target: ${scanResult.targetUrl}`, 20, yPosition);
  yPosition += 8;
  doc.text(`Scan Date: ${scanResult.startTime.toLocaleString()}`, 20, yPosition);
  yPosition += 8;
  doc.text(`Duration: ${(scanResult.duration / 1000).toFixed(2)}s`, 20, yPosition);
  yPosition += 8;
  doc.text(`Risk Score: ${scanResult.summary.riskScore}/100`, 20, yPosition);
  yPosition += 15;

  // Vulnerability counts
  doc.setFontSize(14);
  doc.text('Summary', 20, yPosition);
  yPosition += 10;
  doc.setFontSize(11);
  doc.text(`Critical: ${scanResult.summary.criticalCount}`, 20, yPosition);
  yPosition += 7;
  doc.text(`High: ${scanResult.summary.highCount}`, 20, yPosition);
  yPosition += 7;
  doc.text(`Medium: ${scanResult.summary.mediumCount}`, 20, yPosition);
  yPosition += 7;
  doc.text(`Low: ${scanResult.summary.lowCount}`, 20, yPosition);
  yPosition += 15;

  // Vulnerabilities
  doc.setFontSize(14);
  doc.text('Vulnerabilities', 20, yPosition);
  yPosition += 10;

  for (const vuln of scanResult.vulnerabilities.slice(0, 10)) {
    if (yPosition > 270) {
      doc.addPage();
      yPosition = 20;
    }

    doc.setFontSize(12);
    doc.setTextColor(getSeverityColor(vuln.severity));
    doc.text(`[${vuln.severity}] ${vuln.title}`, 20, yPosition);
    doc.setTextColor(0, 0, 0);
    yPosition += 8;

    doc.setFontSize(10);
    const descLines = doc.splitTextToSize(vuln.description, 170);
    doc.text(descLines, 20, yPosition);
    yPosition += descLines.length * 5 + 10;
  }

  return Buffer.from(doc.output('arraybuffer'));
}

function getSeverityColor(severity: string): [number, number, number] {
  switch (severity) {
    case 'Critical': return [220, 38, 38];
    case 'High': return [234, 88, 12];
    case 'Medium': return [245, 158, 11];
    case 'Low': return [59, 130, 246];
    default: return [0, 0, 0];
  }
}

