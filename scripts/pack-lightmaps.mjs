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
    index[key] = [offset, bytes.length / 4];
    chunks.push(bytes);
    offset += bytes.length;
  }
  const json = Buffer.from(JSON.stringify(index));
  const padding = Buffer.alloc((4 - json.length % 4) % 4, 0x20);
  const header = Buffer.alloc(8);
  header.write('UVP1');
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
    // The production implementation reads the same bytes directly as Float32 views.
    const compiled = source
      .replace(inline, `const UV=window.ObitaLightmapUV.${group},maps=new Map();`)
      .replace(decoder, 'function floats(uv){return uv;}');
    writeFileSync(filename, compiled);
  }
  return manifest;
}
