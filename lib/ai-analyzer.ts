import OpenAI from 'openai';
import { ScrapedData, Vulnerability } from './types';
import { SECRET_PATTERNS } from './payloads';

// Lazily initialize client so missing env vars throw a clear error at runtime, not import time.
let client: OpenAI | null = null;
function getClient() {
  if (client) return client;
  const apiKey = process.env.OPENROUTER_API_KEY || process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error('Missing API key: set OPENROUTER_API_KEY (preferred) or OPENAI_API_KEY in .env');
  }
  client = new OpenAI({
    baseURL: 'https://openrouter.ai/api/v1',
    apiKey,
  });
  return client;
}

export async function analyzeWithAI(
  scrapedData: ScrapedData,
  targetUrl: string
): Promise<Vulnerability[]> {
  const vulnerabilities: Vulnerability[] = [];

  // 1. Analyze JavaScript for secrets (fast, no AI needed)
  vulnerabilities.push(...findExposedSecrets(scrapedData));

  // 2. AI analysis of code patterns
  const aiVulns = await performAIAnalysis(scrapedData, targetUrl);
  vulnerabilities.push(...aiVulns);

  // 3. Check security headers
  vulnerabilities.push(...checkSecurityHeaders(scrapedData));

  return vulnerabilities;
}

function findExposedSecrets(scrapedData: ScrapedData): Vulnerability[] {
  const vulnerabilities: Vulnerability[] = [];
  const allCode = scrapedData.scripts.map(s => s.content).join('\n');

  for (const { pattern, type } of SECRET_PATTERNS) {
    const matches = allCode.matchAll(pattern);
    
    for (const match of matches) {
      const secret = match[1] || match[0];
      
      vulnerabilities.push({
        id: `secret-${Date.now()}-${Math.random()}`,
        type: 'EXPOSED_SECRET',
        severity: 'Critical',
        title: `Exposed ${type} in JavaScript`,
        description: `A ${type} was found hardcoded in client-side JavaScript code. This allows anyone to view and potentially abuse these credentials.`,
        location: {
          url: scrapedData.scripts.find(s => s.content.includes(secret))?.src || 'inline script',
          code: match[0],
        },
        evidence: {
          foundIn: 'JavaScript code',
          payload: `Found: ${secret.substring(0, 20)}...`,
        },
        impact: 'An attacker can extract and use these credentials to access protected resources, potentially leading to data breaches, unauthorized access, or service abuse.',
        exploitation: '1. View page source or inspect Network tab\n2. Search for the exposed credential\n3. Use the credential to access protected resources',
        remediation: {
          summary: 'Never store secrets in client-side code',
          steps: [
            'Move all API keys and secrets to server-side environment variables',
            'Use backend API routes to make authenticated requests',
            'Implement proper authentication and authorization',
            'Rotate the exposed credentials immediately',
            'Use secret management services (AWS Secrets Manager, HashiCorp Vault)',
          ],
          codeExample: `// Bad ❌
const API_KEY = 'sk-1234567890';

// Good ✅
// Server-side only
const API_KEY = process.env.API_KEY;

// Client makes requests to your API
fetch('/api/protected-endpoint')`,
        },
        references: [
          'https://owasp.org/www-community/vulnerabilities/Use_of_hard-coded_password',
          'https://cwe.mitre.org/data/definitions/798.html',
        ],
        cwe: 'CWE-798',
      });
    }
  }

  return vulnerabilities;
}

async function performAIAnalysis(
  scrapedData: ScrapedData,
  targetUrl: string
): Promise<Vulnerability[]> {
  const codeToAnalyze = {
    html: scrapedData.html.substring(0, 10000), // Limit size
    scripts: scrapedData.scripts.slice(0, 5).map(s => s.content.substring(0, 5000)),
    forms: scrapedData.forms,
  };

  const prompt = `You are a web security expert analyzing code for vulnerabilities.

Target URL: ${targetUrl}

HTML Sample:
${codeToAnalyze.html}

JavaScript Code:
${codeToAnalyze.scripts.join('\n---\n')}

Forms Found:
${JSON.stringify(codeToAnalyze.forms, null, 2)}

Analyze this code for:
1. Cross-Site Scripting (XSS) vulnerabilities - Look for unsanitized user input, innerHTML usage, eval(), etc.
2. SQL Injection risks - Identify forms that might interact with databases
3. Insecure configurations - CORS issues, exposed debug info, etc.
4. Other OWASP Top 10 vulnerabilities

For each vulnerability found, provide a JSON object with:
- type: vulnerability type
- severity: Critical/High/Medium/Low
- title: short title
- description: detailed explanation
- location: where in the code
- impact: what an attacker can do
- exploitation: how to exploit it
- remediation: how to fix it (be specific with code examples)

Return ONLY a JSON array of vulnerabilities. If no vulnerabilities found, return an empty array [].`;

  try {
    const completion = await getClient().chat.completions.create({
      model: 'anthropic/claude-3.5-sonnet',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
      max_tokens: 4000,
    });

    const content = completion.choices[0]?.message?.content || '[]';
    
    // Parse AI response
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    if (!jsonMatch) return [];

    const aiFindings = JSON.parse(jsonMatch[0]);
    
    return aiFindings.map((finding: any) => ({
      id: `ai-${Date.now()}-${Math.random()}`,
      type: finding.type || 'OTHER',
      severity: finding.severity || 'Medium',
      title: finding.title,
      description: finding.description,
      location: {
        url: targetUrl,
        ...finding.location,
      },
      evidence: finding.evidence || {},
      impact: finding.impact,
      exploitation: finding.exploitation,
      remediation: {
        summary: finding.remediation?.summary || finding.remediation,
        steps: Array.isArray(finding.remediation?.steps) 
          ? finding.remediation.steps 
          : [finding.remediation],
        codeExample: finding.remediation?.codeExample,
      },
      references: finding.references || [],
    }));

  } catch (error) {
    console.error('AI analysis error:', error);
    return [];
  }
}

function checkSecurityHeaders(scrapedData: ScrapedData): Vulnerability[] {
  const vulnerabilities: Vulnerability[] = [];
  const headers = scrapedData.headers;
  
  const headerChecks = [
    {
      name: 'Content-Security-Policy',
      severity: 'High' as const,
      impact: 'Without CSP, the application is vulnerable to XSS attacks, data injection, and other code injection vulnerabilities.',
    },
    {
      name: 'X-Frame-Options',
      severity: 'Medium' as const,
      impact: 'The site can be embedded in iframes, making it vulnerable to clickjacking attacks.',
    },
    {
      name: 'X-Content-Type-Options',
      severity: 'Low' as const,
      impact: 'Browsers may incorrectly interpret file types, potentially leading to XSS vulnerabilities.',
    },
    {
      name: 'Strict-Transport-Security',
      severity: 'High' as const,
      impact: 'Without HSTS, users may connect via insecure HTTP, exposing data to man-in-the-middle attacks.',
    },
  ];

  for (const check of headerChecks) {
    if (!headers[check.name.toLowerCase()]) {
      vulnerabilities.push({
        id: `header-${check.name}`,
        type: 'MISSING_HEADER',
        severity: check.severity,
        title: `Missing ${check.name} Header`,
        description: `The ${check.name} security header is not set, leaving the application vulnerable.`,
        location: { url: 'Response Headers' },
        evidence: { foundIn: 'HTTP Response Headers' },
        impact: check.impact,
        exploitation: 'An attacker can exploit the lack of this header depending on the specific vulnerability.',
        remediation: {
          summary: `Add the ${check.name} header to all responses`,
          steps: [
            `Configure your web server to include ${check.name}`,
            'Test the implementation with online header checkers',
          ],
          codeExample: getHeaderExample(check.name),
        },
        references: [
          'https://owasp.org/www-project-secure-headers/',
        ],
      });
    }
  }

  return vulnerabilities;
}

function getHeaderExample(headerName: string): string {
  const examples: Record<string, string> = {
    'Content-Security-Policy': "Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline';",
    'X-Frame-Options': 'X-Frame-Options: DENY',
    'X-Content-Type-Options': 'X-Content-Type-Options: nosniff',
    'Strict-Transport-Security': 'Strict-Transport-Security: max-age=31536000; includeSubDomains',
  };
  return examples[headerName] || '';
}

