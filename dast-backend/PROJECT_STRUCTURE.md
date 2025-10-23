# Project Structure

## Overview

This DAST scanner is built with Sails.js and integrates with OWASP ZAP to perform security testing on web applications.

## Directory Structure

```
.
├── api/
│   ├── controllers/
│   │   ├── ScanController.js      # Handles scan operations (start, status, report)
│   │   └── ZapController.js       # Manages ZAP daemon (start, stop, status)
│   ├── models/
│   │   └── Scan.js                # Data model for storing scan records
│   └── services/
│       └── ZapService.js          # Core ZAP integration service
├── config/
│   ├── bootstrap.js               # Auto-starts ZAP on app startup
│   ├── routes.js                  # API route definitions
│   └── zap.js                     # ZAP configuration
├── .env.example                   # Environment variable template
├── package.json                   # Dependencies
├── README.md                      # Full documentation
├── QUICKSTART.md                  # Quick start guide
└── PROJECT_STRUCTURE.md           # This file
```

## Key Components

### 1. ZapService (api/services/ZapService.js)

Core service that handles all ZAP interactions:

- **Process Management:**
  - `startZapDaemon()` - Launches ZAP locally
  - `stopZapDaemon()` - Stops ZAP gracefully
  - `isZapRunning()` - Checks if ZAP is active
  - `ensureZapRunning()` - Ensures ZAP is running, starts if needed

- **Scanning Operations:**
  - `startSpider()` - Start spider scan
  - `startActiveScan()` - Start active vulnerability scan
  - `performFullScan()` - Combined spider + active scan
  - `getSpiderStatus()` - Check spider progress
  - `getActiveScanStatus()` - Check active scan progress

- **Results:**
  - `getAlerts()` - Retrieve vulnerabilities found
  - `getAlertsSummary()` - Get summary by risk level
  - `generateHtmlReport()` - Generate HTML report

### 2. ScanController (api/controllers/ScanController.js)

REST API endpoints for scan operations:

- `POST /api/scan` - Start a new scan
- `GET /api/scan/:id` - Get scan status
- `GET /api/scans` - List all scans
- `GET /api/scan/:id/report` - Get scan report

### 3. ZapController (api/controllers/ZapController.js)

REST API endpoints for ZAP management:

- `POST /api/zap/start` - Start ZAP daemon
- `POST /api/zap/stop` - Stop ZAP daemon
- `GET /api/zap/status` - Check ZAP status
- `GET /api/zap/version` - Get ZAP version

### 4. Scan Model (api/models/Scan.js)

Database schema for storing scan information:

**Fields:**
- `targetUrl` - URL being scanned
- `scanType` - Type: spider, active, or full
- `status` - pending, running, completed, or failed
- `progress` - Percentage (0-100)
- `alerts` - Array of vulnerabilities found
- `summary` - Summary by risk level
- `error` - Error message if failed
- `startedAt` - When scan started
- `completedAt` - When scan finished

## Configuration

### Environment Variables (.env)

```bash
ZAP_API_KEY         # API key for ZAP authentication
ZAP_HOST            # ZAP host (default: localhost)
ZAP_PORT            # ZAP port (default: 8080)
ZAP_PATH            # Path to ZAP installation
ZAP_AUTO_START      # Auto-start ZAP on server start
ZAP_AUTO_STOP       # Auto-stop ZAP on server stop
```

### ZAP Configuration (config/zap.js)

Central configuration for ZAP connection and behavior:
- API credentials
- Host and port settings
- Local installation path
- Auto-start/stop behavior

### Bootstrap (config/bootstrap.js)

Runs on application startup:
- Auto-starts ZAP if configured
- Registers shutdown handlers for cleanup

## Data Flow

### Starting a Scan

1. Client sends POST request to `/api/scan` with targetUrl
2. ScanController validates input and URL format
3. Controller ensures ZAP is running
4. Creates Scan record in database with "pending" status
5. Starts async scan process
6. Returns scan ID to client immediately
7. Background process:
   - Updates status to "running"
   - Performs spider scan (if applicable)
   - Performs active scan (if applicable)
   - Updates progress in database
   - Retrieves alerts when complete
   - Updates status to "completed"

### Checking Scan Status

1. Client sends GET request to `/api/scan/:id`
2. Controller retrieves scan record from database
3. Returns current status, progress, and metadata

### Getting Scan Report

1. Client sends GET request to `/api/scan/:id/report`
2. Controller verifies scan is completed
3. Returns full report with alerts and summary

## API Response Examples

### Scan Status Response
```json
{
  "id": 1,
  "targetUrl": "http://example.com",
  "scanType": "full",
  "status": "running",
  "progress": 45,
  "startedAt": "2025-10-22T10:30:00.000Z"
}
```

### Scan Report Response
```json
{
  "scanId": 1,
  "targetUrl": "http://example.com",
  "alerts": [
    {
      "alert": "Cross Site Scripting",
      "risk": "High",
      "confidence": "Medium",
      "url": "http://example.com/search"
    }
  ],
  "summary": {
    "High": 2,
    "Medium": 5,
    "Low": 3
  }
}
```

## Security Considerations

1. **API Authentication:** Add authentication middleware to protect endpoints
2. **URL Validation:** Whitelist allowed target domains
3. **Rate Limiting:** Prevent abuse of scan endpoints
4. **ZAP Isolation:** Run ZAP in isolated network environment
5. **Secrets Management:** Never commit API keys to version control

## Extension Points

### Adding New Scan Types

1. Add new scan type to Scan model's `isIn` array
2. Implement scan logic in `ScanController._performScan`
3. Add corresponding method in ZapService if needed

### Custom Scan Policies

Configure in ZAP and reference by name:
```javascript
await zaproxy.ascan.scan(targetUrl, '', '', policyName);
```

### Webhooks/Notifications

Add to `ScanController._performScan` after completion:
```javascript
if (status === 'completed') {
  await NotificationService.sendScanComplete(scan);
}
```

## Testing

### Manual Testing

1. Start the server: `sails lift`
2. Check ZAP status: `curl http://localhost:1337/api/zap/status`
3. Start a test scan: See QUICKSTART.md

### Automated Testing

Add tests in `test/` directory using Mocha or Jest:
- Unit tests for services
- Integration tests for controllers
- End-to-end scan tests

## Deployment

### Production Checklist

- [ ] Set strong API keys
- [ ] Configure production database (PostgreSQL, MySQL, MongoDB)
- [ ] Add authentication/authorization
- [ ] Set up HTTPS/TLS
- [ ] Configure firewall rules
- [ ] Set up monitoring and logging
- [ ] Document deployment procedures
- [ ] Set up backup procedures

### Environment-Specific Configuration

Use `config/env/production.js` for production settings.

## Troubleshooting

See README.md for comprehensive troubleshooting guide.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

ISC
