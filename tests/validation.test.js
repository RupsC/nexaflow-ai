/* Unit tests for the contact-form rules in validation.js.
   Run with: node --test tests/
   No dependencies: the browser globals validation.js touches on load are stubbed. */
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Minimal stubs so validation.js can be evaluated outside a browser.
const sandbox = {
  window: {},
  document: {
    readyState: 'complete',
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: () => {}
  },
  console
};
sandbox.window = sandbox;
vm.createContext(sandbox);

const source = fs.readFileSync(path.join(__dirname, '..', 'validation.js'), 'utf8');
vm.runInContext(source, sandbox);

const v = sandbox.window.NexaFlowValidation;

test('validation module exposes its rules', () => {
  assert.ok(v, 'NexaFlowValidation should be defined');
  ['validateName', 'validateEmail', 'validateSubject', 'validateMessage', 'validateAll'].forEach((fn) => {
    assert.strictEqual(typeof v[fn], 'function', fn + ' should be a function');
  });
});

test('name: required, minimum length, sane maximum', () => {
  assert.match(v.validateName(''), /Please enter your name/);
  assert.match(v.validateName('   '), /Please enter your name/);
  assert.match(v.validateName('A'), /at least 2 characters/);
  assert.strictEqual(v.validateName('Priya Raghunathan'), '');
  assert.match(v.validateName('x'.repeat(81)), /under 80 characters/);
});

test('email: required and must look like an address', () => {
  assert.match(v.validateEmail(''), /Please enter your work email/);
  ['not-an-email', 'priya@', '@northwind.com', 'priya@northwind', 'priya @northwind.com', 'priya@northwind..com'].forEach((bad) => {
    assert.notStrictEqual(v.validateEmail(bad), '', bad + ' should be rejected');
  });
  assert.strictEqual(v.validateEmail('priya@northwind.com'), '');
  assert.strictEqual(v.validateEmail('  dev.ops+ai@sub.northwind.co.uk  '), '');
});

test('subject: required, at least 5 characters', () => {
  assert.match(v.validateSubject(''), /short subject/);
  assert.match(v.validateSubject('Hi'), /at least 5 characters/);
  assert.strictEqual(v.validateSubject('Invoice matching'), '');
  assert.match(v.validateSubject('x'.repeat(121)), /under 120 characters/);
});

test('message: required, at least 20 characters, friendly over-limit hint', () => {
  assert.match(v.validateMessage(''), /tell us a little/);
  assert.match(v.validateMessage('Too short'), /at least 20 characters/);
  assert.strictEqual(v.validateMessage('We want to automate invoice matching in NetSuite.'), '');
  assert.match(v.validateMessage('x'.repeat(1205)), /over\)/);
});

test('validateAll reports every empty field at once', () => {
  const result = v.validateAll({ name: '', email: '', subject: '', message: '' });
  assert.strictEqual(result.valid, false);
  assert.deepStrictEqual(Object.keys(result.errors).sort(), ['email', 'message', 'name', 'subject']);
});

test('validateAll passes a complete, valid submission', () => {
  const result = v.validateAll({
    name: 'Daniel Okafor',
    email: 'daniel.okafor@heliostack.io',
    subject: 'Growth plan for 12 agents',
    message: 'We would like to automate supplier onboarding and invoice matching this quarter.'
  });
  assert.strictEqual(result.valid, true);
  assert.deepStrictEqual(Object.keys(result.errors), []);
});
