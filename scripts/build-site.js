#!/usr/bin/env node
'use strict';

// Builds the static Connectors & Plugins site into dist/site/:
//   index.html, <id>/ (one page per connector), connectors/<id>/ (redirects from the old address),
//   catalog.json, logos/, assets/, guides/, .nojekyll, and sitemap.xml when SITE_URL is set.
// health.json is written next to it by scripts/check-health.js.
// The repo link comes from GITHUB_REPOSITORY in Actions, or REPO_URL locally.
// SITE_URL is the public address of the page, e.g. https://www.testmuai.com/connectors/ (canonical links, sitemap).
// site/best.json lists the connectors labelled Best, in the order they're shown first.

const fs = require('node:fs');
const path = require('node:path');
const { validateFiles, listingFiles, formatResults } = require('./lib/validate');
const { buildCatalog } = require('./build-catalog');
const { ROOT } = require('./lib/taxonomy');
const { buildGuides } = require('./build-guides');
const { buildPages } = require('./build-pages');

function main() {
  const report = validateFiles(listingFiles());
  if (!report.results.every((r) => r.ok)) {
    console.error(formatResults(report.results));
    console.error('\nSite not built: fix the listings above first.');
    return 1;
  }
  const out = path.join(ROOT, 'dist', 'site');
  fs.mkdirSync(path.join(out, 'logos'), { recursive: true });

  const catalog = buildCatalog(report.listings, report.taxonomy);
  fs.writeFileSync(path.join(out, 'catalog.json'), `${JSON.stringify(catalog)}\n`);

  const used = new Set(catalog.listings.flatMap((l) => [l.logo, l.vendor.logo].filter(Boolean)));
  for (const logo of used) fs.copyFileSync(path.join(ROOT, logo), path.join(out, logo));

  const repoUrl =
    process.env.REPO_URL ||
    (process.env.GITHUB_REPOSITORY ? `${process.env.GITHUB_SERVER_URL || 'https://github.com'}/${process.env.GITHUB_REPOSITORY}` : '');
  const best = JSON.parse(fs.readFileSync(path.join(ROOT, 'site', 'best.json'), 'utf8'));
  const siteUrl = process.env.SITE_URL || '';
  fs.writeFileSync(path.join(out, '.nojekyll'), '');
  fs.cpSync(path.join(ROOT, 'site', 'assets'), path.join(out, 'assets'), { recursive: true });
  const pages = buildPages(out, catalog, { repoUrl, best, siteUrl });
  const guides = buildGuides(out, repoUrl);

  console.log(`Built ${path.relative(ROOT, out)}/ with ${catalog.count} listing(s), ${pages} connector page(s) and ${guides.length} guide(s)${repoUrl ? ` (repo: ${repoUrl})` : ''}${siteUrl ? ` for ${siteUrl}` : ''}`);
  return 0;
}

process.exitCode = main();
