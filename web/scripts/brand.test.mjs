// The brand files (web/public/brand/: the Community Solutions wordmark and one geometric motif)
// are exactly the files the manifest names, byte for byte as the Comms team supplied them, and
// NOTICE says they are not under Apache-2.0. Nothing else from the brand kit is shipped: no Biro
// Script, no moodboard or photography, no Built for Zero or Completing the Mission mark.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const DIR = fileURLToPath(new URL('../public/brand/', import.meta.url));
const NOTICE = fileURLToPath(new URL('../../NOTICE', import.meta.url));
const manifest = JSON.parse(readFileSync(`${DIR}manifest.json`, 'utf8'));

test('the brand folder holds exactly the manifest\'s files, each with its sha256 and size, and nothing from the rest of the kit', () => {
  const files = readdirSync(DIR).filter((f) => f !== 'manifest.json');
  assert.deepEqual(files.sort(), Object.keys(manifest.files).sort());
  for (const f of files) {
    const bytes = readFileSync(DIR + f);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), manifest.files[f].sha256, `${f} differs from its manifest entry`);
    assert.equal(statSync(DIR + f).size, manifest.files[f].bytes, `${f} is not the size the manifest records`);
    assert.ok(!/biro|moodboard|photo|bfz|ctm/i.test(f), `${f} must not be shipped`);
  }
  assert.match(manifest.permission, /Rishabh Manacha/);
  assert.match(manifest.license, /not licensed under the Apache License/);
});

test('NOTICE names the brand folder and both files and says they are not under Apache-2.0', () => {
  const notice = readFileSync(NOTICE, 'utf8');
  assert.match(notice, /web\/public\/brand\//);
  for (const f of Object.keys(manifest.files)) assert.ok(notice.includes(`web/public/brand/${f}`), `NOTICE does not name ${f}`);
  assert.match(notice, /not licensed under the Apache License, Version 2\.0/);
});
