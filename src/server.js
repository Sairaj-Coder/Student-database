const app = require('./app');
const logger = require('./utils/logger');

const port = Number(process.env.PORT) || 3000;

app.listen(port, () => {
  logger.info('server_started', { port, env: process.env.NODE_ENV || 'development' });
});
