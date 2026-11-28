import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { expect, it } from 'vitest';
import { Zip, ZipPassThrough } from 'fflate';
import { extractZip } from '../src/server/transfer/bundle.js';

it('extracts entries whose bytes contain a data-descriptor signature', async () => {
  // "PK\x07\x08" + crc + sizes inside the payload fooled the old streaming unzip
  const body = Buffer.concat([Buffer.from('{"a":1}\n'), Buffer.from([0x50, 0x4b, 0x07, 0x08]), Buffer.alloc(12, 1), Buffer.from('{"b":2}\n')]);
  const parts: Uint8Array[] = [];
  const zip = new Zip((err, chunk) => {
    if (err) throw err;
    parts.push(chunk);
  });
  const f = new ZipPassThrough('projects/p/s.jsonl');
  zip.add(f);
  f.push(body, true);
  zip.end();
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'unzip-'));
  expect(await extractZip(Buffer.concat(parts), dest)).toEqual(['projects/p/s.jsonl']);
  expect(fs.readFileSync(path.join(dest, 'projects/p/s.jsonl')).equals(body)).toBe(true);
  fs.rmSync(dest, { recursive: true, force: true });
});
