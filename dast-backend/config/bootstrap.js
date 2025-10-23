/**
 * Seed Function
 * (sails.config.bootstrap)
 *
 * A function that runs just before your Sails app gets lifted.
 * > Need more flexibility?  You can also create a hook.
 *
 * For more information on seeding your app with fake data, check out:
 * https://sailsjs.com/config/bootstrap
 */

module.exports.bootstrap = async function() {

  // By convention, this is a good place to set up fake data during development.
  //
  // For example:
  // ```
  // // Set up fake development data (or if we already have some, avast)
  // if (await User.count() > 0) {
  //   return;
  // }
  //
  // await User.createEach([
  //   { emailAddress: 'ry@example.com', fullName: 'Ryan Dahl', },
  //   { emailAddress: 'rachael@example.com', fullName: 'Rachael Shaw', },
  //   // etc.
  // ]);
  // ```

  // Auto-start ZAP daemon if configured
  if (sails.config.zap.autoStart && sails.config.zap.zapPath) {
    try {
      sails.log.info('Auto-starting ZAP daemon...');
      await ZapService.startZapDaemon();
    } catch (error) {
      sails.log.error('Failed to auto-start ZAP daemon:', error.message);
      sails.log.info('You can start ZAP manually or configure ZAP_PATH correctly');
    }
  }

  // Register cleanup handler for graceful shutdown
  if (sails.config.zap.autoStop) {
    const shutdownHandler = async () => {
      sails.log.info('Shutting down application...');
      try {
        await ZapService.stopZapDaemon();
      } catch (error) {
        sails.log.error('Error stopping ZAP daemon:', error.message);
      }
      process.exit(0);
    };

    process.on('SIGINT', shutdownHandler);
    process.on('SIGTERM', shutdownHandler);
  }

};
