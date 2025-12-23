# AI-Powered Web Vulnerability Scanner

A Next.js-based web vulnerability scanner that combines AI-powered static code analysis with active dynamic testing to identify security vulnerabilities in web applications.

## Features

- 🔍 **Web Scraping**: Extracts HTML, JavaScript, forms, headers, and API endpoints using Playwright
- 🤖 **AI Analysis**: Uses Claude AI via OpenRouter to analyze code patterns for vulnerabilities
- 🎯 **Active Testing**: Performs dynamic testing with XSS and SQL injection payloads
- 📊 **Detailed Reports**: Generates comprehensive vulnerability reports with:
  - Severity levels (Critical/High/Medium/Low)
  - Exploitation steps
  - Remediation recommendations
  - Code examples
- 💾 **Storage**: Stores scan history in SQLite database
- 📄 **Export**: Export results as PDF or JSON

## Tech Stack

- Next.js 15.5.7 (App Router)
- React 19
- TypeScript
- Playwright (web scraping and testing)
- OpenAI SDK (for Claude AI via OpenRouter)
- SQLite (better-sqlite3)
- Tailwind CSS
- jsPDF (PDF generation)

## Getting Started

### Prerequisites

- Node.js 18.x or higher
- OpenRouter API key ([Get one here](https://openrouter.ai/))

### Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd vulnerability-scanner
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

Edit `.env` and add your OpenRouter API key:
```
OPENROUTER_API_KEY=your_openrouter_api_key_here
```

4. Run the development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser

## Testing with DVWA

DVWA (Damn Vulnerable Web Application) is included for testing:

1. Start DVWA with Docker:
```bash
docker run -d -p 8080:80 vulnerables/web-dvwa
```

2. Access DVWA at [http://localhost:8080](http://localhost:8080)
   - Default credentials: `admin` / `password`
   - Set security level to "Low"

3. Scan DVWA URLs in the scanner:
   - http://localhost:8080
   - http://localhost:8080/vulnerabilities/xss_r/
   - http://localhost:8080/vulnerabilities/sqli/

## Docker Deployment

Build and run with Docker Compose:

```bash
docker-compose up --build
```

This will start:
- Scanner app on port 3000
- DVWA on port 8080 (optional)

## Usage

1. Enter a target URL in the scanner interface
2. Click "Start Vulnerability Scan"
3. Monitor real-time progress
4. View detailed results with:
   - Vulnerability summaries
   - Exploitation steps
   - Remediation recommendations
5. Export results as PDF or JSON

## Security Considerations

⚠️ **IMPORTANT**: 
- Only scan websites you own or have permission to test
- The scanner performs active testing with real exploit payloads
- Keep your API keys secure - never commit them to version control
- The SQLite database stores scan results - protect it appropriately

## Vulnerability Types Detected

- **XSS (Cross-Site Scripting)**: Reflected and stored XSS vulnerabilities
- **SQL Injection**: SQLi vulnerabilities including blind SQLi
- **Exposed Secrets**: API keys, tokens, and credentials in client-side code
- **Missing Security Headers**: CSP, HSTS, X-Frame-Options, etc.

## Project Structure

```
vulnerability-scanner/
├── app/
│   ├── api/              # API routes
│   ├── page.tsx          # Home page
│   ├── layout.tsx        # Root layout
│   └── globals.css       # Global styles
├── components/           # React components
├── lib/                  # Core libraries
│   ├── scraper.ts        # Web scraping
│   ├── ai-analyzer.ts    # AI analysis
│   ├── active-scanner.ts # Dynamic testing
│   ├── payloads.ts       # Attack payloads
│   ├── database.ts       # SQLite setup
│   ├── report-generator.ts # Report generation
│   └── types.ts          # TypeScript types
├── Dockerfile
└── docker-compose.yml
```

## Development

```bash
# Development server
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

## License

MIT

