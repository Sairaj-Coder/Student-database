const fs = require('fs');
const path = require('path');

const logDir = path.join(__dirname, '..', '..', 'logs');
const logFile = path.join(logDir, 'app.log');

function ensureLogFile() {
  try {
    if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });
  } catch {
    /* ignore */
  }
}

function format(level, msg, meta) {
  const line = {
    ts: new Date().toISOString(),
    level,
    msg,
    ...meta,
  };
  return JSON.stringify(line);
}

/**
 * Simple structured logger — writes to console and logs/app.log
 */
function log(level, msg, meta = {}) {
  const text = format(level, msg, meta);
  console.log(text);
  ensureLogFile();
  try {
    fs.appendFileSync(logFile, text + '\n');
  } catch {
    /* ignore file errors */
  }
}

module.exports = {
  info: (m, meta) => log('info', m, meta),
  warn: (m, meta) => log('warn', m, meta),
  error: (m, meta) => log('error', m, meta),
};
