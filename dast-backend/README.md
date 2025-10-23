# DAST Scanner with Sails.js and OWASP ZAP

A Dynamic Application Security Testing (DAST) scanner built with Sails.js framework and OWASP ZAP (Zed Attack Proxy).

## Features

- **Auto-Start ZAP**: Automatically launches ZAP daemon from local installation
- **ZAP Management API**: Start, stop, and check status of ZAP daemon via API
- **Spider Scan**: Crawls the target application to discover all accessible pages and endpoints
- **Active Scan**: Actively tests for vulnerabilities in the discovered endpoints
- **Full Scan**: Combines spider and active scanning for comprehensive security testing
- **Real-time Progress Tracking**: Monitor scan progress with percentage updates
- **Results Storage**: Stores scan results in database for historical reference
- **RESTful API**: Easy-to-use REST endpoints for scan management

## Prerequisites

1. **Node.js** (v14 or higher)
2. **OWASP ZAP** installed and running

### Installing OWASP ZAP

Download and install OWASP ZAP from: https://www.zaproxy.org/download/

## Installation

1. Install dependencies:
```bash
npm install
```

2. Copy the example environment file and configure:
```bash
cp .env.example .env
```

3. Edit `.env` file and configure ZAP settings (see Configuration section below)

## Configuration

The application supports two modes of operation:

### Mode 1: Auto-Start ZAP (Recommended for Local Development)

The application can automatically start ZAP from your local installation. Configure your `.env` file:

```bash
# Path to your ZAP installation
ZAP_PATH=/opt/zaproxy                    # Linux
# ZAP_PATH=/Applications/OWASP ZAP.app/Contents/Java  # macOS
# ZAP_PATH=C:\Program Files\OWASP\Zed Attack Proxy    # Windows

# Auto-start ZAP when server starts
ZAP_AUTO_START=true

# API Key (can be anything when auto-starting)
ZAP_API_KEY=dast-scanner-key-12345

# ZAP Configuration
ZAP_HOST=localhost
ZAP_PORT=8080
```

When configured this way, ZAP will automatically start when you run the application and stop when you shut it down.

### Mode 2: Use Existing ZAP Instance

If you prefer to manage ZAP manually or use a remote ZAP instance:

```bash
# Leave ZAP_PATH empty
ZAP_PATH=

# Disable auto-start
ZAP_AUTO_START=false

# Configure connection to existing ZAP instance
ZAP_API_KEY=your-zap-api-key-here
ZAP_HOST=localhost
ZAP_PORT=8080
```

**Starting ZAP Manually:**

**Option 1: ZAP Desktop (GUI Mode)**
1. Launch OWASP ZAP application
2. Go to Tools → Options → API
3. Generate and copy the API Key
4. Enable the API by checking "Enable API"
5. Note the port (default: 8080)
6. Update `.env` with the API key

**Option 2: ZAP Headless Mode (Daemon)**
```bash
zap.sh -daemon -port 8080 -config api.key=your-api-key
```

Or on Windows:
```bash
zap.bat -daemon -port 8080 -config api.key=your-api-key
```

**Option 3: ZAP Docker**
```bash
docker run -u zap -p 8080:8080 -i ghcr.io/zaproxy/zaproxy:stable zap-webswing.sh
```

## Running the Application

Start the Sails.js server:
```bash
npm start
```

Or for development with auto-reload:
```bash
sails lift
```

The server will start on `http://localhost:1337`

## API Endpoints

### ZAP Management Endpoints

#### 1. Check ZAP Status

**Endpoint**: `GET /api/zap/status`

**Response**:
```json
{
  "status": "running",
  "host": "localhost",
  "port": 8080,
  "zapPath": "/opt/zaproxy",
  "autoStart": true
}
```

**cURL Example**:
```bash
curl http://localhost:1337/api/zap/status
```

#### 2. Start ZAP Daemon

**Endpoint**: `POST /api/zap/start`

**Response**:
```json
{
  "message": "ZAP daemon started successfully",
  "status": "running",
  "host": "localhost",
  "port": 8080
}
```

**cURL Example**:
```bash
curl -X POST http://localhost:1337/api/zap/start
```

#### 3. Stop ZAP Daemon

**Endpoint**: `POST /api/zap/stop`

**Response**:
```json
{
  "message": "ZAP daemon stopped successfully",
  "status": "stopped"
}
```

**cURL Example**:
```bash
curl -X POST http://localhost:1337/api/zap/stop
```

#### 4. Get ZAP Version

**Endpoint**: `GET /api/zap/version`

**Response**:
```json
{
  "version": "2.14.0"
}
```

**cURL Example**:
```bash
curl http://localhost:1337/api/zap/version
```

### Scanning Endpoints

#### 1. Start a New Scan

**Endpoint**: `POST /api/scan`

**Note**: ZAP must be running before starting a scan. The scanner will automatically ensure ZAP is running if configured with auto-start.

**Request Body**:
```json
{
  "targetUrl": "http://example.com",
  "scanType": "full"
}
```

**Scan Types**:
- `spider`: Only crawl the site to discover URLs
- `active`: Actively scan for vulnerabilities
- `full`: Both spider and active scan (recommended)

**Response**:
```json
{
  "message": "Scan started successfully",
  "scanId": 1,
  "targetUrl": "http://example.com",
  "scanType": "full"
}
```

**cURL Example**:
```bash
curl -X POST http://localhost:1337/api/scan \
  -H "Content-Type: application/json" \
  -d '{"targetUrl": "http://example.com", "scanType": "full"}'
```

### 2. Get Scan Status

**Endpoint**: `GET /api/scan/:id`

**Response**:
```json
{
  "id": 1,
  "targetUrl": "http://example.com",
  "scanType": "full",
  "status": "running",
  "progress": 45,
  "startedAt": "2025-10-22T10:30:00.000Z",
  "createdAt": "2025-10-22T10:30:00.000Z",
  "updatedAt": "2025-10-22T10:35:00.000Z"
}
```

**Status Values**:
- `pending`: Scan is queued
- `running`: Scan is in progress
- `completed`: Scan finished successfully
- `failed`: Scan encountered an error

**cURL Example**:
```bash
curl http://localhost:1337/api/scan/1
```

### 3. List All Scans

**Endpoint**: `GET /api/scans`

**Response**:
```json
[
  {
    "id": 1,
    "targetUrl": "http://example.com",
    "scanType": "full",
    "status": "completed",
    "progress": 100,
    "startedAt": "2025-10-22T10:30:00.000Z",
    "completedAt": "2025-10-22T10:45:00.000Z"
  }
]
```

**cURL Example**:
```bash
curl http://localhost:1337/api/scans
```

### 4. Get Scan Report

**Endpoint**: `GET /api/scan/:id/report`

**Response**:
```json
{
  "scanId": 1,
  "targetUrl": "http://example.com",
  "scanType": "full",
  "status": "completed",
  "alerts": [
    {
      "sourceid": "1",
      "alert": "Cross Site Scripting (Reflected)",
      "risk": "High",
      "confidence": "Medium",
      "description": "Cross-site Scripting (XSS) is an attack technique...",
      "url": "http://example.com/search",
      "solution": "Phase: Architecture and Design...",
      "cweid": "79",
      "wascid": "8"
    }
  ],
  "summary": {
    "High": 2,
    "Medium": 5,
    "Low": 3,
    "Informational": 1
  },
  "startedAt": "2025-10-22T10:30:00.000Z",
  "completedAt": "2025-10-22T10:45:00.000Z"
}
```

**cURL Example**:
```bash
curl http://localhost:1337/api/scan/1/report
```

## Usage Examples

### JavaScript/Node.js
```javascript
const axios = require('axios');

async function scanWebsite(url) {
  // Start scan
  const startResponse = await axios.post('http://localhost:1337/api/scan', {
    targetUrl: url,
    scanType: 'full'
  });

  const scanId = startResponse.data.scanId;
  console.log(`Scan started with ID: ${scanId}`);

  // Poll for status
  let status = 'running';
  while (status === 'running' || status === 'pending') {
    await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds

    const statusResponse = await axios.get(`http://localhost:1337/api/scan/${scanId}`);
    status = statusResponse.data.status;
    console.log(`Status: ${status}, Progress: ${statusResponse.data.progress}%`);
  }

  // Get report
  if (status === 'completed') {
    const reportResponse = await axios.get(`http://localhost:1337/api/scan/${scanId}/report`);
    console.log('Scan completed!');
    console.log('Vulnerabilities found:', reportResponse.data.summary);
    return reportResponse.data;
  }
}

scanWebsite('http://example.com');
```

### Python
```python
import requests
import time

def scan_website(url):
    # Start scan
    response = requests.post('http://localhost:1337/api/scan', json={
        'targetUrl': url,
        'scanType': 'full'
    })
    scan_id = response.json()['scanId']
    print(f"Scan started with ID: {scan_id}")

    # Poll for status
    status = 'running'
    while status in ['running', 'pending']:
        time.sleep(5)
        response = requests.get(f'http://localhost:1337/api/scan/{scan_id}')
        data = response.json()
        status = data['status']
        print(f"Status: {status}, Progress: {data['progress']}%")

    # Get report
    if status == 'completed':
        response = requests.get(f'http://localhost:1337/api/scan/{scan_id}/report')
        report = response.json()
        print('Scan completed!')
        print('Vulnerabilities found:', report['summary'])
        return report

scan_website('http://example.com')
```

## Configuration

### ZAP Configuration

Edit [config/zap.js](config/zap.js):

```javascript
module.exports.zap = {
  apiKey: process.env.ZAP_API_KEY || '',
  host: process.env.ZAP_HOST || 'localhost',
  port: process.env.ZAP_PORT || 8080,
  apiUrl: process.env.ZAP_API_URL || 'http://localhost:8080',
};
```

### Database Configuration

By default, Sails uses `sails-disk` (file-based storage). For production, configure a real database in [config/datastores.js](config/datastores.js).

## Project Structure

```
├── api/
│   ├── controllers/
│   │   └── ScanController.js      # API endpoints for scan operations
│   ├── models/
│   │   └── Scan.js                # Data model for scan records
│   └── services/
│       └── ZapService.js          # ZAP integration service
├── config/
│   ├── routes.js                  # API route definitions
│   └── zap.js                     # ZAP configuration
├── package.json
└── README.md
```

## Security Considerations

1. **API Key Security**: Never commit your ZAP API key to version control. Use environment variables.

2. **Access Control**: Add authentication/authorization to protect the API endpoints in production.

3. **Target URL Validation**: The scanner validates URL format, but you should add additional checks to ensure only authorized targets are scanned.

4. **Rate Limiting**: Consider adding rate limiting to prevent abuse.

5. **Network Isolation**: Run ZAP in a secure, isolated environment.

## Troubleshooting

### ZAP Connection Issues
- Verify ZAP is running: `curl http://localhost:8080`
- Check API key is correct
- Ensure no firewall is blocking port 8080

### Scan Not Starting
- Check ZAP logs for errors
- Verify target URL is accessible from ZAP instance
- Ensure target URL includes protocol (http:// or https://)

### Long Scan Times
- Large applications can take hours to scan
- Use `spider` scan type first to estimate scope
- Configure ZAP scan policies to limit scope

## License

ISC

## Contributing

Feel free to submit issues and pull requests for improvements.

## Resources

- [OWASP ZAP Documentation](https://www.zaproxy.org/docs/)
- [Sails.js Documentation](https://sailsjs.com/documentation)
- [ZAP Node.js Client](https://www.npmjs.com/package/zaproxy)
