/**
 * ZapService.js
 *
 * Service for interacting with OWASP ZAP scanner
 */

const ZapClient = require('zaproxy');
const { spawn } = require('child_process');
const path = require('path');
const axios = require('axios');

module.exports = {

  zapProcess: null,
  zapReady: false,

  /**
   * Initialize ZAP client connection
   * @returns {ZapClient} ZAP client instance
   */
  getClient() {
    const zapOptions = {
      apiKey: sails.config.zap.apiKey,
      proxy: {
        host: sails.config.zap.host,
        port: sails.config.zap.port,
      }
    };
    return new ZapClient(zapOptions);
  },

  /**
   * Start ZAP locally in daemon mode
   * @returns {Promise<void>}
   */
  async startZapDaemon() {
    if (this.zapProcess && !this.zapProcess.killed) {
      sails.log.info('ZAP is already running');
      return;
    }

    const zapPath = sails.config.zap.zapPath;
    const port = sails.config.zap.port;
    const apiKey = sails.config.zap.apiKey;

    if (!zapPath) {
      throw new Error('ZAP_PATH is not configured. Please set the path to your ZAP installation.');
    }

    sails.log.info('Starting ZAP daemon...');

    // Determine the ZAP executable based on platform
    let zapCommand;
    const isWindows = process.platform === 'win32';

    if (isWindows) {
      zapCommand = path.join(zapPath, 'zap.bat');
    } else {
      zapCommand = path.join(zapPath, 'zap.sh');
    }

    // Start ZAP in daemon mode
    const args = [
      '-daemon',
      '-port', port.toString(),
      '-config', `api.key=${apiKey}`,
      '-config', 'api.addrs.addr.name=.*',
      '-config', 'api.addrs.addr.regex=true'
    ];

    this.zapProcess = spawn(zapCommand, args, {
      detached: false,
      stdio: ['ignore', 'pipe', 'pipe']
    });

    this.zapProcess.stdout.on('data', (data) => {
      sails.log.debug(`ZAP stdout: ${data}`);
    });

    this.zapProcess.stderr.on('data', (data) => {
      sails.log.debug(`ZAP stderr: ${data}`);
    });

    this.zapProcess.on('error', (error) => {
      sails.log.error('Failed to start ZAP:', error);
    });

    this.zapProcess.on('exit', (code) => {
      sails.log.info(`ZAP process exited with code ${code}`);
      this.zapReady = false;
    });

    // Wait for ZAP to be ready
    await this.waitForZapReady();
    this.zapReady = true;
    sails.log.info('ZAP daemon started successfully');
  },

  /**
   * Wait for ZAP to be ready by checking API endpoint
   * @param {number} maxAttempts - Maximum number of attempts
   * @param {number} interval - Interval between attempts in ms
   * @returns {Promise<void>}
   */
  async waitForZapReady(maxAttempts = 60, interval = 2000) {
    const zapUrl = `http://${sails.config.zap.host}:${sails.config.zap.port}`;

    for (let i = 0; i < maxAttempts; i++) {
      try {
        await axios.get(`${zapUrl}/JSON/core/view/version/`, {
          params: { apikey: sails.config.zap.apiKey },
          timeout: 5000
        });
        return; // ZAP is ready
      } catch (error) {
        sails.log.debug(`Waiting for ZAP to start... (attempt ${i + 1}/${maxAttempts})`);
        await this.sleep(interval);
      }
    }

    throw new Error('ZAP failed to start within the expected time');
  },

  /**
   * Stop ZAP daemon
   * @returns {Promise<void>}
   */
  async stopZapDaemon() {
    if (!this.zapProcess || this.zapProcess.killed) {
      sails.log.info('ZAP is not running');
      return;
    }

    sails.log.info('Stopping ZAP daemon...');

    try {
      // Try graceful shutdown first
      const zaproxy = this.getClient();
      await zaproxy.core.shutdown();
      await this.sleep(2000);
    } catch (error) {
      sails.log.warn('Could not shutdown ZAP gracefully, killing process:', error.message);
      this.zapProcess.kill('SIGTERM');

      // Force kill if still running after 5 seconds
      setTimeout(() => {
        if (this.zapProcess && !this.zapProcess.killed) {
          this.zapProcess.kill('SIGKILL');
        }
      }, 5000);
    }

    this.zapReady = false;
    this.zapProcess = null;
    sails.log.info('ZAP daemon stopped');
  },

  /**
   * Check if ZAP is running
   * @returns {Promise<boolean>}
   */
  async isZapRunning() {
    try {
      const zapUrl = `http://${sails.config.zap.host}:${sails.config.zap.port}`;
      await axios.get(`${zapUrl}/JSON/core/view/version/`, {
        params: { apikey: sails.config.zap.apiKey },
        timeout: 3000
      });
      return true;
    } catch (error) {
      return false;
    }
  },

  /**
   * Ensure ZAP is running, start if needed
   * @returns {Promise<void>}
   */
  async ensureZapRunning() {
    const isRunning = await this.isZapRunning();
    if (!isRunning) {
      await this.startZapDaemon();
    }
  },

  /**
   * Start a spider scan on the target URL
   * @param {string} targetUrl - URL to scan
   * @returns {Promise<string>} Spider scan ID
   */
  async startSpider(targetUrl) {
    try {
      const zaproxy = this.getClient();
      const response = await zaproxy.spider.scan({ url: targetUrl });
      // ZAP returns { scan: 'id' } format
      const scanId = response.scan || response;
      sails.log.info(`Spider scan started with ID: ${scanId}`);
      return scanId;
    } catch (error) {
      sails.log.error('Error starting spider scan:', error);
      throw error;
    }
  },

  /**
   * Get spider scan status
   * @param {string} scanId - Spider scan ID
   * @returns {Promise<number>} Scan progress percentage
   */
  async getSpiderStatus(scanId) {
    try {
      const zaproxy = this.getClient();
      const response = await zaproxy.spider.status({ scanid: scanId });
      // ZAP returns { status: 'percentage' } format
      const status = response.status !== undefined ? response.status : response;
      const percentage = parseInt(status);
      return isNaN(percentage) ? 0 : percentage;
    } catch (error) {
      sails.log.error('Error getting spider status:', error);
      throw error;
    }
  },

  /**
   * Start an active scan on the target URL
   * @param {string} targetUrl - URL to scan
   * @returns {Promise<string>} Active scan ID
   */
  async startActiveScan(targetUrl) {
    try {
      const zaproxy = this.getClient();
      const scanId = await zaproxy.ascan.scan({ url: targetUrl });
      sails.log.info(`Active scan started with ID: ${scanId}`);
      return scanId;
    } catch (error) {
      sails.log.error('Error starting active scan:', error);
      throw error;
    }
  },

  /**
   * Get active scan status
   * @param {string} scanId - Active scan ID
   * @returns {Promise<number>} Scan progress percentage
   */
  async getActiveScanStatus(scanId) {
    try {
      const zaproxy = this.getClient();
      const response = await zaproxy.ascan.status({ scanid: scanId });
      // ZAP returns { status: 'percentage' } format
      const status = response.status !== undefined ? response.status : response;
      const percentage = parseInt(status);
      return isNaN(percentage) ? 0 : percentage;
    } catch (error) {
      sails.log.error('Error getting active scan status:', error);
      throw error;
    }
  },

  /**
   * Get scan alerts/vulnerabilities
   * @param {string} targetUrl - URL that was scanned
   * @returns {Promise<Array>} Array of alerts
   */
  async getAlerts(targetUrl) {
    try {
      const zaproxy = this.getClient();
      const alerts = await zaproxy.core.alerts({ baseurl: targetUrl });
      return alerts;
    } catch (error) {
      sails.log.error('Error getting alerts:', error);
      throw error;
    }
  },

  /**
   * Generate HTML report
   * @returns {Promise<string>} HTML report content
   */
  async generateHtmlReport() {
    try {
      const zaproxy = this.getClient();
      const report = await zaproxy.core.htmlreport();
      return report;
    } catch (error) {
      sails.log.error('Error generating HTML report:', error);
      throw error;
    }
  },

  /**
   * Get summary of all alerts
   * @param {string} baseurl - Optional base URL to filter alerts
   * @returns {Promise<Object>} Alert summary
   */
  async getAlertsSummary(baseurl = '') {
    try {
      const zaproxy = this.getClient();
      const summary = await zaproxy.core.alertsSummary({ baseurl: baseurl });
      return summary;
    } catch (error) {
      sails.log.error('Error getting alerts summary:', error);
      throw error;
    }
  },

  /**
   * Perform a complete scan (spider + active scan)
   * @param {string} targetUrl - URL to scan
   * @param {Function} progressCallback - Optional callback for progress updates
   * @returns {Promise<Object>} Scan results with alerts
   */
  async performFullScan(targetUrl, progressCallback) {
    try {
      sails.log.info(`Starting full scan for: ${targetUrl}`);

      // Step 1: Spider scan
      const spiderScanId = await this.startSpider(targetUrl);

      // Wait for spider to complete
      let spiderProgress = 0;
      while (spiderProgress < 100) {
        await this.sleep(2000);
        spiderProgress = await this.getSpiderStatus(spiderScanId);
        if (progressCallback) {
          progressCallback({ phase: 'spider', progress: spiderProgress });
        }
        sails.log.info(`Spider progress: ${spiderProgress}%`);
      }

      sails.log.info('Spider scan completed');

      // Step 2: Active scan
      const activeScanId = await this.startActiveScan(targetUrl);

      // Wait for active scan to complete
      let activeScanProgress = 0;
      while (activeScanProgress < 100) {
        await this.sleep(5000);
        activeScanProgress = await this.getActiveScanStatus(activeScanId);
        if (progressCallback) {
          progressCallback({ phase: 'active', progress: activeScanProgress });
        }
        sails.log.info(`Active scan progress: ${activeScanProgress}%`);
      }

      sails.log.info('Active scan completed');

      // Step 3: Get results
      const alerts = await this.getAlerts(targetUrl);
      const summary = await this.getAlertsSummary(targetUrl);

      return {
        targetUrl,
        spiderScanId,
        activeScanId,
        alerts,
        summary,
        completedAt: new Date()
      };

    } catch (error) {
      sails.log.error('Error performing full scan:', error);
      throw error;
    }
  },

  /**
   * Helper function to sleep
   * @param {number} ms - Milliseconds to sleep
   * @returns {Promise}
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

};
