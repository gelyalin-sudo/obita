import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';

const [site, revision] = process.argv.slice(2);
assert.ok(site, 'Pass the Pages URL');
assert.match(revision ?? '', /^[a-f0-9]{40}$/, 'Pass the expected Git commit SHA');
const base = new URL(site.endsWith('/') ? site : `${site}/`);

async function get(path, contentType) {
  const response = await fetch(new URL(path, base), { signal: AbortSignal.timeout(10_000) });
  assert.ok(response.ok, `${path} returned HTTP ${response.status}`);
  assert.match(response.headers.get('content-type') ?? '', contentType, `${path} has an unexpected content type`);
  return response.text();
}

async function check() {
  const published = await get(`obita-revision.txt?v=${revision}`, /text\/plain/i);
  assert.equal(published.trim(), revision, 'GitHub Pages is still serving a previous release');
  const tourUrl = new URL(`tour/?v=${revision}`, base);
  const [home, tour, legacyTour] = await Promise.all([
    get(`?v=${revision}`, /text\/html/i),
    get(tourUrl, /text\/html/i),
    get(`?tour=ufa&v=${revision}`, /text\/html/i),
  ]);
  assert.match(home, /<main id="main"(?:\s|>)/);
  assert.match(tour, /<template id="obita-3d-assets">/);
  assert.match(tour, /window\.OBITA_START_BEDROOM=true;/);
  assert.match(legacyTour, /<template id="obita-3d-assets">/);
  const tourBase = tour.match(/<base href="([^"]+)">/)?.[1];
  assert.ok(tourBase, 'The tour declares its asset base');
  const manifest = JSON.parse(/window\.OBITA_LIGHTMAP_PACKS=(\{[^<]+\});<\/script>/.exec(tour)?.[1] ?? 'null');
  assert.deepEqual(Object.keys(manifest ?? {}).sort(), ['bath', 'bedroom', 'hall', 'kitchen']);
  const transfers = await Promise.all(Object.entries(manifest).map(async ([room, { raw, gzip }]) => {
    assert.match(raw, new RegExp('^lightmap-' + room + '\\.[a-f0-9]{12}\\.uvp$'));
    assert.match(gzip, new RegExp('^lightmap-' + room + '\\.[a-f0-9]{12}\\.uvp\\.gz$'));
    const [archive, fallback] = await Promise.all([
      fetch(new URL(gzip, base), { signal: AbortSignal.timeout(30_000) }),
      fetch(new URL(raw, base), { method: 'HEAD', signal: AbortSignal.timeout(10_000) }),
    ]);
    assert.ok(archive.ok && fallback.ok, room + ' UV assets did not deploy');
    const bytes = Buffer.from(await archive.arrayBuffer());
    const alreadyDecoded = bytes.toString('ascii', 0, 4) === 'UVP2';
    const name = alreadyDecoded ? raw : gzip;
    assert.equal(createHash('sha256').update(bytes).digest('hex').slice(0, 12), name.split('.')[1]);
    if (alreadyDecoded) {
      assert.match(archive.headers.get('content-encoding') ?? '', /gzip/i);
      const size = Number(archive.headers.get('content-length'));
      assert.ok(size > 0 && size < bytes.length, 'Expected an explicitly compressed transfer');
      return size;
    }
    assert.equal(bytes.readUInt16BE(0), 0x1f8b);
    return bytes.length;
  }));
  assert.ok(transfers.reduce((total, size) => total + size, 0) < 3_100_000, 'UV downloads exceed 3.1 MB');

  await Promise.all(['app.js', 'scene3d.js', 'connected-apartment.js', 'experience.js'].map(async file => {
    const reference = [...tour.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)]
      .map(([, value]) => value)
      .find(value => value.startsWith(`${file}?v=`));
    assert.ok(reference, `${file} is missing from the tour`);
    await get(new URL(reference, new URL(tourBase, tourUrl)), /(?:java|ecma)script/i);
  }));
}

for (let attempt = 1; ; attempt++) {
  try {
    await check();
    console.log(`Verified GitHub Pages revision ${revision} at ${base}`);
    break;
  } catch (error) {
    if (attempt === 12) throw error;
    console.log(`Waiting for Pages (${attempt}/12). ${error.message}`);
    await delay(5000);
  }
}
