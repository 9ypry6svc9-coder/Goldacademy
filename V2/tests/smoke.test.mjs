import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const manifest = JSON.parse(await readFile(new URL('../manifest.webmanifest', import.meta.url), 'utf8'));
const worker = await readFile(new URL('../service-worker.js', import.meta.url), 'utf8');

function extractArray(source, declaration) {
  const start = source.indexOf(declaration);
  assert.notEqual(start, -1, declaration + ' declaration exists');
  const open = source.indexOf('[', start);
  let depth = 0, quote = '', escaped = false;
  for (let i = open; i < source.length; i++) {
    const ch = source[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch.charCodeAt(0) === 92) escaped = true;
      else if (ch === quote) quote = '';
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') { quote = ch; continue; }
    if (ch === '[') depth++;
    if (ch === ']') {
      depth--;
      if (depth === 0) return Function('return (' + source.slice(open, i + 1) + ')')();
    }
  }
  throw new Error('Unclosed array: ' + declaration);
}

test('curriculum contains exactly 8 levels and 12 lessons per level', () => {
  const topics = extractArray(html, 'const topics=');
  assert.equal(topics.length, 8);
  for (const level of topics) assert.equal(level.length, 12);
  assert.equal(topics.flat().length, 96);
});

test('all ten learning zones are present in the feature model', () => {
  const modules = extractArray(html, 'const modules=');
  assert.equal(modules.length, 10);
  for (const name of ['Reading Room','Listening Lab','Speaking Lab','Grammar Battle','Word Quest','Daily Mission','Smart Review','Homework Center','AI Teacher','Story Mode']) {
    assert.ok(modules.some(item => item[1] === name), name + ' exists');
  }
});

test('application JavaScript parses without syntax errors', () => {
  const scripts = [...html.matchAll(/<script>([\\s\\S]*?)<\\/script>/g)];
  assert.ok(scripts.length > 0, 'inline application script exists');
  for (const script of scripts) new vm.Script(script[1]);
});

test('V2 storage and service worker are isolated from legacy app', () => {
  assert.match(html, /goldEnglishAcademyV2/);
  assert.match(worker, /gold-academy-v2-/);
  assert.doesNotMatch(worker, /goldacademy-v13/);
});

test('PWA manifest is valid and scoped to V2', () => {
  assert.equal(manifest.name, 'Gold English Academy V2');
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.display, 'standalone');
});

test('speech recognition is not represented as a fabricated score', () => {
  assert.match(html, /không chấm điểm phát âm/i);
  assert.doesNotMatch(html, /pronunciationScore\\s*=\\s*100/);
});

test('backup import validates data and merges completed lessons', () => {
  assert.match(html, /Array\\.isArray\\(b\\.completed\\)/);
  assert.match(html, /new Set\\(\\[\\.\\.\\.data\\.completed/);
  assert.match(html, /gold-academy-v2-backup-/);
});
