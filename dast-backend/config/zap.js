/**
 * ZAP Configuration
 * (sails.config.zap)
 *
 * Configuration for OWASP ZAP scanner connection
 */

module.exports.zap = {

  // ZAP API Key - IMPORTANT: Set this in your environment variables
  apiKey: process.env.ZAP_API_KEY || 'dast-scanner-key-12345',

  // ZAP proxy host
  host: process.env.ZAP_HOST || 'localhost',

  // ZAP proxy port
  port: parseInt(process.env.ZAP_PORT) || 8080,

  // ZAP API URL (if different from proxy)
  apiUrl: process.env.ZAP_API_URL || 'http://localhost:8080',

  // Path to ZAP installation directory
  // Examples:
  // Linux: '/opt/zaproxy' or '/usr/share/zaproxy'
  // macOS: '/Applications/OWASP ZAP.app/Contents/Java'
  // Windows: 'C:\\Program Files\\OWASP\\Zed Attack Proxy'
  zapPath: process.env.ZAP_PATH || null,

  // Auto-start ZAP daemon on server start
  autoStart: process.env.ZAP_AUTO_START === 'true' || false,

  // Auto-stop ZAP daemon on server stop
  autoStop: process.env.ZAP_AUTO_STOP === 'true' || true,

};
