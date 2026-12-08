import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

const src = new URL('../src/', import.meta.url);
const dist = new URL('../dist/', import.meta.url);
const read = (dir, file) => readFileSync(new URL(file, dir));
const sourceUV = file => JSON.parse(/\bconst UV=(\{[^\r\n]*\}),maps=/.exec(read(src, file).toString())[1]);

test('both delivery formats preserve UV coordinates to less than 1/30 texel', () => {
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
    assert.equal(plain.toString('ascii', 0, 4), 'UVP2');
    const payload = 8 + plain.readUInt32LE(4);
    assert.equal(payload % 4, 0);
    const index = JSON.parse(plain.toString('utf8', 8, payload));
    assert.deepEqual(Object.keys(index).sort(), Object.keys(original[room]).sort());
    for (const [signature, [offset, length]] of Object.entries(index)) {
      assert.equal(offset % 2, 0);
      const source = Buffer.from(original[room][signature], 'base64');
      assert.equal(length, source.length / 4);
      for (let i = 0; i < length; i++) {
        const encoded = plain.readUInt16LE(payload + offset + i * 2) / 65535;
        assert.ok(Math.abs(encoded - source.readFloatLE(i * 4)) * 2048 < 1 / 30, room);
      }
    }
  }
  assert.ok(wire < 3_100_000, 'The normal UV download must remain below 3.1 MB');
  for (const group of ['bedroom', 'apartment']) {
    const file = group + '-lightmaps.js';
    const script = read(dist, file);
    assert.ok(script.length < 8_000, 'The browser must not download the old inline table');
    assert.match(script.toString(), /new T\.BufferAttribute\(uv,2,true\)/);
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
        window, DataView, Uint8Array, Uint16Array, TextDecoder, Blob, Response,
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
          assert.ok(uv instanceof Uint16Array);
          assert.equal(uv.length, length);
          assert.deepEqual(Buffer.from(uv.buffer, uv.byteOffset, uv.byteLength), bytes.subarray(payload + start, payload + start + length * 2));
        }
      }
    });
  }
  await t.test('invalid downloaded data rejects instead of starting an unlit scene', async () => {
    await assert.rejects(runInNewContext(loader + '\nloadLightmapUV()', {
      window: { OBITA_LIGHTMAP_PACKS: manifest }, DataView, Uint8Array, Uint16Array, TextDecoder, Blob, Response,
      DecompressionStream: undefined, fetch: async () => new Response('invalid'),
    }), /Некорректный файл UV/);
  });
});

test('the built furniture and characters retain authored positions and indices', async () => {
  const { runInNewContext } = await import('node:vm');
  const tables = [
    ['bedroom-assets.js', 'data', ',cache=new Map()'],
    ['characters.js', 'tabbyData', ';\n'],
    ['characters.js', 'anatomicalHandData', ';\n'],
  ];
  for (const [file, name, end] of tables) {
    const prefix = 'const ' + name + '=';
    const fromScript = script => {
      const start = script.indexOf(prefix) + prefix.length;
      return JSON.parse(script.slice(start, script.indexOf(end, start)));
    };
    const originalScript = read(src, file).toString();
    const packedScript = read(dist, file).toString();
    const decodeSource = /function decodeModelAttribute\([^]*?\n\}/.exec(packedScript)[0];
    const decode = runInNewContext(decodeSource + '\ndecodeModelAttribute', {
      atob, Uint8Array, Uint16Array, Uint32Array, Int16Array, Float32Array,
    });
    const original = fromScript(originalScript);
    const packed = fromScript(packedScript);
    function compare(before, after) {
      for (const [key, value] of Object.entries(before)) {
        if (key === 'position' && typeof value === 'string') {
          assert.equal(after[key], value);
        } else if (typeof value === 'string' && ['index', 'normal', 'uv'].includes(key)) {
          const bytes = Buffer.from(value, 'base64');
          const Type = key === 'index' ? Uint32Array : Float32Array;
          const result = decode(after[key], Type);
          assert.equal(result.length, bytes.length / 4);
          for (let i = 0; i < result.length; i++) {
            if (key === 'index') assert.equal(result[i], bytes.readUInt32LE(i * 4));
            else assert.ok(Math.abs(result[i] - bytes.readFloatLE(i * 4)) <= 1 / 32767);
          }
        } else if (value && typeof value === 'object') {
          compare(value, after[key]);
        } else {
          assert.equal(after[key], value);
        }
      }
    }
    compare(original, packed);
  }
});
