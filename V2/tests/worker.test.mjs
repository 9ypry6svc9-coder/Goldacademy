import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../worker/worker.js', import.meta.url), 'utf8');

test('AI Worker parses and exposes the expected API route and safeguards', () => {
  new vm.Script(source.replace('export default {', 'const worker = {').replace(/\n};\s*$/, '\n};'));
  assert.ok(source.includes('url.pathname !== "/api/chat"'));
  assert.ok(source.includes('env.OPENAI_API_KEY'));
  assert.ok(source.includes('ALLOWED_ORIGIN'));
  assert.ok(source.includes('message.length > 4000'));
  assert.ok(source.includes('max_output_tokens: 700'));
  assert.ok(!source.includes('sk-proj-') && !source.includes('sk-'));
});
