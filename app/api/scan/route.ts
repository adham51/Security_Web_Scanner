export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import scrapeWebsite from '@/lib/scraper';
import analyzeWithAI from '@/lib/ai-analyzer';
import { performActiveTesting } from '@/lib/active-scanner';
import { generateReport } from '@/lib/report-generator';
import { saveScan } from '@/lib/database';
import { Vulnerability } from '@/lib/types';

// Store scan progress in memory (in production, use Redis)
const scanProgress = new Map<string, { stage: string; message: string; progress: number }>();

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json();

    if (!url || !isValidUrl(url)) {
      return NextResponse.json({ error: 'Invalid URL' }, { status: 400 });
    }

    const scanId = `scan-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const startTime = new Date();

    console.log(`Starting scan ${scanId} for URL: ${url}`);

    // Start scanning in background
    performScan(scanId, url, startTime).catch(console.error);

    return NextResponse.json({ scanId, status: 'started' });

  } catch (error) {
    console.error('Scan API error:', error);
    return NextResponse.json({ error: 'Failed to start scan' }, { status: 500 });
  }
}

async function performScan(scanId: string, url: string, startTime: Date) {
  const allVulnerabilities: Vulnerability[] = [];
  let metadata = {
    scanId,
    targetUrl: url,
    startTime,
    formsFound: 0,
    inputsFound: 0,
    testsPerformed: 0,
  };

  try {
    // Stage 1: Scraping
    console.log(`[${scanId}] Stage 1: Starting scraping...`);
    updateProgress(scanId, 'scraping', 'Scraping website...', 10);
    
    const scrapedData = await scrapeWebsite(url);
    
    console.log(`[${scanId}] Scraping complete:`, {
      htmlLength: scrapedData.html?.length || 0,
      forms: scrapedData.forms.length,
      scripts: scrapedData.scripts.length,
      links: scrapedData.links.length,
    });
    
    metadata.formsFound = scrapedData.forms.length;
    metadata.inputsFound = scrapedData.forms.reduce(
      (sum: number, form: (typeof scrapedData.forms)[number]) => sum + form.inputs.length,
      0
    );

    // Stage 2: AI Analysis
    console.log(`[${scanId}] Stage 2: Starting AI analysis...`);
    updateProgress(scanId, 'ai-analysis', 'Analyzing code with AI...', 40);
    
    const aiVulns = await analyzeWithAI(scrapedData, url);
    console.log(`[${scanId}] AI analysis found ${aiVulns.length} vulnerabilities`);
    
    allVulnerabilities.push(...aiVulns);

    // Stage 3: Active Testing
    console.log(`[${scanId}] Stage 3: Starting active testing...`);
    updateProgress(scanId, 'active-testing', 'Testing for vulnerabilities...', 70);
    
    const activeVulns = await performActiveTesting(scrapedData, url);
    console.log(`[${scanId}] Active testing found ${activeVulns.length} vulnerabilities`);
    
    allVulnerabilities.push(...activeVulns);
    
    metadata.testsPerformed = scrapedData.forms.length * 10; // Approximate

    // Stage 4: Generate Report
    console.log(`[${scanId}] Stage 4: Generating report...`);
    updateProgress(scanId, 'complete', 'Generating report...', 95);
    
    const report = generateReport(allVulnerabilities, metadata);

    // Save to database
    console.log(`[${scanId}] Saving scan results...`);
    await saveScan(report);

    console.log(`[${scanId}] Scan complete! Total vulnerabilities: ${allVulnerabilities.length}`);
    updateProgress(scanId, 'complete', 'Scan complete!', 100);

  } catch (error) {
    console.error(`[${scanId}] Scan error:`, error);
    updateProgress(scanId, 'error', `Error: ${error}`, 0);
  }
}

function updateProgress(scanId: string, stage: string, message: string, progress: number) {
  scanProgress.set(scanId, { stage, message, progress });
  console.log(`[${scanId}] Progress: ${progress}% - ${stage} - ${message}`);
}

function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

export async function GET(request: NextRequest) {
  const scanId = request.nextUrl.searchParams.get('scanId');
  
  if (!scanId) {
    return NextResponse.json({ error: 'Missing scanId' }, { status: 400 });
  }

  const progress = scanProgress.get(scanId);
  
  if (!progress) {
    return NextResponse.json({ error: 'Scan not found' }, { status: 404 });
  }

  return NextResponse.json(progress);
}