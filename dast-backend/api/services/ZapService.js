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
   * Retry a function with exponential backoff
   * @param {Function} fn - Function to retry
   * @param {number} maxRetries - Maximum number of retries
   * @param {number} initialDelay - Initial delay in ms
   * @param {string} operationName - Name of the operation for logging
   * @returns {Promise<any>} Result of the function
   */
  async retryWithBackoff(fn, maxRetries = 3, initialDelay = 1000, operationName = 'operation') {
    let lastError;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error;

        // Check if error is retryable (socket hang up, ECONNRESET, timeout, etc.)
        const isRetryable =
          (error.message && error.message.includes('socket hang up')) ||
          (error.message && error.message.includes('ECONNRESET')) ||
          (error.message && error.message.includes('ECONNREFUSED')) ||
          (error.message && error.message.includes('ETIMEDOUT')) ||
          (error.message && error.message === 'Error') || // Generic ZAP API errors
          error.code === 'ECONNRESET' ||
          error.code === 'ECONNREFUSED' ||
          error.code === 'ETIMEDOUT' ||
          error.code === 'EPIPE';

        if (!isRetryable || attempt === maxRetries) {
          throw error;
        }

        const delay = initialDelay * Math.pow(2, attempt);
        sails.log.warn(`${operationName} failed (attempt ${attempt + 1}/${maxRetries + 1}): ${error.message}. Retrying in ${delay}ms...`);
        await this.sleep(delay);
      }
    }

    throw lastError;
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
          timeout: 10000,
          headers: {
            'Connection': 'keep-alive'
          }
        });
        return; // ZAP is ready
      } catch (unusedError) {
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
        timeout: 10000,
        headers: {
          'Connection': 'keep-alive'
        }
      });
      return true;
    } catch (unusedError) {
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
    return await this.retryWithBackoff(async () => {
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
    }, 3, 1000, 'Get spider status');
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
    return await this.retryWithBackoff(async () => {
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
    }, 3, 1000, 'Get active scan status');
  },

  /**
   * Get scan alerts/vulnerabilities
   * @param {string} targetUrl - URL that was scanned
   * @returns {Promise<Array>} Array of alerts
   */
  async getAlerts(targetUrl) {
    return await this.retryWithBackoff(async () => {
      try {
        const zaproxy = this.getClient();
        const alerts = await zaproxy.core.alerts({ baseurl: targetUrl });
        return alerts;
      } catch (error) {
        sails.log.error('Error getting alerts:', error);
        throw error;
      }
    }, 3, 1000, 'Get alerts');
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
    return await this.retryWithBackoff(async () => {
      try {
        const zaproxy = this.getClient();
        const summary = await zaproxy.core.alertsSummary({ baseurl: baseurl });
        return summary;
      } catch (error) {
        sails.log.error('Error getting alerts summary:', error);
        throw error;
      }
    }, 3, 1000, 'Get alerts summary');
  },

  /**
   * Perform a complete scan (spider + active scan)
   * @param {string} targetUrl - URL to scan
   * @param {Function} progressCallback - Optional callback for progress updates
   * @param {Object} checkpoint - Optional checkpoint data to resume from
   * @returns {Promise<Object>} Scan results with alerts
   */
  async performFullScan(targetUrl, progressCallback, checkpoint = null) {
    try {
      let spiderScanId = checkpoint && checkpoint.spiderScanId;
      let activeScanId = checkpoint && checkpoint.activeScanId;
      let currentPhase = checkpoint && checkpoint.phase ? checkpoint.phase : 'spider';

      sails.log.info(`Starting full scan for: ${targetUrl}${checkpoint ? ' (resuming from checkpoint)' : ''}`);

      // Step 1: Spider scan
      if (currentPhase === 'spider') {
        if (!spiderScanId) {
          spiderScanId = await this.startSpider(targetUrl);
          // Save checkpoint
          if (progressCallback) {
            progressCallback({
              phase: 'spider',
              progress: 0,
              checkpoint: { phase: 'spider', spiderScanId }
            });
          }
        } else {
          sails.log.info(`Resuming spider scan with ID: ${spiderScanId}`);
        }

        // Wait for spider to complete with better error handling
        let spiderProgress = 0;
        let consecutiveErrors = 0;
        const maxConsecutiveErrors = 10; // Increased for better resilience

        while (spiderProgress < 100) {
          await this.sleep(3000);

          try {
            spiderProgress = await this.getSpiderStatus(spiderScanId);
            consecutiveErrors = 0; // Reset error counter on success

            if (progressCallback) {
              progressCallback({
                phase: 'spider',
                progress: spiderProgress,
                checkpoint: { phase: 'spider', spiderScanId }
              });
            }
            sails.log.info(`Spider progress: ${spiderProgress}%`);
          } catch (error) {
            consecutiveErrors++;
            sails.log.warn(`Error checking spider progress (${consecutiveErrors}/${maxConsecutiveErrors}):`, error.message);

            if (consecutiveErrors >= maxConsecutiveErrors) {
              // Save checkpoint before throwing
              if (progressCallback) {
                progressCallback({
                  phase: 'spider',
                  progress: spiderProgress,
                  checkpoint: { phase: 'spider', spiderScanId }
                });
              }
              throw new Error(`Failed to get spider status after ${maxConsecutiveErrors} consecutive attempts`);
            }
            // Continue loop to retry
          }
        }

        sails.log.info('Spider scan completed');
        currentPhase = 'active';
      }

      // Step 2: Active scan
      if (currentPhase === 'active') {
        if (!activeScanId) {
          activeScanId = await this.startActiveScan(targetUrl);
          // Save checkpoint
          if (progressCallback) {
            progressCallback({
              phase: 'active',
              progress: 0,
              checkpoint: { phase: 'active', spiderScanId, activeScanId }
            });
          }
        } else {
          sails.log.info(`Resuming active scan with ID: ${activeScanId}`);
        }

        // Wait for active scan to complete with better error handling
        let activeScanProgress = 0;
        let consecutiveErrors = 0;
        const maxConsecutiveErrors = 10;

        while (activeScanProgress < 100) {
          await this.sleep(5000);

          try {
            activeScanProgress = await this.getActiveScanStatus(activeScanId);
            consecutiveErrors = 0; // Reset error counter on success

            if (progressCallback) {
              progressCallback({
                phase: 'active',
                progress: activeScanProgress,
                checkpoint: { phase: 'active', spiderScanId, activeScanId }
              });
            }
            sails.log.info(`Active scan progress: ${activeScanProgress}%`);
          } catch (error) {
            consecutiveErrors++;
            sails.log.warn(`Error checking active scan progress (${consecutiveErrors}/${maxConsecutiveErrors}):`, error.message);

            if (consecutiveErrors >= maxConsecutiveErrors) {
              // Save checkpoint before throwing
              if (progressCallback) {
                progressCallback({
                  phase: 'active',
                  progress: activeScanProgress,
                  checkpoint: { phase: 'active', spiderScanId, activeScanId }
                });
              }
              throw new Error(`Failed to get active scan status after ${maxConsecutiveErrors} consecutive attempts`);
            }
            // Continue loop to retry
          }
        }

        sails.log.info('Active scan completed');
      }

      // Step 3: Get results with retry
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
