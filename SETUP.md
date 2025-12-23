# Quick Setup Guide

## Initial Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up environment variables:**
   - Copy `.env.example` to `.env`
   - Add your OpenRouter API key:
     ```
     OPENROUTER_API_KEY=your_key_here
     ```
   - Get an API key from: https://openrouter.ai/

3. **Install Playwright browsers:**
   ```bash
   npx playwright install chromium
   ```

4. **Run the development server:**
   ```bash
   npm run dev
   ```

5. **Open the application:**
   - Navigate to http://localhost:3000

## Testing with DVWA

1. **Start DVWA container:**
   ```bash
   docker run -d -p 8080:80 vulnerables/web-dvwa
   ```

2. **Access DVWA:**
   - URL: http://localhost:8080
   - Username: `admin`
   - Password: `password`
   - Set Security Level to "Low" (in the DVWA security menu)

3. **Test URLs to scan:**
   - http://localhost:8080
   - http://localhost:8080/vulnerabilities/xss_r/
   - http://localhost:8080/vulnerabilities/sqli/

## Docker Deployment

```bash
# Build and start all services
docker-compose up --build

# Access scanner at http://localhost:3000
# Access DVWA at http://localhost:8080
```

## Production Build

```bash
# Build for production
npm run build

# Start production server
npm start
```

## Troubleshooting

- **Playwright installation issues:** Make sure you have system dependencies installed (see Playwright docs)
- **Database errors:** Ensure the app has write permissions for creating `scans.db`
- **AI analysis fails:** Check your OpenRouter API key and account credits
- **Scan timeouts:** Increase timeout values in `lib/scraper.ts` and `lib/active-scanner.ts` if needed

