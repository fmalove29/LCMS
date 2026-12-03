import { readdir, readFile } from 'node:fs/promises';
import { resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = fileURLToPath(new URL('../', import.meta.url));
async function files(directory, extension) {
  const results = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (['bin', 'obj', 'build', '.dart_tool'].includes(entry.name)) continue;
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) results.push(...await files(path, extension));
    else if (path.endsWith(extension)) results.push(path);
  }
  return results;
}

const featureRoot = resolve(root, 'apps/mobile/lib/features');
for (const path of await files(featureRoot, '.dart')) {
  const source = await readFile(path, 'utf8');
  const imports = [...source.matchAll(/(?:import|export)\s+['"]([^'"]+)['"]/g)].map(match => match[1]);
  for (const specifier of imports) {
    const target = specifier.startsWith('.') ? resolve(path, '..', specifier) : specifier;
    if (path.includes('/domain/')) {
      assert.ok(!specifier.startsWith('package:') || specifier.startsWith('package:lendflow/'), `External domain import: ${specifier}`);
      assert.doesNotMatch(target, /\/(?:data|presentation|app)\/|composition\.dart/, `Domain dependency in ${relative(root, path)}`);
    }
    if (path.includes('/data/')) assert.doesNotMatch(target, /\/presentation\/|composition\.dart/, relative(root, path));
    if (path.includes('/presentation/')) assert.doesNotMatch(target, /\/data\//, relative(root, path));
  }
}
for (const path of await files(resolve(root, 'packages/flutter-ui/lib'), '.dart')) {
  assert.doesNotMatch(await readFile(path, 'utf8'), /package:(?:lendflow\/|dio\/|supabase_flutter\/|supabase\/|flutter_riverpod\/)/, relative(root, path));
}
console.log('Flutter feature boundaries and shared UI isolation passed.');
for (const path of await files(resolve(root, 'apps/web/src/features'), '.ts')) {
  if (path.includes('/domain/')) {
    assert.doesNotMatch(await readFile(path, 'utf8'), /from\s+["'](?:react|next|@supabase|[^"']*\/data\/)/, relative(root, path));
  }
}
for (const extension of ['.ts', '.tsx']) {
  for (const path of await files(resolve(root, 'packages/react-ui/src'), extension)) {
    assert.doesNotMatch(await readFile(path, 'utf8'), /from\s+["']@supabase\//, relative(root, path));
  }
}
console.log('Web domain and shared React UI isolation passed.');
