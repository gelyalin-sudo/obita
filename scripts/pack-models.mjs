import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

function packAttribute(encoded, kind) {
  const bytes = Buffer.from(encoded, 'base64');
  const packed = Buffer.allocUnsafe(bytes.length / 2);
  for (let i = 0; i < bytes.length; i += 4) {
    if (kind === 'index') {
      const index = bytes.readUInt32LE(i);
      if (index > 65535) return encoded;
      packed.writeUInt16LE(index, i / 2);
    } else {
      const value = bytes.readFloatLE(i);
      if (!Number.isFinite(value) || value > 1 || value < (kind === 'normal' ? -1 : 0)) return encoded;
      if (kind === 'normal') packed.writeInt16LE(Math.round(value * 32767), i / 2);
      else packed.writeUInt16LE(Math.round(value * 65535), i / 2);
    }
  }
  return '!' + kind[0] + packed.toString('base64');
}

function packData(data) {
  for (const [key, value] of Object.entries(data)) {
    if (typeof value === 'string' && ['index', 'normal', 'uv'].includes(key)) {
      data[key] = packAttribute(value, key);
    } else if (value && typeof value === 'object') {
      packData(value);
    }
  }
  return data;
}

// This also accepts the original Float32/Uint32 payloads for values outside
// the 16-bit format. Vertex positions always keep their exact authored bytes.
function decodeModelAttribute(value, Type = Float32Array) {
  const kind = value[0] === '!' ? value[1] : '';
  const decoded = atob(kind ? value.slice(2) : value);
  const bytes = new Uint8Array(decoded.length);
  for (let i = 0; i < decoded.length; i++) bytes[i] = decoded.charCodeAt(i);
  if (!kind) return new Type(bytes.buffer);
  if (kind === 'i') return new Uint16Array(bytes.buffer);
  const values = kind === 'n' ? new Int16Array(bytes.buffer) : new Uint16Array(bytes.buffer);
  const divisor = kind === 'n' ? 32767 : 65535;
  return Float32Array.from(values, value => value / divisor);
}

export function packModels(staging) {
  for (const [file, tables] of [
    ['bedroom-assets.js', ['data']],
    ['characters.js', ['tabbyData', 'anatomicalHandData']],
  ]) {
    const path = join(staging, file);
    let source = readFileSync(path, 'utf8');
    for (const name of tables) {
      const start = source.indexOf('const ' + name + '=') + name.length + 7;
      const end = source.indexOf(name === 'data' ? ',cache=new Map()' : ';\n', start);
      if (start < name.length + 7 || end < 0) throw new Error('Missing model table: ' + name);
      const packed = packData(JSON.parse(source.slice(start, end)));
      source = source.slice(0, start) + JSON.stringify(packed) + source.slice(end);
    }
    source = source
      .replace(/function floats\(s\)\{[^\n]+?return new Float32Array\(a.buffer\);\}/,
        '')
      .replace("'use strict';", "'use strict';\n" + decodeModelAttribute.toString())
      .replaceAll('floats(d[key])', 'decodeModelAttribute(d[key])')
      .replaceAll('floats(d[k])', 'decodeModelAttribute(d[k])')
      .replaceAll('const v=floats(d.index);', 'const v=decodeModelAttribute(d.index,Uint32Array);')
      .replaceAll('new T.BufferAttribute(new Uint32Array(v.buffer),1)', 'new T.BufferAttribute(v,1)')
      .replace(/function decode\(s,Type\)\{[^\n]+?return new Type\(bytes.buffer\);\}/,
        'const decode=decodeModelAttribute;');
    if (!source.includes('function decodeModelAttribute') || source.includes('floats(d.index)')) {
      throw new Error('Unexpected model decoder: ' + file);
    }
    writeFileSync(path, source);
  }
}
