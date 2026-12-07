'use strict';
const { Readable } = require('node:stream');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readJson, MAX_BYTES } = require('../services/api-v03/read-json.cjs');

function parse(...chunks) {
  return readJson(Readable.from(chunks.map(value => Buffer.from(value))));
}

test('lit les objets et les caractères UTF-8 répartis sur plusieurs blocs', async () => {
  const input = Buffer.from('{"nom":"Récolte"}');
  assert.deepEqual(await parse(input.subarray(0, 9), input.subarray(9)), { nom: 'Récolte' });
  assert.deepEqual(await parse(), {});
});

test('refuse les corps invalides et les valeurs JSON autres que les objets', async () => {
  for (const value of ['{', 'null', '[]', '1', '"texte"']) {
    await assert.rejects(parse(value), { status: 400 });
  }
});

test('mesure la limite en octets et accepte exactement la limite', async () => {
  const text = 'x'.repeat(MAX_BYTES - 8);
  assert.equal((await parse('{"x":"'+text+'"}')).x.length, text.length);
  await assert.rejects(parse('{"x":"', 'é'.repeat(MAX_BYTES/2), '"}'), { status: 413 });
});
