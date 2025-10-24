/**
 * Scan.js
 *
 * @description :: Model for storing DAST scan information and results
 */

module.exports = {

  attributes: {

    // Target URL being scanned
    targetUrl: {
      type: 'string',
      required: true,
      description: 'The URL to be scanned for vulnerabilities'
    },

    // Type of scan: spider, active, or full
    scanType: {
      type: 'string',
      isIn: ['spider', 'active', 'full'],
      defaultsTo: 'full',
      description: 'Type of scan to perform'
    },

    // Current status of the scan
    status: {
      type: 'string',
      isIn: ['pending', 'running', 'completed', 'failed'],
      defaultsTo: 'pending',
      description: 'Current status of the scan'
    },

    // Progress percentage (0-100)
    progress: {
      type: 'number',
      defaultsTo: 0,
      min: 0,
      max: 100,
      description: 'Scan progress percentage'
    },

    // Scan alerts/vulnerabilities found
    alerts: {
      type: 'json',
      description: 'Array of security alerts found during the scan'
    },

    // Summary of alerts
    summary: {
      type: 'json',
      description: 'Summary of alerts by risk level'
    },

    // Error message if scan failed
    error: {
      type: 'string',
      description: 'Error message if scan failed'
    },

    // Checkpoint data for resuming failed scans
    checkpoint: {
      type: 'json',
      description: 'Checkpoint data including scan IDs and phase for resuming'
    },

    // Timestamps
    startedAt: {
      type: 'number',
      description: 'When the scan was started (timestamp)'
    },

    completedAt: {
      type: 'number',
      description: 'When the scan was completed (timestamp)'
    }

  },

  // Custom methods
  customToJSON: function() {
    return {
      id: this.id,
      targetUrl: this.targetUrl,
      scanType: this.scanType,
      status: this.status,
      progress: this.progress,
      alerts: this.alerts,
      summary: this.summary,
      error: this.error,
      startedAt: this.startedAt,
      completedAt: this.completedAt,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }

};
