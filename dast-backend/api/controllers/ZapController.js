/**
 * ZapController
 *
 * @description :: Server-side actions for managing ZAP daemon
 */

module.exports = {

  /**
   * Start ZAP daemon
   * POST /api/zap/start
   */
  start: async function (req, res) {
    try {
      const isRunning = await ZapService.isZapRunning();

      if (isRunning) {
        return res.ok({
          message: 'ZAP is already running',
          status: 'running'
        });
      }

      await ZapService.startZapDaemon();

      return res.ok({
        message: 'ZAP daemon started successfully',
        status: 'running',
        host: sails.config.zap.host,
        port: sails.config.zap.port
      });

    } catch (error) {
      sails.log.error('Error starting ZAP daemon:', error);
      return res.serverError({
        error: 'Failed to start ZAP daemon',
        details: error.message
      });
    }
  },

  /**
   * Stop ZAP daemon
   * POST /api/zap/stop
   */
  stop: async function (req, res) {
    try {
      await ZapService.stopZapDaemon();

      return res.ok({
        message: 'ZAP daemon stopped successfully',
        status: 'stopped'
      });

    } catch (error) {
      sails.log.error('Error stopping ZAP daemon:', error);
      return res.serverError({
        error: 'Failed to stop ZAP daemon',
        details: error.message
      });
    }
  },

  /**
   * Get ZAP status
   * GET /api/zap/status
   */
  status: async function (req, res) {
    try {
      const isRunning = await ZapService.isZapRunning();

      return res.ok({
        status: isRunning ? 'running' : 'stopped',
        host: sails.config.zap.host,
        port: sails.config.zap.port,
        zapPath: sails.config.zap.zapPath,
        autoStart: sails.config.zap.autoStart
      });

    } catch (error) {
      sails.log.error('Error checking ZAP status:', error);
      return res.serverError({
        error: 'Failed to check ZAP status',
        details: error.message
      });
    }
  },

  /**
   * Get ZAP version
   * GET /api/zap/version
   */
  version: async function (req, res) {
    try {
      const isRunning = await ZapService.isZapRunning();

      if (!isRunning) {
        return res.badRequest({
          error: 'ZAP is not running'
        });
      }

      const zaproxy = ZapService.getClient();
      const version = await zaproxy.core.version();

      return res.ok({
        version
      });

    } catch (error) {
      sails.log.error('Error getting ZAP version:', error);
      return res.serverError({
        error: 'Failed to get ZAP version',
        details: error.message
      });
    }
  }

};
