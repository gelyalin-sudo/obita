import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const files = ['apartment', 'bedroom'];
const decoder = 'function floats(s){const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return new Float32Array(a.buffer);}';
const inline = /\bconst UV=(\{[^\r\n]*\}),maps=new Map\(\);/;

function encodePack(entries) {
  let offset = 0;
  const index = Object.create(null);
  const chunks = [];
  for (const [key, value] of Object.entries(entries)) {
    const bytes = Buffer.from(value, 'base64');
    if (!bytes.length || bytes.length % 8 || bytes.toString('base64') !== value) {
      throw new Error('Invalid baked UV array for ' + key);
    }
    const packed = Buffer.allocUnsafe(bytes.length / 2);
    for (let i = 0; i < bytes.length; i += 4) {
      const uv = bytes.readFloatLE(i);
      if (!Number.isFinite(uv) || uv < 0 || uv > 1) {
        throw new Error('Invalid baked UV coordinate for ' + key);
      }
      packed.writeUInt16LE(Math.round(uv * 65535), i / 2);
    }
    index[key] = [offset, packed.length / 2];
    chunks.push(packed);
    offset += packed.length;
  }
  const json = Buffer.from(JSON.stringify(index));
  const padding = Buffer.alloc((4 - json.length % 4) % 4, 0x20);
  const header = Buffer.alloc(8);
  header.write('UVP2');
  header.writeUInt32LE(json.length + padding.length, 4);
  return Buffer.concat([header, json, padding, ...chunks]);
}

function emit(staging, name, extension, bytes) {
  const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
  const file = `lightmap-${name}.${hash}.uvp${extension}`;
  writeFileSync(join(staging, file), bytes);
  return file;
}

export function packLightmaps(staging) {
  const manifest = {};
  for (const group of files) {
    const filename = join(staging, group + '-lightmaps.js');
    const source = readFileSync(filename, 'utf8');
    const match = inline.exec(source);
    if (!match || !source.includes(decoder)) throw new Error('Unexpected lightmap source: ' + group);
    const tables = JSON.parse(match[1]);
    const rooms = group === 'bedroom' ? { bedroom: tables } : tables;
    for (const [room, entries] of Object.entries(rooms)) {
      const pack = encodePack(entries);
      const gzip = gzipSync(pack, { level: 9 });
      manifest[room] = { raw: emit(staging, room, '', pack), gzip: emit(staging, room, '.gz', gzip) };
    }
    // Keep the authored Base64 files available in src/ for the bake workflow.
    // One quantization step is less than 1/30 of a texel even at 2048 px.
    const compiled = source
      .replace(inline, `const UV=window.ObitaLightmapUV.${group},maps=new Map();`)
      .replace(decoder, 'function floats(uv){return uv;}')
      .replace('new T.BufferAttribute(uv,2)', 'new T.BufferAttribute(uv,2,true)');
    writeFileSync(filename, compiled);
  }
  return manifest;
}
