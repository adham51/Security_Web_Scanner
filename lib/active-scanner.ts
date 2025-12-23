import { chromium } from 'playwright';
import { ScrapedData, Vulnerability } from './types';
import { XSS_PAYLOADS, SQL_INJECTION_PAYLOADS, SQL_ERROR_PATTERNS } from './payloads';

export async function performActiveTesting(
  scrapedData: ScrapedData,
  targetUrl: string
): Promise<Vulnerability[]> {
  const vulnerabilities: Vulnerability[] = [];

  // Test each form found during scraping
  for (const form of scrapedData.forms) {
    // Test for XSS
    const xssVulns = await testFormForXSS(form, targetUrl);
    vulnerabilities.push(...xssVulns);

    // Test for SQL Injection
    const sqlVulns = await testFormForSQLi(form, targetUrl);
    vulnerabilities.push(...sqlVulns);
  }

  return vulnerabilities;
}

async function testFormForXSS(
  form: ScrapedData['forms'][0],
  targetUrl: string
): Promise<Vulnerability[]> {
  const vulnerabilities: Vulnerability[] = [];
  const browser = await chromium.launch({ headless: true });

  try {
    for (const payload of XSS_PAYLOADS.slice(0, 5)) { // Test first 5 payloads
      const context = await browser.newContext();
      const page = await context.newPage();

      try {
        await page.goto(targetUrl, { timeout: 15000 });
        await page.waitForTimeout(1000);

        // Find the form
        const formElement = await page.$(`form[action="${form.action}"]`) || await page.$('form');
        
        if (!formElement) continue;

        // Fill each input with the payload
        for (const input of form.inputs) {
          if (!input.name) continue;

          try {
            const selector = `[name="${input.name}"]`;
            await page.fill(selector, payload, { timeout: 5000 });
          } catch (e) {
            // Input might not be fillable, skip
            continue;
          }
        }

        // Submit form
        const [response] = await Promise.all([
          page.waitForNavigation({ timeout: 10000 }).catch(() => null),
          formElement.evaluate((form: HTMLFormElement) => form.submit()),
        ]);

        // Check if payload is reflected in the page
        await page.waitForTimeout(1000);
        const content = await page.content();

        if (content.includes(payload) && !content.includes(`value="${payload}"`)) {
          // Payload is reflected outside of input values - potential XSS!
          
          vulnerabilities.push({
            id: `xss-${Date.now()}-${Math.random()}`,
            type: 'XSS',
            severity: 'High',
            title: 'Reflected Cross-Site Scripting (XSS)',
            description: 'User input is reflected in the page without proper sanitization, allowing injection of malicious scripts.',
            location: {
              url: form.action,
              method: form.method,
              parameter: form.inputs.map(i => i.name).join(', '),
            },
            evidence: {
              payload,
              request: `${form.method} ${form.action}`,
              response: content.substring(content.indexOf(payload) - 100, content.indexOf(payload) + 100),
            },
            impact: 'An attacker can execute arbitrary JavaScript in the victim\'s browser, potentially stealing session cookies, performing actions on behalf of the user, or redirecting to malicious sites.',
            exploitation: `1. Submit the form with payload: ${payload}
2. The payload executes in the browser
3. Attacker can steal cookies, session tokens, or perform actions as the user`,
            remediation: {
              summary: 'Sanitize and encode all user input before displaying',
              steps: [
                'Use context-aware output encoding (HTML entity encoding for HTML context)',
                'Implement Content Security Policy (CSP) headers',
                'Use modern frameworks that auto-escape by default (React, Vue)',
                'Validate input on the server side',
                'Never use innerHTML or eval() with user input',
                'Use DOMPurify or similar libraries for sanitization',
              ],
              codeExample: `// Bad ❌
element.innerHTML = userInput;

// Good ✅
element.textContent = userInput;
// Or use a sanitization library
element.innerHTML = DOMPurify.sanitize(userInput);`,
            },
            references: [
              'https://owasp.org/www-community/attacks/xss/',
              'https://cwe.mitre.org/data/definitions/79.html',
            ],
            cwe: 'CWE-79',
            cvss: 7.1,
          });

          break; // Found XSS, no need to test more payloads on this form
        }

      } catch (error) {
        // Page navigation or form submission failed, continue
        console.log('XSS test error:', error);
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }

  return vulnerabilities;
}

async function testFormForSQLi(
  form: ScrapedData['forms'][0],
  targetUrl: string
): Promise<Vulnerability[]> {
  const vulnerabilities: Vulnerability[] = [];
  const browser = await chromium.launch({ headless: true });

  try {
    for (const payload of SQL_INJECTION_PAYLOADS.slice(0, 5)) {
      const context = await browser.newContext();
      const page = await context.newPage();

      try {
        await page.goto(targetUrl, { timeout: 15000 });
        await page.waitForTimeout(1000);

        const formElement = await page.$(`form[action="${form.action}"]`) || await page.$('form');
        
        if (!formElement) continue;

        // Fill inputs with SQL injection payload
        for (const input of form.inputs) {
          if (!input.name) continue;

          try {
            const selector = `[name="${input.name}"]`;
            await page.fill(selector, payload, { timeout: 5000 });
          } catch (e) {
            continue;
          }
        }

        // Measure response time for time-based detection
        const startTime = Date.now();
        
        await Promise.all([
          page.waitForNavigation({ timeout: 10000 }).catch(() => null),
          formElement.evaluate((form: HTMLFormElement) => form.submit()),
        ]);

        const endTime = Date.now();
        const responseTime = endTime - startTime;

        await page.waitForTimeout(1000);
        const content = await page.content();

        // Check for SQL errors
        let foundError = false;
        let errorPattern = '';

        for (const pattern of SQL_ERROR_PATTERNS) {
          if (content.includes(pattern)) {
            foundError = true;
            errorPattern = pattern;
            break;
          }
        }

        // Check for time-based SQLi (if payload contains SLEEP/WAITFOR)
        const isTimeBasedPayload = payload.includes('SLEEP') || payload.includes('WAITFOR');
        const hasDelay = responseTime > 5000;

        if (foundError || (isTimeBasedPayload && hasDelay)) {
          vulnerabilities.push({
            id: `sqli-${Date.now()}-${Math.random()}`,
            type: 'SQL_INJECTION',
            severity: 'Critical',
            title: foundError ? 'SQL Injection Detected' : 'Blind SQL Injection Detected',
            description: foundError 
              ? 'The application returns SQL error messages, indicating improper input sanitization and SQL injection vulnerability.'
              : 'The application exhibits time-based behavior changes with SQL delay payloads, indicating blind SQL injection vulnerability.',
            location: {
              url: form.action,
              method: form.method,
              parameter: form.inputs.map(i => i.name).join(', '),
            },
            evidence: {
              payload,
              request: `${form.method} ${form.action}\nPayload: ${payload}`,
              response: foundError 
                ? `Error found: "${errorPattern}"\n${content.substring(0, 500)}`
                : `Response time: ${responseTime}ms (expected ~5000ms delay)`,
            },
            impact: 'An attacker can read, modify, or delete database contents, bypass authentication, execute administrative operations, and potentially gain full control of the database server.',
            exploitation: `1. Submit form with payload: ${payload}
2. ${foundError ? 'Observe SQL error messages revealing database structure' : 'Notice time delay in response'}
3. Extract data using UNION queries or boolean/time-based blind techniques
4. Potentially escalate to command execution on the database server`,
            remediation: {
              summary: 'Use parameterized queries (prepared statements) for all database interactions',
              steps: [
                'Replace all string concatenation in SQL queries with parameterized queries',
                'Use ORM frameworks that automatically handle parameterization',
                'Implement input validation and allowlisting',
                'Apply principle of least privilege to database accounts',
                'Disable detailed error messages in production',
                'Use Web Application Firewall (WAF) as defense-in-depth',
              ],
              codeExample: `// Bad ❌
const query = "SELECT * FROM users WHERE username = '" + username + "'";

// Good ✅
const query = "SELECT * FROM users WHERE username = ?";
db.execute(query, [username]);

// Or with ORM
const user = await User.findOne({ where: { username: username } });`,
            },
            references: [
              'https://owasp.org/www-community/attacks/SQL_Injection',
              'https://cwe.mitre.org/data/definitions/89.html',
            ],
            cwe: 'CWE-89',
            cvss: 9.8,
          });

          break; // Found SQLi, no need to continue
        }

      } catch (error) {
        console.log('SQLi test error:', error);
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }

  return vulnerabilities;
}

