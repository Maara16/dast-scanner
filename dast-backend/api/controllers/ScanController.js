/**
 * ScanController
 *
 * @description :: Server-side actions for handling DAST scans
 */

module.exports = {

  /**
   * Start a new security scan
   * POST /api/scan
   *
   * @param {string} targetUrl - URL to scan (required)
   * @param {string} scanType - Type of scan: 'spider', 'active', or 'full' (default: 'full')
   */
  startScan: async function (req, res) {
    try {
      const { targetUrl, scanType = 'full' } = req.body;

      // Validate input
      if (!targetUrl) {
        return res.badRequest({ error: 'targetUrl is required' });
      }

      // Validate URL format
      try {
        new URL(targetUrl);
      } catch (error) {
        return res.badRequest({ error: 'Invalid URL format' });
      }

      // Ensure ZAP is running (will start if configured with auto-start)
      try {
        await ZapService.ensureZapRunning();
      } catch (error) {
        return res.serverError({
          error: 'ZAP is not running and could not be started',
          details: error.message,
          help: 'Please start ZAP manually or configure ZAP_PATH for auto-start'
        });
      }

      // Create scan record
      const scan = await Scan.create({
        targetUrl,
        scanType,
        status: 'pending',
        startedAt: new Date()
      }).fetch();

      // Start scan asynchronously
      module.exports._performScan(scan.id, targetUrl, scanType);

      return res.ok({
        message: 'Scan started successfully',
        scanId: scan.id,
        targetUrl,
        scanType
      });

    } catch (error) {
      sails.log.error('Error starting scan:', error);
      return res.serverError({ error: 'Failed to start scan' });
    }
  },

  /**
   * Get scan status and results
   * GET /api/scan/:id
   */
  getScan: async function (req, res) {
    try {
      const scanId = req.params.id;

      const scan = await Scan.findOne({ id: scanId });

      if (!scan) {
        return res.notFound({ error: 'Scan not found' });
      }

      return res.ok(scan);

    } catch (error) {
      sails.log.error('Error getting scan:', error);
      return res.serverError({ error: 'Failed to retrieve scan' });
    }
  },

  /**
   * Get all scans
   * GET /api/scans
   */
  listScans: async function (req, res) {
    try {
      const scans = await Scan.find().sort('createdAt DESC');
      return res.ok(scans);
    } catch (error) {
      sails.log.error('Error listing scans:', error);
      return res.serverError({ error: 'Failed to retrieve scans' });
    }
  },

  /**
   * Get scan report
   * GET /api/scan/:id/report
   */
  getReport: async function (req, res) {
    try {
      const scanId = req.params.id;

      const scan = await Scan.findOne({ id: scanId });

      if (!scan) {
        return res.notFound({ error: 'Scan not found' });
      }

      if (scan.status !== 'completed') {
        return res.badRequest({
          error: 'Scan is not completed yet',
          status: scan.status
        });
      }

      return res.ok({
        scanId: scan.id,
        targetUrl: scan.targetUrl,
        scanType: scan.scanType,
        status: scan.status,
        alerts: scan.alerts,
        summary: scan.summary,
        startedAt: scan.startedAt,
        completedAt: scan.completedAt
      });

    } catch (error) {
      sails.log.error('Error getting report:', error);
      return res.serverError({ error: 'Failed to retrieve report' });
    }
  },

  /**
   * Internal method to perform the actual scan
   * @private
   */
  _performScan: async function (scanId, targetUrl, scanType) {
    try {
      // Update scan status to running
      await Scan.updateOne({ id: scanId }).set({
        status: 'running'
      });

      let results;

      switch (scanType) {
        case 'spider':
          const spiderScanId = await ZapService.startSpider(targetUrl);
          let spiderProgress = 0;
          while (spiderProgress < 100) {
            await ZapService.sleep(2000);
            spiderProgress = await ZapService.getSpiderStatus(spiderScanId);
            await Scan.updateOne({ id: scanId }).set({
              progress: spiderProgress
            });
          }
          results = {
            spiderScanId,
            alerts: await ZapService.getAlerts(targetUrl),
            summary: await ZapService.getAlertsSummary()
          };
          break;

        case 'active':
          const activeScanId = await ZapService.startActiveScan(targetUrl);
          let activeProgress = 0;
          while (activeProgress < 100) {
            await ZapService.sleep(5000);
            activeProgress = await ZapService.getActiveScanStatus(activeScanId);
            await Scan.updateOne({ id: scanId }).set({
              progress: activeProgress
            });
          }
          results = {
            activeScanId,
            alerts: await ZapService.getAlerts(targetUrl),
            summary: await ZapService.getAlertsSummary()
          };
          break;

        case 'full':
        default:
          results = await ZapService.performFullScan(targetUrl, async (progress) => {
            const percentage = progress.phase === 'spider'
              ? progress.progress / 2
              : 50 + (progress.progress / 2);
            await Scan.updateOne({ id: scanId }).set({
              progress: percentage
            });
          });
          break;
      }

      // Update scan with results
      await Scan.updateOne({ id: scanId }).set({
        status: 'completed',
        alerts: results.alerts,
        summary: results.summary,
        completedAt: new Date(),
        progress: 100
      });

      sails.log.info(`Scan ${scanId} completed successfully`);

    } catch (error) {
      sails.log.error(`Error performing scan ${scanId}:`, error);
      await Scan.updateOne({ id: scanId }).set({
        status: 'failed',
        error: error.message,
        completedAt: new Date()
      });
    }
  }

};
