'use strict';

// Writes the connectors page (index.html) and one page per connector (<id>/index.html).
// A connector's page is the same page with its details drawer already open, so its URL can be
// shared and search engines index the full listing. The old address, connectors/<id>/, redirects.
// Cards and the drawer come from site/assets/render.js, which the browser uses too.
// Called by build-site.js.

const fs = require('node:fs');
const path = require('node:path');
const { ROOT } = require('./lib/taxonomy');
const Render = require('../site/assets/render.js');

const { esc } = Render;
const PER_PAGE = 12; // matches PER_PAGE in site/index.html
const TITLE = 'Connectors & Plugins · TestMu AI';
const DESCRIPTION = 'MCP servers, plugins, CLIs, agent skills and integrations that let your agents test with TestMu AI.';
// Top-level folders of the built site; a listing with one of these ids would overwrite it.
const RESERVED = new Set(['assets', 'logos', 'guides', 'connectors']);

/** JSON for an inline <script>: "</script>" inside a string can't end the tag early. */
const inlineJson = (v) => JSON.stringify(v).replace(/</g, '\\u003c');

function head({ title, description, base, canonical, jsonLd }) {
  return [
    base ? `<base href="${base}">` : '',
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}">`,
    canonical ? `<link rel="canonical" href="${esc(canonical)}">` : '',
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    canonical ? `<meta property="og:url" content="${esc(canonical)}">` : '',
    jsonLd ? `<script type="application/ld+json">${inlineJson(jsonLd)}</script>` : '',
  ].filter(Boolean).join('\n');
}

/**
 * Fills site/index.html. opts: { template, repoUrl, best: [ids], siteUrl }.
 * open: the listing whose drawer is built open (a connector page), or null (the connectors page).
 */
function renderPage(catalog, opts, open) {
  const ctx = { taxonomy: catalog.taxonomy, best: new Set(opts.best), repoUrl: opts.repoUrl };
  const first = Render.sortListings(catalog.listings, opts.best).slice(0, PER_PAGE);
  const siteUrl = opts.siteUrl ? opts.siteUrl.replace(/\/?$/, '/') : '';
  const canonical = siteUrl && (open ? `${siteUrl}${open.id}/` : siteUrl);
  const meta = open
    ? head({
      title: `${open.name} · ${TITLE}`,
      description: open.summary || open.integration.summary,
      base: '../',
      canonical,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: open.name,
        description: open.summary || open.integration.summary,
        applicationCategory: 'DeveloperApplication',
        url: canonical || undefined,
        publisher: { '@type': 'Organization', name: open.vendor.name, url: open.vendor.url },
      },
    })
    // "./" too: the drawer changes the address to <id>/, and relative links must keep resolving from the root.
    : head({ title: TITLE, description: DESCRIPTION, base: './', canonical });

  let html = opts.template
    .replace('<!--HEAD-->', meta)
    .replace('<!--GRID-->', first.map((l) => Render.card(l, ctx)).join('\n'))
    .replace('<!--YEAR-->', String(new Date().getFullYear()))
    .replace("/*REPO_URL*/''", inlineJson(opts.repoUrl || ''))
    .replace('/*BEST*/[]', inlineJson(opts.best));
  if (open) {
    html = html
      .replace('<body data-open="">', `<body data-open="${esc(open.id)}" class="drawer-open">`)
      .replace('<!--DRAWER-->', Render.drawer(open, ctx))
      .replace('<div class="scrim" id="scrim" hidden>', '<div class="scrim" id="scrim">')
      .replace('aria-labelledby="d-name" hidden>', 'aria-labelledby="d-name">');
  } else {
    html = html.replace('<!--DRAWER-->', '');
  }
  return html;
}

function loadTemplate() {
  return fs.readFileSync(path.join(ROOT, 'site', 'index.html'), 'utf8');
}

/** The connectors page (no drawer open). */
function indexPage(catalog, opts = {}) {
  return renderPage(catalog, { best: [], template: loadTemplate(), ...opts }, null);
}

/** One connector's page: the connectors page with its drawer open. */
function connectorPage(l, catalog, opts = {}) {
  return renderPage(catalog, { best: [], template: loadTemplate(), ...opts }, l);
}

function redirectPage(id) {
  const to = `../../${encodeURIComponent(id)}/`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Moved</title>
<link rel="canonical" href="${to}">
<meta http-equiv="refresh" content="0; url=${to}">
<meta name="robots" content="noindex">
</head>
<body><p>This connector moved to <a href="${to}">a new address</a>.</p></body>
</html>
`;
}

function sitemap(catalog, siteUrl) {
  const base = siteUrl.replace(/\/?$/, '/');
  const urls = [base, ...catalog.listings.map((l) => `${base}${encodeURIComponent(l.id)}/`)];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${esc(u)}</loc></url>`).join('\n')}
</urlset>
`;
}

/**
 * Writes index.html, <id>/index.html for every listing, redirects from connectors/<id>/,
 * and sitemap.xml when siteUrl is known. opts: { repoUrl, best, siteUrl }. Returns how many connector pages were written.
 */
function buildPages(outDir, catalog, opts = {}) {
  const ids = new Set(catalog.listings.map((l) => l.id));
  for (const id of ids) if (RESERVED.has(id)) throw new Error(`Listing id "${id}" is reserved for a folder of the site; rename the listing.`);
  for (const id of opts.best || []) if (!ids.has(id)) throw new Error(`site/best.json names "${id}", which isn't a listing.`);

  const full = { best: [], template: loadTemplate(), ...opts };
  fs.writeFileSync(path.join(outDir, 'index.html'), renderPage(catalog, full, null));

  // Drop pages of removed listings: every folder that isn't a reserved one is a connector page.
  for (const entry of fs.readdirSync(outDir, { withFileTypes: true })) {
    if (entry.isDirectory() && !RESERVED.has(entry.name)) fs.rmSync(path.join(outDir, entry.name), { recursive: true, force: true });
  }
  const old = path.join(outDir, 'connectors');
  fs.rmSync(old, { recursive: true, force: true });
  for (const l of catalog.listings) {
    fs.mkdirSync(path.join(outDir, l.id), { recursive: true });
    fs.writeFileSync(path.join(outDir, l.id, 'index.html'), renderPage(catalog, full, l));
    fs.mkdirSync(path.join(old, l.id), { recursive: true });
    fs.writeFileSync(path.join(old, l.id, 'index.html'), redirectPage(l.id));
  }
  if (opts.siteUrl) fs.writeFileSync(path.join(outDir, 'sitemap.xml'), sitemap(catalog, opts.siteUrl));
  return catalog.listings.length;
}

module.exports = { buildPages, connectorPage, indexPage, redirectPage };
