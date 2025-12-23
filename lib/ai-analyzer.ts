import { GoogleGenAI } from "@google/genai";
import { ScrapedData, Vulnerability } from './types';

let aiClient: GoogleGenAI | null = null;

function getAIClient() {
  if (aiClient) return aiClient;
  
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY environment variable is not set');
  }
  
  aiClient = new GoogleGenAI({ apiKey });
  return aiClient;
}

async function callGeminiAPI(prompt: string): Promise<string> {
  try {
    const client = getAIClient();

    const response = await client.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    if (!response.text) {
      throw new Error('No response content from Gemini API');
    }

    return response.text;
  } catch (error: any) {
    console.error('Gemini API error details:', {
      message: error.message,
      status: error.status,
      statusText: error.statusText,
    });
    throw error;
  }
}

// Extract JSON array from response text
function extractJSONArray(text: string): string {
  console.log('[AI] Raw response length:', text.length);
  console.log('[AI] First 300 chars:', text.substring(0, 300));
  
  // Remove markdown code blocks
  let cleaned = text
    .replace(/```json\s*/g, '')
    .replace(/```\s*/g, '')
    .trim();

  // Try to find JSON array - look for [ followed eventually by ]
  const arrayStart = cleaned.indexOf('[');
  const arrayEnd = cleaned.lastIndexOf(']');
  
  if (arrayStart !== -1 && arrayEnd !== -1 && arrayEnd > arrayStart) {
    const extracted = cleaned.substring(arrayStart, arrayEnd + 1);
    console.log('[AI] Extracted array, length:', extracted.length);
    return extracted;
  }

  // If starts with [ and ends with ], return as is
  if (cleaned.startsWith('[') && cleaned.endsWith(']')) {
    return cleaned;
  }

  console.log('[AI] Warning: Could not find valid JSON array structure');
  return '[]';
}

export default async function analyzeWithAI(
  scrapedData: ScrapedData,
  targetUrl: string
): Promise<Vulnerability[]> {
  const vulnerabilities: Vulnerability[] = [];

  try {
    // Get HTML content if available
    const htmlContent = 'html' in scrapedData 
      ? (scrapedData as any).html || ''
      : '';
    
    const htmlInfo = htmlContent 
      ? `HTML Content length: ${htmlContent.length} characters` 
      : 'HTML content not available';

    // Prepare HTML snippet for analysis (limit to prevent token overflow)
    const htmlSnippet = htmlContent.length > 10000 
      ? htmlContent.substring(0, 10000) + '\n... (truncated)'
      : htmlContent;

    // Enhanced prompt to request code snippets and exploitation details
    const prompt = `You are a security analysis API. Analyze the following data from ${targetUrl} and return ONLY a JSON array.

DATA:
- Forms found: ${scrapedData.forms.length}
- ${htmlInfo}
- Forms: ${JSON.stringify(scrapedData.forms, null, 2)}

HTML CODE SNIPPET:
\`\`\`html
${htmlSnippet}
\`\`\`

CRITICAL INSTRUCTIONS:
1. Return ONLY a JSON array - no explanations, no markdown, no text before or after
2. Do NOT include any text like "Here is the analysis" or "Summary:"
3. Do NOT wrap in markdown code blocks
4. Your response must START with [ and END with ]
5. If no vulnerabilities, return: []

REQUIRED IN EACH VULNERABILITY:
- "codeSnippet": Extract the EXACT vulnerable code from the HTML provided (5-15 lines)
- "lineNumber": Approximate line number where vulnerability occurs (estimate from HTML)
- "exploitation": Detailed step-by-step exploitation instructions with code examples
- "exploitCode": Actual working exploit code/payload that demonstrates the vulnerability

Identify security issues:
- Missing CSRF tokens
- Insecure form actions (HTTP vs HTTPS)
- Missing security headers (HSTS, CSP, X-Frame-Options, X-Content-Type-Options)
- Sensitive data without encryption
- Insecure authentication
- Potential injection points (XSS, SQL injection)
- Information disclosure

JSON FORMAT (array of objects):
[
  {
    "type": "CSRF|XSS|SECURITY_HEADER|INJECTION|INSECURE_AUTH",
    "severity": "Low|Medium|High|Critical",
    "title": "Brief title",
    "description": "Detailed description of the vulnerability",
    "codeSnippet": "EXACT code from the HTML where the vulnerability exists",
    "lineNumber": 42,
    "location": {
      "url": "${targetUrl}",
      "method": "GET|POST",
      "parameter": "field name or element"
    },
    "impact": "What could happen if exploited",
    "exploitation": "Step-by-step guide on how to exploit this vulnerability",
    "exploitCode": "curl -X POST https://example.com/endpoint -d 'payload=<script>alert(1)</script>'",
    "remediation": {
      "summary": "How to fix this issue",
      "steps": ["step 1", "step 2", "step 3"],
      "codeExample": "Fixed code example"
    },
    "references": ["https://owasp.org/..."],
    "cwe": "CWE-79",
    "cvss": 7.5
  }
]

RESPOND WITH ONLY THE JSON ARRAY:`;

    console.log('[AI] Sending request to Gemini...');
    const content = await callGeminiAPI(prompt);
    console.log('[AI] Received response from Gemini');
    console.log('[AI] Response preview:', content.substring(0, 200));

    if (!content) {
      console.log('[AI] No content returned from AI');
      return vulnerabilities;
    }

    // Extract JSON array from response
    const jsonContent = extractJSONArray(content);
    
    // Log what we're about to parse
    console.log('[AI] About to parse JSON, length:', jsonContent.length);
    console.log('[AI] JSON preview:', jsonContent.substring(0, 300));

    // Try to parse JSON from the response
    let parsedVulns: any[] = [];

    try {
      parsedVulns = JSON.parse(jsonContent);
      console.log(`[AI] ✓ Successfully parsed ${parsedVulns.length} vulnerabilities`);
    } catch (parseError: any) {
      console.error('[AI] ✗ JSON parse failed:', parseError.message);
      console.log('[AI] Failed content (first 500):', jsonContent.substring(0, 500));
      
      // Try one more time with aggressive cleaning
      try {
        const startIdx = content.indexOf('[');
        const endIdx = content.lastIndexOf(']');
        if (startIdx !== -1 && endIdx !== -1) {
          const retry = content.substring(startIdx, endIdx + 1);
          parsedVulns = JSON.parse(retry);
          console.log(`[AI] ✓ Retry successful: ${parsedVulns.length} vulnerabilities`);
        }
      } catch (retryError) {
        console.error('[AI] Retry also failed, returning empty array');
        return vulnerabilities;
      }
    }

    // Validate that we got an array
    if (!Array.isArray(parsedVulns)) {
      console.error('[AI] Response is not an array:', typeof parsedVulns);
      return vulnerabilities;
    }

    // Convert AI vulnerabilities to our format
    for (const vuln of parsedVulns) {
      try {
        vulnerabilities.push({
          id: `ai-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          type: vuln.type || 'UNKNOWN',
          severity: vuln.severity || 'Medium',
          title: vuln.title || 'Security Issue Detected',
          description: vuln.description || 'No description provided',
          location: vuln.location || { 
            url: targetUrl, 
            method: 'GET', 
            parameter: null 
          },
          evidence: {
            payload: vuln.exploitCode || vuln.exploitation || 'N/A',
            request: vuln.exploitCode 
              ? `Exploit code:\n${vuln.exploitCode}`
              : `Analysis of ${targetUrl}`,
            response: vuln.codeSnippet 
              ? `Vulnerable code found at line ~${vuln.lineNumber || 'unknown'}:\n\n${vuln.codeSnippet}`
              : 'Detected through static analysis',
          },
          impact: vuln.impact || 'Could lead to security compromise',
          exploitation: vuln.exploitation || vuln.exploitCode || 'See description for details',
          remediation: {
            summary: vuln.remediation?.summary || 'Follow security best practices',
            steps: Array.isArray(vuln.remediation?.steps) 
              ? vuln.remediation.steps 
              : ['Review and fix the identified issue'],
            codeExample: vuln.remediation?.codeExample || '',
          },
          references: Array.isArray(vuln.references) ? vuln.references : [],
          cwe: vuln.cwe || '',
          cvss: typeof vuln.cvss === 'number' ? vuln.cvss : 5.0,
        });
        
        console.log(`[AI] Added vulnerability: ${vuln.title} with code snippet: ${vuln.codeSnippet ? 'YES' : 'NO'}`);
      } catch (conversionError) {
        console.error('[AI] Failed to convert vulnerability:', conversionError);
      }
    }

    console.log(`[AI] ✓ Successfully converted ${vulnerabilities.length} vulnerabilities to internal format`);

  } catch (error: any) {
    console.error('[AI] AI Analysis error:', error.message);
    // Don't throw - just return empty array so scan can continue
  }

  return vulnerabilities;
}