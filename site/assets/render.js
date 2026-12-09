// HTML for the connectors page, shared by the build (Node, for the static HTML search engines see)
// and the browser (filters, pagination and the details drawer). One copy, so both always match.
// Loaded in Node with require(), in the browser as window.Render.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Render = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const label = (list, id) => (list.find((x) => x.id === id) || { label: id }).label;

  const COPY_ICON = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6.26" y="2" width="7.74" height="7.74" rx="0.77"/><path d="M4.32 6.26H2.77A0.77 0.77 0 0 0 2 7.03v6.2c0 .42.35.77.77.77h6.2c.42 0 .77-.35.77-.77v-1.55"/></svg>';
  const EXT_ICON = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 3.5H3.5v9h9v-3M9 3h4v4M13 3L7.5 8.5"/></svg>';
  const CLOSE_ICON = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>';

  /**
   * Install instructions as [tab label, text, caption?] triples.
   * Remote MCP servers get Claude Code, Cursor, VS Code and generic JSON tabs; local (stdio) MCP servers
   * get Claude Code and JSON; CLIs, plugins and integrations get their own command (with the env vars
   * to set first) or install page. taxonomyProtocols: the protocol list from taxonomy.yaml.
   */
  function snippets(l, taxonomyProtocols) {
    const out = [];
    const install = l.install || {};
    const env = install.env || [];
    const mcp = (l.protocols || []).map((id) => taxonomyProtocols.find((p) => p.id === id)).filter((p) => p && p.mcp);
    const remoteMcp = install.url && mcp.some((p) => p.install_requires === 'url');
    const localMcp = install.command && mcp.some((p) => p.install_requires === 'command');
    const json = (o) => JSON.stringify(o, null, 2);

    if (remoteMcp) {
      out.push(['Claude Code', `claude mcp add --transport http ${l.id} ${install.url}`, 'Run in your terminal, then /mcp in Claude Code to sign in.']);
      out.push(['Cursor', json({ mcpServers: { [l.id]: { url: install.url } } }), 'Add to ~/.cursor/mcp.json.']);
      out.push(['VS Code', json({ servers: { [l.id]: { type: 'http', url: install.url } } }), 'Add to .vscode/mcp.json, then start it from the MCP view.']);
      out.push(['JSON config', json({ mcpServers: { [l.id]: { type: 'http', url: install.url } } }), 'For any other MCP client.']);
    }
    if (localMcp) {
      const [cmd, ...args] = install.command.split(' ');
      const cfg = { command: cmd, args };
      if (env.length) cfg.env = Object.fromEntries(env.map((e) => [e.name, `<your ${e.name}>`]));
      out.push([remoteMcp ? 'Local (stdio)' : 'Claude Code', `claude mcp add ${l.id} -- ${install.command}`]);
      out.push([remoteMcp ? 'Local JSON' : 'JSON config', json({ mcpServers: { [l.id]: cfg } })]);
    }
    if (!remoteMcp && install.url) out.push(['Install', `Install from:\n${install.url}`]);
    if (!localMcp && install.command) {
      out.push(['Command', [...env.map((e) => `export ${e.name}=<your ${e.name}>`), install.command].join('\n')]);
    }
    return out;
  }

  const isMcp = (l, protocols) => (l.protocols || []).some((id) => (protocols.find((p) => p.id === id) || {}).mcp);
  const FRAMEWORKS = /\b(Appium|Espresso|XCUITest|Flutter|Detox|Cypress|Playwright|Puppeteer|Selenium)\b/;
  const AGENTS = /Claude Code|Codex|Cursor|Copilot|Gemini|Kiro/i;
  const CI = /GitHub Actions|Jenkins|CircleCI|GitLab|Azure Pipelines/i;

  // "Where you use it" filters, worked out from each listing's type, protocols and platform.
  const PLACES = [
    { id: 'ai', label: 'AI assistants', test: (l, P) => isMcp(l, P) || /n8n/i.test(l.integration.platform || '') },
    { id: 'agents', label: 'Coding agents and IDEs', test: (l, P) => isMcp(l, P) || AGENTS.test(l.integration.platform || '') },
    { id: 'ci', label: 'CI/CD', test: (l) => l.type === 'cli' || CI.test(l.integration.platform || '') },
    { id: 'frameworks', label: 'Test frameworks', test: (l) => FRAMEWORKS.test(l.name) && !/^Migrate from /i.test(l.name) },
    { id: 'migrate', label: 'Migration', test: (l) => /^Migrate from /i.test(l.name) },
  ];
  const placesOf = (l, protocols) => PLACES.filter((p) => p.test(l, protocols)).map((p) => p.id);

  function vendorLogo(l, cls) {
    return l.vendor.logo ? `<img class="${cls}" src="${esc(l.vendor.logo)}" alt="">` : '';
  }
  const by = (l, best) => `<p class="by">by${vendorLogo(l, 'vendor-logo')}<b>${esc(l.vendor.name)}</b>${best ? '<span class="best">Best</span>' : ''}</p>`;

  // stage id -> label, per taxonomy.
  const stageCache = new WeakMap();
  function stageLabels(taxonomy) {
    if (!stageCache.has(taxonomy)) {
      stageCache.set(taxonomy, Object.fromEntries(taxonomy.stage_groups.flatMap((g) => g.values.map((v) => [v.id, v.label]))));
    }
    return stageCache.get(taxonomy);
  }

  /** ctx: { taxonomy, best: Set of ids } */
  function card(l, ctx) {
    const t = ctx.taxonomy;
    const names = stageLabels(t);
    const stages = l.stages.slice(0, 3).map((s) => names[s] || s).join(' · ');
    return `<article class="card" data-id="${esc(l.id)}">
  <div class="c-top">
    <img class="logo" src="${esc(l.logo)}" alt="" width="40" height="40" loading="lazy">
    <div class="c-title">
      <h3><a class="card-link" href="${esc(l.id)}/">${esc(l.name)}</a></h3>
      ${by(l, ctx.best.has(l.id))}
    </div>
  </div>
  <p class="summary">${esc(l.summary || l.integration.summary)}</p>
  <div class="c-foot"><span class="pill">${esc(label(t.types, l.type))}</span><span class="stages">${esc(stages)}</span>${l.stages.length > 3 ? `<span class="more">+${l.stages.length - 3}</span>` : ''}</div>
</article>`;
  }

  /** The details drawer. ctx: { taxonomy, best, repoUrl, tab } */
  function drawer(l, ctx) {
    const t = ctx.taxonomy;
    const names = stageLabels(t);
    const snips = snippets(l, t.protocols);
    const active = Math.max(0, snips.findIndex(([name]) => name === ctx.tab));
    const env = l.install.env || [];
    const notes = l.install.notes || [];
    const caps = l.integration.capabilities || [];
    const listedIn = l.listed_in || [];
    const auth = { oauth: 'OAuth with your TestMu AI account', 'api-key': 'Your TestMu AI username and access key', basic: 'Your TestMu AI username and access key', none: 'None needed' }[l.install.auth];
    const ext = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}</a>`;
    const links = [
      ext(l.integration.docs_url, 'Setup guide'),
      l.docs_url !== l.integration.docs_url ? ext(l.docs_url, 'Documentation') : '',
      l.support.url ? ext(l.support.url, 'Support') : '',
      l.support.email ? `<a href="mailto:${esc(l.support.email)}">${esc(l.support.email)}</a>` : '',
      ext(l.privacy_url, 'Privacy policy'),
      ctx.repoUrl ? ext(`${ctx.repoUrl}/issues/new?template=report-broken-listing.yml&title=${encodeURIComponent(`[Broken] ${l.id}`)}`, 'Report a problem') : '',
    ].filter(Boolean);

    return `<div class="d-close"><button class="icon-btn" type="button" data-close aria-label="Close">${CLOSE_ICON}</button></div>
<div class="d-body">
  <header class="d-head">
    <img class="logo lg" src="${esc(l.logo)}" alt="">
    <div>
      <h2 id="d-name" class="h3">${esc(l.name)}</h2>
      <div class="d-tags"><span class="d-by">${vendorLogo(l, 'vendor-logo')}by ${esc(l.vendor.name)}</span><span class="pill">${esc(label(t.types, l.type))}</span>${ctx.best.has(l.id) ? '<span class="best">Best</span>' : ''}</div>
    </div>
  </header>
  ${l.summary ? `<p>${esc(l.summary)}</p>` : ''}
  ${l.stages.length ? `<div class="d-stages"><span class="k">Stages</span>${l.stages.map((s) => `<span class="pill">${esc(names[s] || s)}</span>`).join('')}</div>` : ''}

  <section aria-labelledby="d-install">
    <h3 id="d-install" class="h4">Install</h3>
    ${snips.length > 1 ? `<div class="seg" role="tablist" aria-label="Choose your client">${snips.map(([name], i) => `<button class="tab" type="button" role="tab" id="tab-${i}" aria-selected="${i === active}" aria-controls="snip-${i}">${esc(name)}</button>`).join('')}</div>` : ''}
    ${snips.map(([, text, caption], i) => `<div class="snip" id="snip-${i}" role="tabpanel"${snips.length > 1 ? ` aria-labelledby="tab-${i}"` : ''}${i === active ? '' : ' hidden'}>${caption ? `<p class="caption">${esc(caption)}</p>` : ''}<div class="code"><button class="btn sm copy" type="button" data-copy-snip>${COPY_ICON}<span>Copy</span></button><pre>${esc(text)}</pre></div></div>`).join('')}
    ${notes.length ? `<ul class="notes install-notes">${notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
    ${auth ? `<p class="auth"><strong>Sign-in:</strong> ${esc(auth)}</p>` : ''}
  </section>

  ${listedIn.length ? `<section aria-labelledby="d-listed"><h3 id="d-listed" class="h4">Also listed in</h3><ul class="listed">${listedIn.map((d) => `<li>${d.url ? `<a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.name)}${EXT_ICON}</a>` : `<span>${esc(d.name)}</span>`}</li>`).join('')}</ul></section>` : ''}

  ${env.length ? `<section aria-labelledby="d-env"><h3 id="d-env" class="h4">You'll need</h3><div class="env">${env.map((e) => `<div><code>${esc(e.name)}</code>${e.required ? '' : ' <span class="muted">(optional)</span>'} · ${esc(e.description)}</div>`).join('')}</div></section>` : ''}

  <section aria-labelledby="d-caps">
    <h3 id="d-caps" class="h4">What it can do</h3>
    ${caps.length ? `<ul class="caps">${caps.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : `<p>${esc(l.integration.summary)}</p>`}
  </section>

  <section class="d-links" aria-labelledby="d-links">
    <h3 id="d-links" class="h4">Links</h3>
    <div>${links.join('')}</div>
  </section>
</div>`;
  }

  const TYPE_ORDER = ['mcp-server', 'cli', 'plugin', 'agent-skill', 'api-integration', 'webhook', 'agent'];
  /** Best first (in the order maintainers listed them), then by type, migration skills last, then by name. */
  function sortListings(list, best) {
    const rank = (l) => {
      const b = best.indexOf(l.id);
      return [b === -1 ? best.length : b, TYPE_ORDER.indexOf(l.type), /^Migrate from /.test(l.name) ? 1 : 0];
    };
    return list.slice().sort((a, b) => {
      const x = rank(a), y = rank(b);
      for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i];
      return a.name.localeCompare(b.name);
    });
  }

  return { esc, label, snippets, PLACES, placesOf, card, drawer, TYPE_ORDER, sortListings };
});
