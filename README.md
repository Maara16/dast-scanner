# DAST Scanner - POC

A Proof of Concept web application security scanner powered by OWASP ZAP. This tool demonstrates automated vulnerability detection in web applications through dynamic testing.

## Overview

This POC combines a Next.js frontend with a Sails.js backend to provide basic security scanning capabilities:

- **Multiple scan types** (Spider, Active, Full)
- **Real-time progress tracking** with live updates
- **Vulnerability reports** categorized by risk level
- **Simple web interface** for initiating and viewing scans

---

## How It Works

**Simple Workflow:**
```
User Input → Backend → OWASP ZAP → Real-time Updates → Results Display
```

1. User submits target URL and scan type
2. Backend validates and creates scan record
3. ZAP performs spider crawling and/or active testing
4. Progress updates are stored in database (0-100%)
5. Frontend polls for updates every few seconds
6. Results are displayed with vulnerability details

---

## Scan Types

### 1. Spider Scan
**Purpose:** Crawl and discover all URLs/endpoints in the target application

- **Speed:** Fast (minutes)
- **Risk:** Non-intrusive, read-only
- **Use Case:** Quick reconnaissance, understanding site structure

### 2. Active Scan
**Purpose:** Test endpoints for vulnerabilities using attack patterns

- **Speed:** Slower (hours)
- **Risk:** Intrusive, may modify data
- **Use Case:** Deep security testing
- **Note:** Run only on test environments

### 3. Full Scan (Recommended)
**Purpose:** Complete assessment (Spider + Active)

- **Speed:** Longest but most thorough
- **Process:** Crawl (0-50%) → Test (50-100%)
- **Use Case:** Comprehensive security validation

---

## Detected Vulnerabilities

The scanner identifies common web vulnerabilities including:

**High Risk:**
- SQL Injection
- Cross-Site Scripting (XSS)
- Remote Code Execution
- Authentication Bypass

**Medium Risk:**
- CSRF (Cross-Site Request Forgery)
- Path Traversal
- Broken Access Control
- Security Misconfiguration

**Low Risk & Info:**
- Missing Security Headers
- Cookie Security Issues
- Information Disclosure
- SSL/TLS Issues

**Report Format:**
```json
{
  "alert": "SQL Injection",
  "risk": "High",
  "url": "https://example.com/api/users?id=1",
  "description": "SQL injection may be possible...",
  "solution": "Use parameterized queries..."
}
```

---

## Use Cases

This POC demonstrates:

1. **Development Testing**: Quick security checks during development
2. **Learning Tool**: Understanding how DAST scanning works
3. **Security Assessment**: Basic vulnerability discovery in test applications
4. **Proof of Concept**: Demonstrating automated security testing capabilities

**Note:** This is a POC - not intended for production security assessments.

---

## Architecture

```
┌─────────────────────────────┐
│   Frontend (Next.js)        │
│   - Dashboard               │
│   - Scan Results            │
└──────────┬──────────────────┘
           │ REST API
┌──────────▼──────────────────┐
│   Backend (Sails.js)        │
│   - ScanController          │
│   - ZapService              │
└──────────┬──────────────────┘
           │ HTTP API
┌──────────▼──────────────────┐
│   OWASP ZAP                 │
│   - Spider Scanner          │
│   - Active Scanner          │
└─────────────────────────────┘
```

**Components:**
- **Frontend**: Web UI for starting scans and viewing results
- **Backend**: API server managing scan requests and ZAP communication
- **OWASP ZAP**: Security scanning engine (separate process)

---

## Getting Started

### Prerequisites
- Node.js v22+
- npm/pnpm
- OWASP ZAP 2.x+ (optional for auto-start)

### Quick Setup

1. **Install Dependencies**
```bash
# Backend
cd dast-backend
npm install

# Frontend
cd dast-frontend
pnpm install
```

2. **Configure Environment**

Create `dast-backend/.env`:
```bash
ZAP_API_KEY=dast-scanner-key-12345
ZAP_HOST=localhost
ZAP_PORT=8080
ZAP_API_URL=http://localhost:8080
PORT=1337
```

Create `dast-frontend/.env.local`:
```bash
NEXT_PUBLIC_API_URL=http://localhost:1337
```

3. **Start ZAP Daemon**
```bash
# Manual start
/path/to/zap/zap.sh -daemon -host localhost -port 8080 -config api.key=dast-scanner-key-12345

# Or use Docker
docker run -p 8080:8080 zaproxy/zap-stable zap.sh -daemon -host 0.0.0.0 -port 8080 -config api.key=dast-scanner-key-12345
```

4. **Run Application**
```bash
# Terminal 1: Backend
cd dast-backend && npm start

# Terminal 2: Frontend
cd dast-frontend && pnpm dev
```

5. **Access**
- Frontend: http://localhost:3000
- Backend API: http://localhost:1337

---


## API Endpoints

**Scan Management:**
```bash
POST   /api/scan          # Start new scan
GET    /api/scan/:id      # Get scan status
GET    /api/scan/:id/report  # Get results
GET    /api/scans         # List all scans
```

**ZAP Control:**
```bash
GET    /api/zap/status    # Check ZAP status
POST   /api/zap/start     # Start ZAP daemon
POST   /api/zap/stop      # Stop ZAP daemon
```

**Example Request:**
```bash
curl -X POST http://localhost:1337/api/scan \
  -H "Content-Type: application/json" \
  -d '{"targetUrl": "http://example.com", "scanType": "full"}'
```

---

## Tech Stack

- **Frontend:** Next.js 16, React 19, TypeScript, Tailwind CSS
- **Backend:** Sails.js 1.5, Node.js 22
- **Scanner:** OWASP ZAP 2.x
- **Database:** sails-disk (file-based)

---

## Project Structure

```
dast-scanner/
├── dast-backend/          # Sails.js API
│   ├── api/
│   │   ├── controllers/   # ScanController, ZapController
│   │   ├── models/        # Scan.js
│   │   └── services/      # ZapService.js
│   └── config/            # Configuration files
│
└── dast-frontend/         # Next.js UI
    ├── app/               # Pages (dashboard, scan detail)
    ├── components/        # ScanForm, ScanList, ZapStatus
    └── lib/               # API client
```

---

## Troubleshooting

**ZAP Connection Issues:**
- Check ZAP is running: `curl http://localhost:8080`
- Verify API key matches in both `.env` and ZAP startup
- Check port 8080 is not in use

**Scan Fails:**
- Ensure target URL is accessible
- Use correct URL format (http:// or https://)
- Check backend logs for errors

---

## Limitations (POC)

- No authentication/authorization
- No rate limiting
- File-based database (not production-ready)
- Basic error handling
- Single concurrent scan support

---

## Future Enhancements

- Add user authentication
- Support multiple concurrent scans
- Database migration (PostgreSQL/MongoDB)
- Custom scan policies
- Export reports (PDF/HTML)
- Webhook notifications

---

## License

MIT License

---

## Resources

- [OWASP ZAP Documentation](https://www.zaproxy.org/docs/)
- [Sails.js Docs](https://sailsjs.com/documentation)
- [Next.js Docs](https://nextjs.org/docs)