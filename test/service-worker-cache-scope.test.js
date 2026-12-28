'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

test('service worker chỉ dọn cache Khoan Đã phiên bản cũ', async () => {
  const handlers = {};
  const deleted = [];
  const source = fs.readFileSync(path.join(__dirname, '..', 'public', 'sw.js'), 'utf8');
  const context = {
    self: { addEventListener: (name, cb) => { handlers[name] = cb; }, clients: { claim: async () => {} } },
    caches: {
      keys: async () => ['vo-khoan-da-v3', 'vo-khoan-da-v4', 'vo-khoan-da-v5', 'vo-khoan-da-v6', 'ung-dung-khac'],
      delete: async (key) => { deleted.push(key); },
    },
    URL,
    console,
  };
  vm.runInNewContext(source, context);
  let work;
  handlers.activate({ waitUntil: (promise) => { work = promise; } });
  await work;
  assert.deepEqual(deleted, ['vo-khoan-da-v3', 'vo-khoan-da-v4', 'vo-khoan-da-v5']);
});
