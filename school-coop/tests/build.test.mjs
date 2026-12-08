import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, rm, access } from 'node:fs/promises';
import { join } from 'node:path';
import { ASSETS, ASSET_BASE, COMPONENTS, SOURCE_ROOT, build, makeOutputs, validateSource } from '../build.mjs';

async function fixture(t) {
    const temporaryRoot = join(SOURCE_ROOT, '..', '.artifacts');
    await mkdir(temporaryRoot, { recursive: true });
    const root = await mkdtemp(join(temporaryRoot, 'school-coop-build-'));
    t.after(() => rm(root, { recursive: true, force: true }));
    await mkdir(join(root, 'components'));
    await writeFile(join(root, 'theme.config.json'), JSON.stringify({
        name: 'Theme under test', font_scale: 1, chat_width: 62,
        main_text_color: '#493a30', blur_tint_color: '#f8f2e5',
        chat_tint_color: '#e5ebdb', border_color: '#beb097',
        reduced_motion: true, compact_input_area: false, custom_setting_for_round_trip: false,
    }));
    for (const component of COMPONENTS) await writeFile(join(root, 'components', component), ':root { --fixture: 1; }\n');
    const assetRules = Object.keys(ASSETS).map((name, index) => `.asset-${index} { background-image: url("__ASSET_BASE__/${name}"); }`).join('\n');
    await writeFile(join(root, 'components', COMPONENTS[0]), assetRules);
    for (const name of Object.keys(ASSETS)) await writeFile(join(root, name), Buffer.from(`fixture bytes: ${name}`));
    await writeFile(join(root, 'BaiJamjuree-OFL.txt'), 'SIL OPEN FONT LICENSE Version 1.1');
    return root;
}

test('portable package embeds the exact assets and imports independently of linked URLs', async t => {
    const root = await fixture(t);
    const outputs = await makeOutputs(root);
    const linked = JSON.parse(outputs.get('dist/School-Coop-V2.json'));
    const portable = JSON.parse(outputs.get('dist/School-Coop-V2-Portable.json'));
    assert.notEqual(linked.name, portable.name, 'SillyTavern must be able to import both variants');
    assert.equal(portable.font_scale, 1);
    assert.equal(portable.reduced_motion, true);
    assert.equal(portable.compact_input_area, false, 'the default mobile writing row must survive theme export');
    assert.equal(portable.custom_setting_for_round_trip, false, 'non-CSS appearance settings must survive');
    for (const [name, mime] of Object.entries(ASSETS)) {
        assert.ok(linked.custom_css.includes(`${ASSET_BASE}/${name}`));
        const exactDataUrl = `data:${mime};base64,${(await readFile(join(root, name))).toString('base64')}`;
        assert.ok(portable.custom_css.includes(exactDataUrl));
    }
    assert.ok(!portable.custom_css.includes(ASSET_BASE));
    assert.ok(!portable.custom_css.includes('__ASSET_BASE__'));
    assert.ok(portable.custom_css.includes('SIL OPEN FONT LICENSE Version 1.1'), 'standalone font redistribution includes its license');
    assert.equal(outputs.get('theme.css'), linked.custom_css);
});

test('--check detects missing/stale outputs and never rewrites them', async t => {
    const root = await fixture(t);
    await assert.rejects(build({ root, check: true }), /missing or stale/);
    await assert.rejects(access(join(root, 'dist')));
    await build({ root });
    const original = await readFile(join(root, 'theme.css'), 'utf8');
    await build({ root, check: true });
    await writeFile(join(root, 'components', COMPONENTS[1]), ':root { --updated: 2; }\n');
    await assert.rejects(build({ root, check: true }), /missing or stale/);
    assert.equal(await readFile(join(root, 'theme.css'), 'utf8'), original);
    await build({ root });
    await build({ root, check: true });
    assert.notEqual(await readFile(join(root, 'theme.css'), 'utf8'), original);
});

test('repeated builds are deterministic and portable output keeps its stable name', async t => {
    const root = await fixture(t);
    const first = await makeOutputs(root);
    await build({ root });
    const second = await makeOutputs(root);
    assert.deepEqual([...first], [...second]);
});

test('missing assets or font license fail before any generated file is written', async t => {
    const root = await fixture(t);
    await rm(join(root, 'BaiJamjuree-Regular.woff2'));
    await assert.rejects(build({ root }), /ENOENT/);
    await assert.rejects(access(join(root, 'dist')));
    await writeFile(join(root, 'BaiJamjuree-Regular.woff2'), 'font');
    await writeFile(join(root, 'BaiJamjuree-OFL.txt'), 'missing license');
    await assert.rejects(build({ root }), /OFL license/);
    await assert.rejects(access(join(root, 'dist')));
});

test('CSS checks catch native-control and offline-package regressions', () => {
    for (const css of [
        '@import url("https://example.com/theme.css");',
        '.mes_block { display: contents !important; }',
        '#send_but, #mes_stop { display: flex !important; }',
        '.displayNone { display: grid !important; }',
        '.wall { background: url("__ASSET_BASE__/missing.webp"); }',
        '.wall { background: url("https://example.com/wall.webp"); }',
    ]) assert.throws(() => validateSource(css));
    assert.doesNotThrow(() => validateSource('/* @import is deliberately forbidden */ #mes_stop { color: red; }'));
    assert.doesNotThrow(() => validateSource('.icon { background: url("data:image/svg+xml,%3Csvg%3E%3C/svg%3E"); }'));
});
