import { NextRequest, NextResponse } from 'next/server';
import { scrapeWebsite } from '@/lib/scraper';
import { analyzeWithAI } from '@/lib/ai-analyzer';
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
    updateProgress(scanId, 'scraping', 'Scraping website...', 10);
    const scrapedData = await scrapeWebsite(url);
    
    metadata.formsFound = scrapedData.forms.length;
    metadata.inputsFound = scrapedData.forms.reduce((sum, f) => sum + f.inputs.length, 0);

    // Stage 2: AI Analysis
    updateProgress(scanId, 'ai-analysis', 'Analyzing code with AI...', 40);
    const aiVulns = await analyzeWithAI(scrapedData, url);
    allVulnerabilities.push(...aiVulns);

    // Stage 3: Active Testing
    updateProgress(scanId, 'active-testing', 'Testing for vulnerabilities...', 70);
    const activeVulns = await performActiveTesting(scrapedData, url);
    allVulnerabilities.push(...activeVulns);
    
    metadata.testsPerformed = scrapedData.forms.length * 10; // Approximate

    // Stage 4: Generate Report
    updateProgress(scanId, 'complete', 'Generating report...', 95);
    const report = generateReport(allVulnerabilities, metadata);

    // Save to database
    saveScan(report);

    updateProgress(scanId, 'complete', 'Scan complete!', 100);

  } catch (error) {
    console.error('Scan error:', error);
    updateProgress(scanId, 'error', `Error: ${error}`, 0);
  }
}

function updateProgress(scanId: string, stage: string, message: string, progress: number) {
  scanProgress.set(scanId, { stage, message, progress });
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

