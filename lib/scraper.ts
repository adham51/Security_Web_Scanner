import { chromium } from 'playwright';
import { ScrapedData } from './types';

export async function scrapeWebsite(url: string): Promise<ScrapedData> {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    ignoreHTTPSErrors: true,
  });
  
  const page = await context.newPage();
  const scrapedData: ScrapedData = {
    html: '',
    scripts: [],
    forms: [],
    links: [],
    cookies: [],
    headers: {},
    apiEndpoints: [],
  };

  try {
    // Intercept network requests to capture API endpoints
    const apiEndpoints = new Set<string>();
    page.on('request', request => {
      const url = request.url();
      if (url.includes('/api/') || url.includes('/graphql') || 
          request.resourceType() === 'xhr' || request.resourceType() === 'fetch') {
        apiEndpoints.add(url);
      }
    });

    // Navigate to the page
    const response = await page.goto(url, { 
      waitUntil: 'networkidle',
      timeout: 30000 
    });

    // Get headers
    if (response) {
      scrapedData.headers = await response.allHeaders();
    }

    // Wait for dynamic content
    await page.waitForTimeout(2000);

    // Extract HTML
    scrapedData.html = await page.content();

    // Extract scripts
    const scripts = await page.$$eval('script', (elements) =>
      elements.map(el => ({
        src: el.src || undefined,
        content: el.textContent || '',
        inline: !el.src,
      }))
    );
    scrapedData.scripts = scripts.filter(s => s.content.trim().length > 0);

    // Extract forms
    scrapedData.forms = await page.$$eval('form', (forms) =>
      forms.map(form => ({
        action: form.action || window.location.href,
        method: form.method || 'GET',
        inputs: Array.from(form.querySelectorAll('input, textarea, select')).map(input => ({
          name: input.getAttribute('name') || '',
          type: input.getAttribute('type') || 'text',
          value: (input as HTMLInputElement).value || undefined,
        })),
      }))
    );

    // Extract links
    scrapedData.links = await page.$$eval('a', (links) =>
      links.map(a => a.href).filter(Boolean)
    );

    // Get cookies
    const cookies = await context.cookies();
    scrapedData.cookies = cookies.map(c => ({
      name: c.name,
      value: c.value,
      secure: c.secure,
      httpOnly: c.httpOnly,
    }));

    scrapedData.apiEndpoints = Array.from(apiEndpoints);

  } catch (error) {
    console.error('Scraping error:', error);
    throw new Error(`Failed to scrape website: ${error}`);
  } finally {
    await browser.close();
  }

  return scrapedData;
}

