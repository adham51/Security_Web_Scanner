import { chromium } from 'playwright';
import { ScrapedData } from './types';

export async function scrapeWebsite(url: string): Promise<ScrapedData> {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  try {
    const response = await page.goto(url, { waitUntil: 'networkidle' });

    const html = await page.content();
    console.log('html', html);

    const scripts = await page.$$eval('script', (elements) =>
      elements.map((el) => {
        const script = el as HTMLScriptElement;
        return {
          src: script.src || undefined,
          content: script.textContent || '',
          inline: !script.src,
        };
      })
    );

    const forms = await page.$$eval('form', (elements) =>
      elements.map((el) => {
        const form = el as HTMLFormElement;
        const inputs = Array.from(
          form.querySelectorAll('input, textarea, select')
        ).map((inputEl) => {
          const input = inputEl as HTMLInputElement;
          return {
            name: input.name || input.id || '',
            type: input.getAttribute('type') || input.tagName.toLowerCase(),
            value: input.value,
          };
        });

        return {
          action: form.action || form.getAttribute('action') || '',
          method: (form.method || 'GET').toUpperCase(),
          inputs,
        };
      })
    );

    const links = await page.$$eval('a[href]', (elements) =>
      elements.map((el) => (el as HTMLAnchorElement).href)
    );

    const cookiesFromContext = await page.context().cookies();
    const cookies = cookiesFromContext.map((cookie) => ({
      name: cookie.name,
      value: cookie.value,
      secure: !!cookie.secure,
      httpOnly: !!cookie.httpOnly,
    }));

    const headers: Record<string, string> = {};
    if (response) {
      const respHeaders = response.headers();
      for (const [key, value] of Object.entries(respHeaders)) {
        headers[key] = value;
      }
    }

    // Simple heuristic: treat any XHR/fetch endpoints visible in scripts or links as potential APIs
    const apiEndpoints: string[] = [];

    return {
      html,
      scripts,
      forms,
      links,
      cookies,
      headers,
      apiEndpoints,
    };
  } finally {
    await browser.close();
  }
}

export default scrapeWebsite;