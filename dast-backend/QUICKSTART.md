# Quick Start Guide

This guide will help you get the DAST scanner up and running in 5 minutes.

## Step 1: Install Dependencies

```bash
npm install
```

## Step 2: Find Your ZAP Installation Path

Locate where OWASP ZAP is installed on your system:

**Linux:**
- Check `/opt/zaproxy`
- Check `/usr/share/zaproxy`
- Run: `which zap.sh`

**macOS:**
- Usually: `/Applications/OWASP ZAP.app/Contents/Java`

**Windows:**
- Usually: `C:\Program Files\OWASP\Zed Attack Proxy`
- Check Program Files or where you installed ZAP

## Step 3: Configure Environment

Copy the example environment file:
```bash
cp .env.example .env
```

Edit `.env` and set your ZAP path:
```bash
# For Linux (example)
ZAP_PATH=/opt/zaproxy
ZAP_AUTO_START=true

# For macOS (example)
# ZAP_PATH=/Applications/OWASP ZAP.app/Contents/Java
# ZAP_AUTO_START=true

# For Windows (example)
# ZAP_PATH=C:\Program Files\OWASP\Zed Attack Proxy
# ZAP_AUTO_START=true
```

## Step 4: Start the Application

```bash
sails lift
```

The application will:
1. Start on `http://localhost:1337`
2. Automatically start ZAP daemon in the background
3. Be ready to scan!

## Step 5: Run Your First Scan

### Option A: Using cURL

```bash
curl -X POST http://localhost:1337/api/scan \
  -H "Content-Type: application/json" \
  -d '{
    "targetUrl": "http://example.com",
    "scanType": "spider"
  }'
```

### Option B: Using a Simple HTML Form

Create a file called `test.html`:

```html
<!DOCTYPE html>
<html>
<head>
    <title>DAST Scanner Test</title>
</head>
<body>
    <h1>DAST Scanner Test</h1>

    <form id="scanForm">
        <label>Target URL:</label><br>
        <input type="url" id="targetUrl" value="http://example.com" style="width: 400px"><br><br>

        <label>Scan Type:</label><br>
        <select id="scanType">
            <option value="spider">Spider (Quick)</option>
            <option value="active">Active Scan</option>
            <option value="full">Full Scan</option>
        </select><br><br>

        <button type="submit">Start Scan</button>
    </form>

    <div id="result"></div>

    <script>
        document.getElementById('scanForm').addEventListener('submit', async (e) => {
            e.preventDefault();

            const targetUrl = document.getElementById('targetUrl').value;
            const scanType = document.getElementById('scanType').value;

            const response = await fetch('http://localhost:1337/api/scan', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ targetUrl, scanType })
            });

            const data = await response.json();
            document.getElementById('result').innerHTML = '<pre>' + JSON.stringify(data, null, 2) + '</pre>';
        });
    </script>
</body>
</html>
```

Open `test.html` in your browser and submit the form!

## Step 6: Check Scan Progress

Get the scan ID from the response and check its status:

```bash
curl http://localhost:1337/api/scan/1
```

## Step 7: Get Scan Results

Once the scan is complete (status: "completed"):

```bash
curl http://localhost:1337/api/scan/1/report
```

## Common Commands

### Check if ZAP is Running
```bash
curl http://localhost:1337/api/zap/status
```

### Manually Start ZAP
```bash
curl -X POST http://localhost:1337/api/zap/start
```

### Manually Stop ZAP
```bash
curl -X POST http://localhost:1337/api/zap/stop
```

### List All Scans
```bash
curl http://localhost:1337/api/scans
```

## Troubleshooting

### Problem: "ZAP is not running and could not be started"

**Solution:**
1. Check that `ZAP_PATH` in `.env` is correct
2. Verify ZAP is installed at that location
3. Make sure `zap.sh` (Linux/macOS) or `zap.bat` (Windows) exists in that directory
4. Try starting ZAP manually first to ensure it works

### Problem: "Failed to auto-start ZAP daemon"

**Solution:**
1. Check file permissions on the ZAP directory
2. Try running the ZAP command directly:
   - Linux/macOS: `/path/to/zap.sh -daemon -port 8080`
   - Windows: `C:\path\to\zap.bat -daemon -port 8080`
3. Check the application logs for specific error messages

### Problem: Scan takes forever

**Solution:**
- Start with `spider` scan type first to see how many pages are discovered
- Large sites can take hours to scan completely
- Use `spider` only for initial testing, then `full` for comprehensive security testing

## Next Steps

- Read the full [README.md](README.md) for detailed API documentation
- Configure scan policies in ZAP for more focused scans
- Set up authentication in ZAP for scanning protected applications
- Integrate the scanner into your CI/CD pipeline

## Need Help?

Check the main README.md file for:
- Complete API documentation
- Advanced configuration options
- Security considerations
- Full troubleshooting guide
