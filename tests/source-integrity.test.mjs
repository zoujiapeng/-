import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function collect(directory) {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (['node_modules', 'dist', 'release', '.git'].includes(entry.name)) continue;
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) result.push(...await collect(target));
    else if (/\.(?:js|mjs|cjs)$/.test(entry.name)) result.push(target);
  }
  return result;
}

test('all JavaScript sources parse', async () => {
  const files = await collect(root);
  for (const file of files) {
    const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    assert.equal(result.status, 0, `${path.relative(root, file)}\n${result.stderr}`);
  }
});

test('relative module imports resolve to repository files', async () => {
  const files = await collect(root);
  const pattern = /(?:from\s+|import\s*\(|require\s*\()\s*['"](\.{1,2}\/[^'"]+)['"]/g;
  for (const file of files) {
    const source = await readFile(file, 'utf8');
    for (const match of source.matchAll(pattern)) {
      const target = path.resolve(path.dirname(file), match[1]);
      assert.ok(existsSync(target), `${path.relative(root, file)} imports missing ${match[1]}`);
    }
  }
});

test('renderer contains no remote media or video fallback', async () => {
  const files = (await collect(path.join(root, 'src', 'renderer')));
  const source = (await Promise.all(files.map((file) => readFile(file, 'utf8')))).join('\n');
  assert.doesNotMatch(source, /https?:\/\//i);
  assert.doesNotMatch(source, /<(?:video|img)\b/i);
  assert.doesNotMatch(source, /\.(?:gif|mp4|webm)\b/i);
});
