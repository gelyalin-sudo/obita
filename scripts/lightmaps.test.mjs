import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

const src = new URL('../src/', import.meta.url);
const dist = new URL('../dist/', import.meta.url);
const read = (dir, file) => readFileSync(new URL(file, dir));
const sourceUV = file => JSON.parse(/\bconst UV=(\{[^\r\n]*\}),maps=/.exec(read(src, file).toString())[1]);

test('every distributed UV array round-trips exactly from both delivery formats', () => {
  const html = read(dist, 'index.html').toString();
  const manifest = JSON.parse(/window\.OBITA_LIGHTMAP_PACKS=(\{[^<]+\});<\/script>/.exec(html)[1]);
  const original = {
    ...sourceUV('apartment-lightmaps.js'),
    bedroom: sourceUV('bedroom-lightmaps.js'),
  };
  assert.deepEqual(Object.keys(manifest).sort(), Object.keys(original).sort());
  let wire = 0;
  for (const [room, { gzip, raw }] of Object.entries(manifest)) {
    const zipped = read(dist, gzip);
    const plain = read(dist, raw);
    wire += zipped.length;
    for (const [file, bytes] of [[gzip, zipped], [raw, plain]]) {
      assert.equal(file.split('.')[1], createHash('sha256').update(bytes).digest('hex').slice(0, 12));
    }
    assert.deepEqual(gunzipSync(zipped), plain);
    assert.equal(plain.toString('ascii', 0, 4), 'UVP1');
    const payload = 8 + plain.readUInt32LE(4);
    assert.equal(payload % 4, 0);
    const index = JSON.parse(plain.toString('utf8', 8, payload));
    assert.deepEqual(Object.keys(index).sort(), Object.keys(original[room]).sort());
    for (const [signature, [offset, length]] of Object.entries(index)) {
      assert.equal(offset % 4, 0);
      assert.deepEqual(plain.subarray(payload + offset, payload + offset + length * 4),
        Buffer.from(original[room][signature], 'base64'), room + ': ' + signature);
    }
  }
  assert.ok(wire < 5_000_000, 'The normal UV download must remain below 5 MB');
  for (const group of ['bedroom', 'apartment']) {
    const file = group + '-lightmaps.js';
    const script = read(dist, file);
    assert.ok(script.length < 8_000, 'The browser must not download the old inline table');
    assert.ok(html.includes(file + '?v=' + createHash('sha256').update(script).digest('hex').slice(0, 12)));
  }
});

// Exercise the browser loader itself, including the no-DecompressionStream fallback.
test('browser loader reads gzip, HTTP-decoded gzip and legacy raw packs', async t => {
  const { runInNewContext } = await import('node:vm');
  const app = read(src, 'app.js').toString();
  const loader = app.slice(app.indexOf('function decodeLightmapUV('), app.indexOf('let threeLoading;'));
  const manifest = JSON.parse(/window\.OBITA_LIGHTMAP_PACKS=(\{[^<]+\});<\/script>/.exec(read(dist, 'index.html').toString())[1]);
  for (const mode of ['gzip', 'http-decoded', 'legacy']) {
    await t.test(mode, async () => {
      const requested = [];
      const window = { OBITA_LIGHTMAP_PACKS: manifest };
      const context = {
        window, DataView, Uint8Array, Float32Array, TextDecoder, Blob, Response,
        DecompressionStream: mode === 'legacy' ? undefined : DecompressionStream,
        fetch: async file => {
          requested.push(file);
          const bytes = read(dist, file);
          return new Response(mode === 'http-decoded' ? gunzipSync(bytes) : bytes);
        },
      };
      await runInNewContext(loader + '\nloadLightmapUV()', context);
      assert.equal(requested.length, 4);
      assert.ok(requested.every(file => file.endsWith(mode === 'legacy' ? '.uvp' : '.uvp.gz')));
      const tables = window.ObitaLightmapUV;
      for (const [room, asset] of Object.entries(manifest)) {
        const bytes = read(dist, asset.raw), payload = 8 + bytes.readUInt32LE(4);
        const index = JSON.parse(bytes.toString('utf8', 8, payload));
        const table = room === 'bedroom' ? tables.bedroom : tables.apartment[room];
        assert.deepEqual(Object.keys(table).sort(), Object.keys(index).sort());
        for (const [key, [start, length]] of Object.entries(index)) {
          const uv = table[key];
          assert.ok(uv instanceof Float32Array);
          assert.equal(uv.length, length);
          assert.deepEqual(Buffer.from(uv.buffer, uv.byteOffset, uv.byteLength), bytes.subarray(payload + start, payload + start + length * 4));
        }
      }
    });
  }
  await t.test('invalid downloaded data rejects instead of starting an unlit scene', async () => {
    await assert.rejects(runInNewContext(loader + '\nloadLightmapUV()', {
      window: { OBITA_LIGHTMAP_PACKS: manifest }, DataView, Uint8Array, Float32Array, TextDecoder, Blob, Response,
      DecompressionStream: undefined, fetch: async () => new Response('invalid'),
    }), /Некорректный файл UV/);
  });
});
