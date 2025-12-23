export interface ScanRequest {
  url: string;
  scanId: string;
}

export interface ScanProgress {
  stage: 'scraping' | 'ai-analysis' | 'active-testing' | 'complete' | 'error';
  message: string;
  progress: number; // 0-100
}

export interface Vulnerability {
  id: string;
  type: 'XSS' | 'SQL_INJECTION' | 'EXPOSED_SECRET' | 'MISSING_HEADER' | 'OTHER';
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  title: string;
  description: string;
  location: {
    url: string;
    method?: string;
    parameter?: string;
    lineNumber?: number;
    code?: string;
  };
  evidence: {
    payload?: string;
    request?: string;
    response?: string;
    foundIn?: string;
  };
  impact: string;
  exploitation: string;
  remediation: {
    summary: string;
    steps: string[];
    codeExample?: string;
  };
  references: string[];
  cvss?: number;
  cwe?: string;
}

export interface ScanResult {
  scanId: string;
  targetUrl: string;
  startTime: Date;
  endTime: Date;
  duration: number; // milliseconds
  summary: {
    totalVulnerabilities: number;
    criticalCount: number;
    highCount: number;
    mediumCount: number;
    lowCount: number;
    riskScore: number; // 0-100
  };
  vulnerabilities: Vulnerability[];
  metadata: {
    pagesScraped: number;
    formsFound: number;
    inputsFound: number;
    testsPerformed: number;
  };
}

export interface ScrapedData {
  html: string;
  scripts: Array<{ src?: string; content: string; inline: boolean }>;
  forms: Array<{
    action: string;
    method: string;
    inputs: Array<{ name: string; type: string; value?: string }>;
  }>;
  links: string[];
  cookies: Array<{ name: string; value: string; secure: boolean; httpOnly: boolean }>;
  headers: Record<string, string>;
  apiEndpoints: string[];
}

