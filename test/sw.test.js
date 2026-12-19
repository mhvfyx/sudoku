// Every shipped file must be in the offline cache list, or the app breaks offline.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const walk = d => readdirSync(d).flatMap(f => statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]);

test('sw.js caches every file of src/ and icons/', () => {
  const sw = readFileSync('sw.js', 'utf8');
  const missing = [...walk('src'), ...walk('icons')].filter(f => !sw.includes(`'${f}'`));
  assert.deepEqual(missing, []);
});
