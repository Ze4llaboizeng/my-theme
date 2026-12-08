#!/usr/bin/env node
// Assemble the real CSS + demo fixture into one offline reviewable HTML file.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const school = resolve(here, '..');
const read = path => readFile(resolve(here, path), 'utf8');
const data = async (filename, mime) => `data:${mime};base64,${(await readFile(resolve(school, filename))).toString('base64')}`;
const assets = {
    'BaiJamjuree-Regular.woff2': await data('BaiJamjuree-Regular.woff2', 'font/woff2'),
    'cat-counter.webp': await data('cat-counter.webp', 'image/webp'),
    'notebook-wall.webp': await data('notebook-wall.webp', 'image/webp'),
    'stationery-icons.webp': await data('stationery-icons.webp', 'image/webp'),
};
const embedAssets = text => text.replace(/\.\.\/((?:BaiJamjuree-Regular\.woff2)|(?:cat-counter\.webp)|(?:notebook-wall\.webp)|(?:stationery-icons\.webp))/g, (_, filename) => assets[filename]);
const portable = JSON.parse(await read('../dist/School-Coop-V2-Portable.json'));
const stateModule = (await read('../extension/state.mjs')).replace(/^export /gm, '');
const companionModule = (await read('../extension/index.js')).replace(/^import .*\n/gm, '').replace(/^export /gm, '');
const companion = `(() => {\n${stateModule}\n${companionModule}\nreturn { onActivate, onEnable, onDisable };\n})()`;
const controller = (await read('preview.js')).replace("await import('../extension/index.js')", companion);
let surface = await read('surface.html');
surface = surface
    .replace('<link rel="stylesheet" href="./fixture.css">', `<style>${await read('fixture.css')}</style>`)
    .replace('<link id="custom-style" rel="stylesheet" href="../theme.css">', `<style id="custom-style">${portable.custom_css}</style>`)
    .replace('<link rel="stylesheet" href="../extension/style.css">', `<style>${embedAssets(await read('../extension/style.css'))}</style>`)
    .replace(/<style id="preview-local-assets">[\s\S]*?<\/style>/, '')
    .replace('<script type="module" src="./preview.js"></script>', `<script type="module">${embedAssets(controller)}</script>`);
surface = embedAssets(surface);
// srcdoc needs HTML attribute escaping; the child reparses this into exact bytes.
const escaped = surface.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
let outer = embedAssets(await read('index.html'));
outer = outer.replace('src="./surface.html"', `srcdoc="${escaped}"`);
// file: / data: documents have an opaque origin. Allow messages only between
// this frame and its parent; no credentials or other sites are involved.
outer = outer.replaceAll('},location.origin);', "},'*');");
outer = outer.replaceAll('event.origin !== location.origin || ', '');
// Remove source indentation/trailing spaces without changing embedded asset bytes.
outer = outer.replace(/[\t ]+$/gm, '');
const target = resolve(here, 'School-Coop-V2-Preview.html');
await writeFile(target, outer);
console.log(`${target} (${Buffer.byteLength(outer)} bytes)`);
