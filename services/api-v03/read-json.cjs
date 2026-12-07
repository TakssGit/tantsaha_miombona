'use strict';

const MAX_BYTES = 20_000;

class InputError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let bytes = 0;
    const chunks = [];
    req.on('data', chunk => {
      bytes += chunk.length;
      if (bytes <= MAX_BYTES) {
        chunks.push(chunk);
      } else if (chunks.length || bytes - chunk.length <= MAX_BYTES) {
        chunks.length = 0;
        reject(new InputError(413, 'Corps de requête trop volumineux'));
      }
    });
    req.once('end', () => {
      if (bytes > MAX_BYTES) return;
      try {
        const value = bytes ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {};
        if (!value || typeof value !== 'object' || Array.isArray(value)) {
          throw new InputError(400, 'Objet JSON requis');
        }
        resolve(value);
      } catch (error) {
        reject(error instanceof InputError ? error : new InputError(400, 'JSON invalide'));
      }
    });
    req.once('error', reject);
  });
}

module.exports = { readJson, InputError, MAX_BYTES };
