'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { validateFiles, listingFiles } = require('../scripts/lib/validate');
const { buildCatalog } = require('../scripts/build-catalog');
const { connectorPage, indexPage, buildPages } = require('../scripts/build-pages');
const { snippets } = require('../scripts/lib/snippets');
const Render = require('../site/assets/render.js');

const report = validateFiles(listingFiles());
const catalog = buildCatalog(report.listings, report.taxonomy);
const byId = (id) => catalog.listings.find((l) => l.id === id);
const best = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'site', 'best.json'), 'utf8'));
const amp = (s) => s.replace(/&/g, '&amp;');

test('remote MCP servers get Claude Code, Cursor, VS Code and JSON tabs; CLIs get their own command', () => {
  const P = catalog.taxonomy.protocols;
  assert.deepEqual(snippets(byId('testmu-mcp'), P).map((s) => s[0]), ['Claude Code', 'Cursor', 'VS Code', 'JSON config']);
  const cli = snippets(byId('hyperexecute-cli'), P);
  assert.deepEqual(cli.map((s) => s[0]), ['Command']);
  assert.match(cli[0][1], /^export LT_USERNAME=<your LT_USERNAME>\nexport LT_ACCESS_KEY=<your LT_ACCESS_KEY>\nhyperexecute /);
  assert.ok(!cli[0][1].includes('claude mcp'));
  assert.deepEqual(snippets({ id: 'x', protocols: ['stdio'], install: { command: 'npx x@1' } }, P).map((s) => s[0]), ['Claude Code', 'JSON config']);
  assert.deepEqual(snippets({ id: 'x', protocols: ['rest'], install: { url: 'https://x.example/app' } }, P).map((s) => s[0]), ['Install']);
});

test('every connector page is the connectors page with that drawer open', () => {
  for (const l of catalog.listings) {
    const html = connectorPage(l, catalog, { best });
    assert.ok(html.includes(`<title>${amp(l.name)} · Connectors &amp; Plugins · TestMu AI</title>`), l.id);
    assert.ok(html.includes('<base href="../">'), l.id);
    assert.ok(html.includes(`<body data-open="${l.id}" class="drawer-open">`), `${l.id}: page behind the drawer doesn't scroll`);
    assert.ok(html.includes('aria-labelledby="d-name">'), `${l.id}: drawer is open`);
    assert.ok(html.includes(`<h2 id="d-name" class="h3">${amp(l.name)}</h2>`), l.id);
    assert.ok(!html.includes('<!--'), `${l.id}: every placeholder is filled`);
  }
});

test('the connectors page shows the first 12 cards, Best first, with no drawer open', () => {
  const html = indexPage(catalog, { best });
  const ids = [...html.matchAll(/<article class="card" data-id="([^"]+)">/g)].map((m) => m[1]);
  assert.equal(ids.length, 12);
  assert.deepEqual(ids.slice(0, best.length), best);
  assert.ok(html.includes('aria-labelledby="d-name" hidden>'));
  assert.ok(html.includes('<base href="./">'), 'links keep resolving from the root after the drawer changes the address');
  assert.ok(html.includes(`const BEST = ${JSON.stringify(best)};`));
});

test('listing text is escaped on the page', () => {
  const evil = { ...byId('kane-cli'), name: '<img src=x onerror=alert(1)>', summary: '"><script>x()</script>' };
  const html = connectorPage(evil, { ...catalog, listings: [evil] }, {});
  assert.ok(!html.includes('<img src=x'));
  assert.ok(!html.includes('<script>x()'));
});

test('report link appears only when the repo is known', () => {
  assert.ok(!connectorPage(byId('kane-cli'), catalog, { repoUrl: '' }).includes('Report a problem'));
  assert.ok(connectorPage(byId('kane-cli'), catalog, { repoUrl: 'https://github.com/o/r' }).includes('https://github.com/o/r/issues/new?template=report-broken-listing.yml'));
});

test('cards show the vendor, Best, the type and the first three stages', () => {
  const l = byId('testmu-mcp');
  const html = Render.card(l, { taxonomy: catalog.taxonomy, best: new Set(['testmu-mcp']) });
  assert.match(html, /<p class="by">by<img class="vendor-logo" src="logos\/vendor-testmu-ai\.png" alt=""><b>TestMu AI<\/b><span class="best">Best<\/span><\/p>/);
  assert.ok(html.includes('<span class="pill">MCP Server</span>'));
  const labels = Object.fromEntries(catalog.taxonomy.stage_groups.flatMap((g) => g.values.map((v) => [v.id, v.label])));
  assert.ok(html.includes(`<span class="stages">${amp(l.stages.slice(0, 3).map((s) => labels[s]).join(' · '))}</span>`));
  assert.equal(html.includes('class="more"'), l.stages.length > 3);
  assert.ok(!/official|healthy/i.test(html), 'no Official or health labels on cards');
  assert.ok(!Render.card(l, { taxonomy: catalog.taxonomy, best: new Set() }).includes('class="best"'));
});

test('install notes show in the drawer, escaped, and not among capabilities', () => {
  const l = { ...byId('kane-cli'), install: { ...byId('kane-cli').install, notes: ['Needs Node.js 18 or newer', '<b>x</b>'] } };
  const html = connectorPage(l, catalog, {});
  const list = html.match(/<ul class="notes install-notes">(.*?)<\/ul>/s);
  assert.ok(list, 'notes list is rendered');
  assert.ok(list[1].includes('<li>Needs Node.js 18 or newer</li>'));
  assert.ok(list[1].includes('&lt;b&gt;x&lt;/b&gt;'));
  assert.ok(!connectorPage({ ...byId('kane-cli'), install: { ...byId('kane-cli').install, notes: undefined } }, catalog, {}).includes('install-notes'));
});

test('canonical link and structured data appear only when the site URL is known', () => {
  const l = byId('testmu-mcp');
  const html = connectorPage(l, catalog, { siteUrl: 'https://www.testmuai.com/connectors' });
  assert.ok(html.includes('<link rel="canonical" href="https://www.testmuai.com/connectors/testmu-mcp/">'));
  assert.match(html, /<script type="application\/ld\+json">\{"@context":"https:\/\/schema.org","@type":"SoftwareApplication"/);
  assert.ok(!connectorPage(l, catalog, {}).includes('rel="canonical"'));
  const evil = { ...l, name: '</script><script>x()</script>' };
  assert.ok(!connectorPage(evil, catalog, { siteUrl: 'https://x.example/' }).includes('</script><script>x()'));
});

test('"where you use it" filters follow type, protocol and platform', () => {
  const P = catalog.taxonomy.protocols;
  const places = (id) => Render.placesOf(byId(id), P);
  assert.ok(places('testmu-mcp').includes('ai') && places('testmu-mcp').includes('agents'));
  assert.ok(places('hyperexecute-cli').includes('ci'));
  assert.ok(places('playwright-skill').includes('frameworks'));
  assert.deepEqual(places('browserstack-migration-skill').filter((p) => p === 'migrate' || p === 'frameworks'), ['migrate']);
  for (const l of catalog.listings) assert.ok(Render.placesOf(l, P).length > 0, `${l.id} shows under at least one filter`);
});

test('buildPages writes each connector page, a redirect from the old address and a sitemap', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'pages-'));
  try {
    fs.mkdirSync(path.join(out, 'removed-listing'));
    assert.equal(buildPages(out, catalog, { best, siteUrl: 'https://www.testmuai.com/connectors/' }), catalog.count);
    assert.ok(fs.existsSync(path.join(out, 'index.html')));
    assert.ok(fs.existsSync(path.join(out, 'kane-cli', 'index.html')));
    assert.ok(!fs.existsSync(path.join(out, 'removed-listing')), 'pages of removed listings are dropped');
    assert.match(fs.readFileSync(path.join(out, 'connectors', 'kane-cli', 'index.html'), 'utf8'), /url=\.\.\/\.\.\/kane-cli\//);
    assert.ok(fs.readFileSync(path.join(out, 'sitemap.xml'), 'utf8').includes('<loc>https://www.testmuai.com/connectors/kane-cli/</loc>'));
  } finally {
    fs.rmSync(out, { recursive: true, force: true });
  }
});

test('buildPages refuses reserved ids and unknown Best ids', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'pages-'));
  try {
    const clash = { ...catalog, listings: [{ ...byId('kane-cli'), id: 'assets' }] };
    assert.throws(() => buildPages(out, clash, {}), /reserved/);
    assert.throws(() => buildPages(out, catalog, { best: ['no-such-listing'] }), /best\.json/);
  } finally {
    fs.rmSync(out, { recursive: true, force: true });
  }
});

test('"Also listed in" shows each directory, linked when it has a URL, escaped', () => {
  const l = { ...byId('kane-cli'), listed_in: [{ name: 'Glama', url: 'https://glama.ai/x' }, { name: 'In-app <b>only</b>' }] };
  const html = connectorPage(l, catalog, {});
  assert.match(html, /<h3 id="d-listed" class="h4">Also listed in<\/h3>/);
  assert.match(html, /<a href="https:\/\/glama\.ai\/x" target="_blank" rel="noopener">Glama<svg/);
  assert.ok(html.includes('<span>In-app &lt;b&gt;only&lt;/b&gt;</span>'));
  assert.ok(!connectorPage({ ...byId('kane-cli'), listed_in: undefined }, catalog, {}).includes('Also listed in'));
});
