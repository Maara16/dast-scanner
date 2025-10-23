# DAST Scanner - Complete Setup Guide

This guide will help you set up the complete DAST Scanner system with both backend and frontend.

## System Architecture

```
┌─────────────────┐      ┌──────────────────┐      ┌─────────────────┐
│   Next.js UI    │─────▶│  Sails.js API    │─────▶│   OWASP ZAP     │
│  (Port 3000)    │      │  (Port 1337)     │      │  (Port 8080)    │
└─────────────────┘      └──────────────────┘      └─────────────────┘
```

## Prerequisites

- Node.js v18 or higher
- OWASP ZAP installed
- Git (optional)

## Step-by-Step Setup

### 1. Start OWASP ZAP

First, ensure ZAP is running in daemon mode:

```bash
zap.sh -daemon -host 0.0.0.0 -port 8080 -config api.addrs.addr.name=.* -config api.addrs.addr.regex=true -config api.disablekey=true
```

Wait for the message:
```
ZAP is now listening on 0.0.0.0:8080
```

### 2. Start the Backend (Sails.js)

Open a new terminal and navigate to the backend directory:

```bash
cd "/home/maara/Project/vigilnz/DAST Scanner"
```

Install dependencies (if not already done):
```bash
npm install
```

Start the backend server:
```bash
npm start
# or for development with auto-reload:
sails lift
```

The backend should now be running on `http://localhost:1337`

Verify it's working:
```bash
curl http://localhost:1337/api/zap/status
```

### 3. Start the Frontend (Next.js)

Open a new terminal and navigate to the frontend directory:

```bash
cd /home/maara/Project/vigilnz/dast-frontend
```

Install dependencies (if not already done):
```bash
npm install
```

Start the development server:
```bash
npm run dev
```

The frontend should now be running on `http://localhost:3000`

### 4. Access the Application

Open your browser and go to:
```
http://localhost:3000
```

You should see:
- The DAST Scanner dashboard
- A green "ZAP Status: Running" indicator
- A form to start new scans

## Quick Test

1. In the frontend, enter a test URL: `http://testphp.vulnweb.com`
2. Select "Full Scan"
3. Click "Start Scan"
4. Watch the scan progress in real-time
5. View the vulnerability report when complete

## Production Deployment

### Backend Configuration

Edit `.env` in the backend:
```env
# Production settings
ZAP_HOST=localhost
ZAP_PORT=8080
ZAP_API_URL=http://localhost:8080
ZAP_AUTO_START=false
ZAP_AUTO_STOP=false
```

Build and run:
```bash
cd "/home/maara/Project/vigilnz/DAST Scanner"
NODE_ENV=production npm start
```

### Frontend Configuration

Edit `.env.production` in the frontend:
```env
NEXT_PUBLIC_API_URL=http://your-backend-domain.com
```

Build and run:
```bash
cd /home/maara/Project/vigilnz/dast-frontend
npm run build
npm start
```

## Troubleshooting

### ZAP Not Connecting

**Problem**: Frontend shows "ZAP Status: Stopped"

**Solutions**:
- Verify ZAP is running: `ps aux | grep zap`
- Check ZAP is accessible: `curl http://localhost:8080`
- Restart ZAP daemon

### Backend Connection Error

**Problem**: Frontend can't reach backend API

**Solutions**:
- Verify backend is running: `curl http://localhost:1337/api/zap/status`
- Check `.env.local` has correct API URL
- Ensure no firewall blocking port 1337

### CORS Errors

**Problem**: Browser shows CORS errors in console

**Solutions**:
- Ensure backend CORS is configured in `config/security.js`
- Add frontend URL to allowed origins
- Restart backend after changes

### Scan Fails to Start

**Problem**: Scan stays in "pending" status

**Solutions**:
- Check ZAP is running and accessible
- Verify target URL is reachable
- Check backend logs for errors
- Ensure ZAP has internet connectivity (if scanning external sites)

## Development Tips

### Hot Reload

Both backend and frontend support hot reload:
- **Backend**: Use `sails lift` instead of `npm start`
- **Frontend**: `npm run dev` has hot reload by default

### API Testing

Test backend endpoints with curl:

```bash
# Check ZAP status
curl http://localhost:1337/api/zap/status

# Start a scan
curl -X POST http://localhost:1337/api/scan \
  -H "Content-Type: application/json" \
  -d '{"targetUrl": "http://testphp.vulnweb.com", "scanType": "full"}'

# List all scans
curl http://localhost:1337/api/scans

# Get scan details
curl http://localhost:1337/api/scan/1
```

### Database

The backend uses `sails-disk` by default (file-based storage). For production, configure a real database in `config/datastores.js`.

Data is stored in:
```
/home/maara/Project/vigilnz/DAST Scanner/.tmp/localDiskDb.db
```

## Security Notes

⚠️ **Important Security Considerations**:

1. **API Authentication**: Add authentication before deploying to production
2. **Target Validation**: Ensure users can only scan authorized targets
3. **Rate Limiting**: Implement rate limiting to prevent abuse
4. **HTTPS**: Use HTTPS in production
5. **API Keys**: If using ZAP API key, store it securely
6. **Network Isolation**: Run ZAP in an isolated network environment

## Architecture Details

### Backend (Sails.js)
- **Port**: 1337
- **Database**: sails-disk (development) / PostgreSQL recommended (production)
- **API**: RESTful endpoints
- **ZAP Integration**: Node.js ZAP client

### Frontend (Next.js)
- **Port**: 3000
- **Framework**: Next.js 15 with App Router
- **Styling**: Tailwind CSS
- **State**: React Hooks
- **Polling**: 5-second intervals for scan updates

### OWASP ZAP
- **Port**: 8080
- **Mode**: Daemon (headless)
- **API**: REST API
- **Scans**: Spider, Active, Full

## Maintenance

### Updating Dependencies

**Backend**:
```bash
cd "/home/maara/Project/vigilnz/DAST Scanner"
npm update
```

**Frontend**:
```bash
cd /home/maara/Project/vigilnz/dast-frontend
npm update
```

### Clearing Old Scans

Scans are stored in the database. To clear old data:
```bash
rm "/home/maara/Project/vigilnz/DAST Scanner/.tmp/localDiskDb.db"
```

Then restart the backend.

## Support

For issues or questions:
- Check the troubleshooting section above
- Review backend logs
- Check browser console for frontend errors
- Consult OWASP ZAP documentation

## Next Steps

1. ✅ Set up authentication and authorization
2. ✅ Configure production database
3. ✅ Add email notifications for scan completion
4. ✅ Implement scan scheduling
5. ✅ Add export functionality (PDF, JSON, XML)
6. ✅ Create user roles and permissions
