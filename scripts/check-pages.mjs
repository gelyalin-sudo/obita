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
  const [home, tour] = await Promise.all([
    get(`?v=${revision}`, /text\/html/i),
    get(`?tour=ufa&v=${revision}`, /text\/html/i),
  ]);
  assert.match(home, /<main id="main"(?:\s|>)/);
  assert.match(tour, /<template id="obita-3d-assets">/);
  await Promise.all(['app.js', 'scene3d.js', 'connected-apartment.js', 'experience.js'].map(async file => {
    const reference = [...tour.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)]
      .map(([, value]) => value)
      .find(value => value.startsWith(`${file}?v=`));
    assert.ok(reference, `${file} is missing from the tour`);
    await get(reference, /(?:java|ecma)script/i);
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
