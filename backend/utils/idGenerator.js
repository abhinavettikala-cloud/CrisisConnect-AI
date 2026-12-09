const crypto = require('crypto');

function generateId(prefix = 'ID') {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}-${ts}-${rand}`;
}

function generateShortId(prefix = 'ID', num = null) {
  if (typeof num === 'number') {
    return `${prefix}-${num}`;
  }
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${rand}`;
}

module.exports = {
  generateId,
  generateShortId,
};
