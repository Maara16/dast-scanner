# DAST Scanner Frontend

A modern Next.js frontend for the DAST (Dynamic Application Security Testing) Scanner powered by OWASP ZAP.

## Features

- **Real-time Scan Management**: Start and monitor security scans in real-time
- **Live Progress Tracking**: Watch scan progress with live updates
- **Vulnerability Dashboard**: View detailed vulnerability reports with risk categorization
- **ZAP Status Monitoring**: Check OWASP ZAP daemon status at a glance
- **Responsive Design**: Works seamlessly on desktop and mobile devices
- **Modern UI**: Built with Tailwind CSS for a clean, professional interface

## Tech Stack

- **Next.js 15** - React framework with App Router
- **TypeScript** - Type-safe development
- **Tailwind CSS** - Utility-first CSS framework
- **React Hooks** - Modern React patterns

## Prerequisites

1. **Node.js** (v18 or higher)
2. **DAST Scanner Backend** running on `http://localhost:1337`
3. **OWASP ZAP** daemon running on `http://localhost:8080`

## Installation

1. Install dependencies:
```bash
npm install
```

2. Configure the environment:
```bash
# The .env.local file is already created with default settings
# Backend API URL: http://localhost:1337
```

3. Start the development server:
```bash
npm run dev
```

4. Open your browser and navigate to:
```
http://localhost:3000
```

## Project Structure

```
dast-frontend/
├── app/
│   ├── page.tsx              # Dashboard page
│   ├── scan/
│   │   └── [id]/
│   │       └── page.tsx      # Scan detail page
│   ├── layout.tsx            # Root layout
│   └── globals.css           # Global styles
├── components/
│   ├── ScanForm.tsx          # New scan form component
│   ├── ScanList.tsx          # Scan list table component
│   └── ZapStatus.tsx         # ZAP status indicator
├── lib/
│   └── api.ts                # API client for backend
├── .env.local                # Environment variables
└── README.md
```

## Usage

### Starting a New Scan

1. Enter the target URL (e.g., `https://example.com`)
2. Select scan type:
   - **Spider Only**: Crawls the site to discover URLs
   - **Active Scan Only**: Tests for vulnerabilities (requires prior spidering)
   - **Full Scan**: Complete spider + active scan (recommended)
3. Click "Start Scan"
4. You'll be redirected to the scan detail page

### Monitoring Scans

- The dashboard shows all scans with real-time status updates
- Click "View Details" on any scan to see:
  - Scan progress
  - Vulnerability summary
  - Detailed findings with risk levels
  - Solutions and recommendations

### Viewing Reports

Once a scan completes:
- View the vulnerability summary by risk level (High, Medium, Low, Informational)
- Filter findings by risk category
- Read detailed descriptions and solutions for each vulnerability
- See CWE and WASC IDs for reference

## API Integration

The frontend communicates with the DAST Scanner backend API:

### Endpoints Used

- `GET /api/zap/status` - Check ZAP daemon status
- `GET /api/zap/version` - Get ZAP version
- `POST /api/scan` - Start a new scan
- `GET /api/scans` - List all scans
- `GET /api/scan/:id` - Get scan details
- `GET /api/scan/:id/report` - Get scan report

### Configuration

Edit `.env.local` to change the backend URL:

```env
NEXT_PUBLIC_API_URL=http://localhost:1337
```

## Development

### Running in Development Mode

```bash
npm run dev
```

### Building for Production

```bash
npm run build
npm start
```

### Linting

```bash
npm run lint
```

## Features in Detail

### Dashboard
- Start new scans with a simple form
- View all scans in a sortable table
- Real-time status updates every 5 seconds
- ZAP daemon status indicator

### Scan Detail Page
- Real-time progress tracking
- Scan information (URL, type, status, timestamps)
- Vulnerability summary with visual cards
- Detailed vulnerability list with:
  - Risk level (High, Medium, Low, Informational)
  - Confidence level
  - Description
  - Solution recommendations
  - CWE/WASC IDs
- Filter findings by risk level

### Responsive Design
- Mobile-friendly interface
- Adaptive layouts for different screen sizes
- Optimized for both desktop and mobile viewing

## Troubleshooting

### Backend Connection Issues
- Ensure the DAST Scanner backend is running on `http://localhost:1337`
- Check the `.env.local` file for correct API URL
- Verify CORS is enabled on the backend

### ZAP Not Running
- The ZAP status indicator will show "Stopped" if ZAP is not running
- Start ZAP daemon manually or configure auto-start in the backend
- Ensure ZAP is accessible at `http://localhost:8080`

### Scans Not Starting
- Check that ZAP is running (status indicator should be green)
- Verify the target URL is valid and accessible
- Check browser console for error messages

## Security Considerations

- This frontend is designed for internal use in secure environments
- Add authentication/authorization for production deployments
- Use HTTPS in production
- Implement rate limiting to prevent abuse
- Validate and sanitize all user inputs

## Contributing

Feel free to submit issues and pull requests for improvements.

## License

ISC

## Related Projects

- [DAST Scanner Backend](../DAST%20Scanner) - Sails.js backend API
- [OWASP ZAP](https://www.zaproxy.org/) - Security testing tool

## Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [OWASP ZAP Documentation](https://www.zaproxy.org/docs/)
