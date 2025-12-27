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
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - 2 * margin;
  const maxY = pageHeight - 20;

  const checkPageBreak = (requiredSpace: number) => {
    if (yPosition + requiredSpace > maxY) {
      doc.addPage();
      yPosition = 20;
      return true;
    }
    return false;
  };

  const addWrappedText = (text: string, x: number, fontSize: number, maxWidth: number, lineHeight: number = 5) => {
    doc.setFontSize(fontSize);
    const lines = doc.splitTextToSize(text, maxWidth);
    
    lines.forEach((line: string, idx: number) => {
      if (idx > 0) checkPageBreak(lineHeight);
      doc.text(line, x, yPosition);
      yPosition += lineHeight;
    });
    
    return lines.length;
  };

  // Title
  doc.setFontSize(24);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 0, 0);
  doc.text('Security Vulnerability Report', margin, yPosition);
  yPosition += 10;

  // Divider line
  doc.setDrawColor(100, 100, 100);
  doc.setLineWidth(0.5);
  doc.line(margin, yPosition, pageWidth - margin, yPosition);
  yPosition += 10;

  // Metadata section
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  
  doc.text('Target URL:', margin, yPosition);
  doc.setFont('helvetica', 'normal');
  doc.text(scanResult.targetUrl, margin + 28, yPosition);
  yPosition += 6;
  
  doc.setFont('helvetica', 'bold');
  doc.text('Scan Date:', margin, yPosition);
  doc.setFont('helvetica', 'normal');
  doc.text(scanResult.startTime.toLocaleString(), margin + 28, yPosition);
  yPosition += 6;
  
  doc.setFont('helvetica', 'bold');
  doc.text('Duration:', margin, yPosition);
  doc.setFont('helvetica', 'normal');
  doc.text(`${(scanResult.duration / 1000).toFixed(2)}s`, margin + 28, yPosition);
  yPosition += 6;
  
  doc.setFont('helvetica', 'bold');
  doc.text('Total Vulnerabilities:', margin, yPosition);
  doc.setFont('helvetica', 'normal');
  doc.text(String(scanResult.summary.totalVulnerabilities), margin + 50, yPosition);
  yPosition += 8;

  // Risk Score with colored box
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Risk Score:', margin, yPosition);
  
  const [riskR, riskG, riskB] = getRiskScoreColor(scanResult.summary.riskScore);
  doc.setFillColor(riskR, riskG, riskB);
  doc.roundedRect(margin + 30, yPosition - 4.5, 32, 8, 1.5, 1.5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.text(`${scanResult.summary.riskScore}/100`, margin + 33, yPosition + 1);
  doc.setTextColor(0, 0, 0);
  yPosition += 12;

  // Vulnerability Summary
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Vulnerability Summary:', margin, yPosition);
  yPosition += 8;
  
  // Display summary in clean 2x2 grid
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  
  const col1X = margin + 5;
  const col2X = margin + 90;
  const rowHeight = 6;
  
  // Row 1
  doc.text(`Critical: ${scanResult.summary.criticalCount}`, col1X, yPosition);
  doc.text(`High: ${scanResult.summary.highCount}`, col2X, yPosition);
  yPosition += rowHeight;
  
  // Row 2
  doc.text(`Medium: ${scanResult.summary.mediumCount}`, col1X, yPosition);
  doc.text(`Low: ${scanResult.summary.lowCount}`, col2X, yPosition);
  yPosition += 10;

  // Risk Score Explanation Box
  doc.setFillColor(239, 246, 255); // Light blue background
  doc.setDrawColor(191, 219, 254); // Blue border
  doc.setLineWidth(0.5);
  const boxStartY = yPosition;
  
  // Header
  doc.rect(margin, yPosition, contentWidth, 8, 'FD');
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 58, 138); // Dark blue text
  doc.text('What is the Risk Score?', margin + 3, yPosition + 5.5);
  yPosition += 8;
  
  // Content background
  doc.setFillColor(255, 255, 255);
  doc.rect(margin, yPosition, contentWidth, 52, 'FD');
  yPosition += 5;
  
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(30, 64, 175); // Blue text
  
  const explanationText = 'The Risk Score is a custom metric specific to this website that represents the overall security threat level based on the vulnerabilities found. It\'s calculated on a scale of 0-100 as follows:';
  const expLines = doc.splitTextToSize(explanationText, contentWidth - 6);
  expLines.forEach((line: string) => {
    doc.text(line, margin + 3, yPosition);
    yPosition += 4;
  });
  yPosition += 2;
  
  // Formula box
  doc.setFillColor(239, 246, 255);
  doc.setDrawColor(191, 219, 254);
  doc.roundedRect(margin + 3, yPosition, contentWidth - 6, 12, 1, 1, 'FD');
  doc.setFont('courier', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  doc.text('Score = (Critical x 10 + High x 5 + Medium x 2 + Low x 1) x 2', margin + 6, yPosition + 4);
  doc.text('Capped at maximum 100', margin + 6, yPosition + 9);
  yPosition += 14;
  
  // Score breakdown
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(30, 64, 175);
  doc.text('Your Score Breakdown:', margin + 3, yPosition);
  yPosition += 5;
  
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  const critical = scanResult.summary.criticalCount;
  const high = scanResult.summary.highCount;
  const medium = scanResult.summary.mediumCount;
  const low = scanResult.summary.lowCount;
  const subtotal = critical * 10 + high * 5 + medium * 2 + low * 1;
  
  doc.text(`Critical: ${critical} x 10 = ${critical * 10}`, margin + 6, yPosition);
  yPosition += 4;
  doc.text(`High: ${high} x 5 = ${high * 5}`, margin + 6, yPosition);
  yPosition += 4;
  doc.text(`Medium: ${medium} x 2 = ${medium * 2}`, margin + 6, yPosition);
  yPosition += 4;
  doc.text(`Low: ${low} x 1 = ${low * 1}`, margin + 6, yPosition);
  yPosition += 5;
  
  doc.setFont('helvetica', 'bold');
  doc.text(`Total: ${subtotal} x 2 = ${scanResult.summary.riskScore}/100`, margin + 6, yPosition);
  yPosition += 15;

  // Divider before vulnerabilities
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.3);
  doc.line(margin, yPosition, pageWidth - margin, yPosition);
  yPosition += 10;

  // Detailed Vulnerabilities
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 0, 0);
  doc.text('Detailed Vulnerabilities:', margin, yPosition);
  yPosition += 10;

  // Process each vulnerability
  scanResult.vulnerabilities.forEach((vuln, i) => {
    checkPageBreak(40);

    // Vulnerability header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    
    const [r, g, b] = getSeverityColor(vuln.severity);
    
    // Draw severity badge
    doc.setFillColor(r, g, b);
    doc.roundedRect(margin, yPosition - 4, 20, 6.5, 1, 1, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8);
    const severityLabel = vuln.severity === 'Critical' ? 'CRIT' : 
                          vuln.severity === 'Medium' ? 'MED' : vuln.severity.substring(0, 4).toUpperCase();
    doc.text(severityLabel, margin + 2, yPosition);
    
    // Title
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(11);
    const titleText = `${i + 1}. ${vuln.title}`;
    addWrappedText(titleText, margin + 23, 11, contentWidth - 23, 6);
    yPosition += 2;

    // Type and CWE
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(80, 80, 80);
    let typeInfo = `Type: ${vuln.type}`;
    if (vuln.cwe) typeInfo += ` | CWE: ${vuln.cwe}`;
    doc.text(typeInfo, margin, yPosition);
    yPosition += 7;

    // Description
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);
    if (vuln.description) {
      addWrappedText(vuln.description, margin, 9, contentWidth, 4.5);
      yPosition += 3;
    }

    // Location section
    checkPageBreak(20);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('Location:', margin, yPosition);
    yPosition += 5;
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(60, 60, 60);
    
    doc.text('URL:', margin + 3, yPosition);
    addWrappedText(vuln.location.url, margin + 13, 8, contentWidth - 13, 4);
    
    if (vuln.location.method) {
      doc.text('Method:', margin + 3, yPosition);
      doc.text(vuln.location.method, margin + 18, yPosition);
      yPosition += 4;
    }
    
    if (vuln.location.parameter && vuln.location.parameter !== 'N/A') {
      doc.text('Parameter:', margin + 3, yPosition);
      addWrappedText(vuln.location.parameter, margin + 22, 8, contentWidth - 22, 4);
    }
    yPosition += 3;

    // Impact section
    checkPageBreak(15);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);
    doc.text('Impact:', margin, yPosition);
    yPosition += 5;
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(60, 60, 60);
    if (vuln.impact) {
      addWrappedText(vuln.impact, margin + 3, 8, contentWidth - 3, 4);
      yPosition += 2;
    }

    // Exploitation section
    checkPageBreak(15);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);
    doc.text('How to Exploit:', margin, yPosition);
    yPosition += 5;
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(60, 60, 60);
    if (vuln.exploitation) {
      addWrappedText(vuln.exploitation, margin + 3, 8, contentWidth - 3, 4);
      yPosition += 2;
    }

    // Remediation section
    checkPageBreak(15);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);
    doc.text('Remediation:', margin, yPosition);
    yPosition += 5;
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(60, 60, 60);
    
    if (vuln.remediation?.summary) {
      doc.setFont('helvetica', 'bold');
      doc.text('Summary:', margin + 3, yPosition);
      doc.setFont('helvetica', 'normal');
      yPosition += 4;
      addWrappedText(vuln.remediation.summary, margin + 6, 8, contentWidth - 6, 4);
    }
    
    if (vuln.remediation?.steps && vuln.remediation.steps.length > 0) {
      checkPageBreak(10);
      doc.setFont('helvetica', 'bold');
      doc.text('Steps:', margin + 3, yPosition);
      yPosition += 4;
      
      doc.setFont('helvetica', 'normal');
      vuln.remediation.steps.forEach((step, idx) => {
        checkPageBreak(8);
        const stepText = `${idx + 1}. ${step}`;
        addWrappedText(stepText, margin + 6, 8, contentWidth - 6, 4);
      });
    }
    yPosition += 2;

    // Evidence section
    if (vuln.evidence && (vuln.evidence.payload || vuln.evidence.request)) {
      checkPageBreak(15);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(0, 0, 0);
      doc.text('Evidence:', margin, yPosition);
      yPosition += 5;
      
      doc.setFont('courier', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(40, 40, 40);
      
      if (vuln.evidence.payload) {
        const payloadLines = doc.splitTextToSize(`Payload: ${vuln.evidence.payload}`, contentWidth - 6);
        const boxHeight = payloadLines.length * 3 + 2;
        
        checkPageBreak(boxHeight + 5);
        doc.setFillColor(245, 245, 245);
        doc.rect(margin + 3, yPosition - 2, contentWidth - 6, boxHeight, 'F');
        
        payloadLines.forEach((line: string) => {
          doc.text(line, margin + 5, yPosition);
          yPosition += 3;
        });
        yPosition += 3;
      }
      
      if (vuln.evidence.request) {
        const reqLines = doc.splitTextToSize(`Request: ${vuln.evidence.request}`, contentWidth - 6);
        const boxHeight = reqLines.length * 3 + 2;
        
        checkPageBreak(boxHeight + 5);
        doc.setFillColor(245, 245, 245);
        doc.rect(margin + 3, yPosition - 2, contentWidth - 6, boxHeight, 'F');
        
        reqLines.forEach((line: string) => {
          doc.text(line, margin + 5, yPosition);
          yPosition += 3;
        });
        yPosition += 3;
      }
    }

    // Separator between vulnerabilities
    yPosition += 5;
    checkPageBreak(3);
    doc.setDrawColor(220, 220, 220);
    doc.setLineWidth(0.3);
    doc.line(margin, yPosition, pageWidth - margin, yPosition);
    yPosition += 8;
  });

  return Buffer.from(doc.output('arraybuffer'));
}

function getRiskScoreColor(score: number): [number, number, number] {
  if (score >= 80) return [220, 38, 38];
  if (score >= 60) return [234, 88, 12];
  if (score >= 40) return [245, 158, 11];
  return [59, 130, 246];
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