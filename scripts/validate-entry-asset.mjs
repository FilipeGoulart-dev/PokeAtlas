// Guard the update button against future Vite output layout changes.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { extractEntryAsset, normalizeAssetPath } from '../src/appUpdate.js';

const dist = resolve('dist');
const html = readFileSync(resolve(dist, 'index.html'), 'utf8');
const entry = normalizeAssetPath(extractEntryAsset(html));
// Recognized production entry only; do not accept arbitrary helper modules.
assert.match(entry ?? '', /\/assets\/(?:main|index)-[^/]+\.js$/);
const file = entry.slice(entry.lastIndexOf('/assets/'));
assert.ok(existsSync(resolve(dist, '.' + file)), 'Emitted app entry must exist in dist');
console.log('App update detector recognizes emitted entry:', entry);
