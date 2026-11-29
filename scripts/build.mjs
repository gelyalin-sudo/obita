import { createHash } from 'node:crypto';
import {
  cpSync, existsSync, lstatSync, mkdtempSync, readFileSync,
  readdirSync, renameSync, rmSync, writeFileSync,
} from 'node:fs';
import { isAbsolute, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = join(root, 'src');
const output = join(root, 'dist');
const entryPoint = join(source, 'index.html');

if (!existsSync(entryPoint)) {
  throw new Error('The static site requires src/index.html.');
}

function versionAsset(reference, page) {
  const url = new URL(reference, new URL(page, new URL('../src/', import.meta.url)));
  if (url.protocol !== 'file:') return reference;

  const path = fileURLToPath(url);
  const sitePath = relative(source, path);
  if (reference.startsWith('/') || isAbsolute(sitePath) ||
      sitePath === '..' || sitePath.startsWith('..' + sep) ||
      !existsSync(path) || !lstatSync(path).isFile()) {
    throw new Error('Invalid site asset in ' + page + ': ' + reference);
  }

  const hash = createHash('sha256').update(readFileSync(path)).digest('hex').slice(0, 12);
  url.searchParams.set('v', hash);
  return reference.split(/[?#]/, 1)[0] + url.search + url.hash;
}

const staging = mkdtempSync(join(root, '.build-'));
try {
  cpSync(source, staging, {
    recursive: true,
    filter: (path) => {
      if (lstatSync(path).isSymbolicLink()) {
        throw new Error('GitHub Pages cannot publish a symbolic link: ' + path);
      }
      return true;
    },
  });

  for (const page of readdirSync(source).filter((file) => file.endsWith('.html'))) {
    const html = readFileSync(join(source, page), 'utf8')
      .replace(/(<script\b[^>]*?\bsrc\s*=\s*|<link\b[^>]*?\bhref\s*=\s*)(["'])([^"']+)\2/gi,
        (_, attribute, quote, url) => attribute + quote + versionAsset(url, page) + quote)
      .replace(/(["'])(textures\/[^"']+)\1/g,
        (_, quote, url) => quote + versionAsset(url, page) + quote);
    writeFileSync(join(staging, page), html);
  }

  writeFileSync(join(staging, '.nojekyll'), '');
  rmSync(output, { recursive: true, force: true });
  renameSync(staging, output);
  console.log('Built the Obita static site in dist/.');
} finally {
  rmSync(staging, { recursive: true, force: true });
}
