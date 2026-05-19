# AI-Powered Web Vulnerability Scanner

A full-stack web vulnerability scanner built with Next.js that combines automated web scraping with AI-powered vulnerability analysis and active security testing to identify potential security risks in web applications.

## Features

- 🔍 **Automated Web Scraping**: Extracts HTML, JavaScript, forms, headers, and API endpoints using Playwright browser automation
- 🤖 **AI-Powered Analysis**: Leverages OpenAI and Google GenAI models to intelligently analyze code patterns and identify potential vulnerabilities
- 🎯 **Active Vulnerability Testing**: Performs dynamic security testing with XSS and SQL injection payloads
- 📊 **Comprehensive Reporting**: Generates detailed vulnerability assessments including:
  - Severity classification (Critical/High/Medium/Low)
  - Exploitation scenarios
  - Security remediation guidance
  - Code vulnerability examples
- 💾 **Persistent Storage**: SQLite database for storing and retrieving historical scan data
- 📄 **Multi-Format Export**: Export vulnerability reports as PDF or JSON
- ⏱️ **Real-Time Progress Tracking**: Monitor scan progress with live status updates

---

## Screenshots

### Scan Results Dashboard
![Scan Results Dashboard](screenshots/scan-results-dashboard.png)
*Vulnerability breakdown by severity with risk score*

### Vulnerable Code Detection
![Vulnerable Code](screenshots/vulnerable-code.png)
*Extracted vulnerable code snippet with impact analysis*

### Exploitation Guidance
![How to Exploit](screenshots/exploitation-guidance.png)
*Working exploit code generated per vulnerability*

### Remediation Steps
![Remediation](screenshots/remediation-steps.png)
*Step-by-step secure code fix with references*

---


## Tech Stack

### Frontend
- **Next.js** 15.5.7 (React App Router)
- **React** 18.3.1 - Component-based UI
- **TypeScript** 5 - Type-safe development
- **Tailwind CSS** 3.4.0 - Utility-first styling
- **Lucide React** - Icon library
- **jsPDF** 2.5.1 - PDF report generation

### Backend & Core Services
- **Playwright** 1.40.0 - Headless browser automation for web scraping and testing
- **OpenAI SDK** 4.20.0 - GPT-based vulnerability analysis
- **Google GenAI** 1.34.0 - Alternative AI model for analysis
- **better-sqlite3** 9.2.2 - Lightweight SQLite database

### Development Tools
- **PostCSS** - CSS processing
- **Autoprefixer** - CSS vendor prefixing
- **Docker & Docker Compose** - Containerization

## Getting Started

### Prerequisites

- Node.js 18.x or higher
- OpenAI API key ([Get one here](https://platform.openai.com/api-keys)) or Google GenAI API key
- Git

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
cp .env.example .env.local
```

Edit `.env.local` and add your API keys:
```
OPENAI_API_KEY=your_openai_api_key_here
GOOGLE_GENAI_API_KEY=your_google_genai_api_key_here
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

