/**
 * Route Mappings
 * (sails.config.routes)
 *
 * Your routes tell Sails what to do each time it receives a request.
 *
 * For more information on configuring custom routes, check out:
 * https://sailsjs.com/anatomy/config/routes-js
 */

module.exports.routes = {

  // ZAP daemon management routes
  'POST /api/zap/start': 'ZapController.start',
  'POST /api/zap/stop': 'ZapController.stop',
  'GET /api/zap/status': 'ZapController.status',
  'GET /api/zap/version': 'ZapController.version',

  // Scan routes
  'POST /api/scan': 'ScanController.startScan',
  'GET /api/scan/:id': 'ScanController.getScan',
  'GET /api/scans': 'ScanController.listScans',
  'GET /api/scan/:id/report': 'ScanController.getReport',
  'POST /api/scan/:id/resume': 'ScanController.resumeScan',

};
