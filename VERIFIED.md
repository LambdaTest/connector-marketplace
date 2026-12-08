# Verified listings

A listing can use the `verified` or `official` badge only if its id is in the table below.
The validator reads this file, so a partner cannot give themselves a badge by editing their own listing.

## What "verified" means

Before a maintainer adds a row, they confirm all of these:

1. **Tested by us.** We installed the connector from its listing and ran at least one real task end to end against each product in its `products` list.
2. **Healthy endpoint.** For remote connectors, `health_url` answers with a healthy response (the nightly link check keeps checking this).
3. **Docs.** `docs_url` explains setup, auth and every tool or endpoint the connector exposes.
4. **Support.** The `support` contact answered a test request within 2 business days.
5. **Privacy.** `privacy_url` covers the data the connector handles.

If any of these stop being true, a maintainer removes the row and the listing goes back to `community`.

## How to request verification

Open an issue that links your merged listing and says it is ready for verification. Only maintainers (see `CODEOWNERS`) can edit this file.

## Verified

| id | verified on | verified by | notes |
| --- | --- | --- | --- |
| `testmu-mcp` | _pending_ | _pending_ | First-party. Run the checklist above before going public |
| `kane-cli` | _pending_ | _pending_ | First-party |
| `smartui-cli` | _pending_ | _pending_ | First-party |
| `hyperexecute-cli` | _pending_ | _pending_ | First-party |
| `testmu-tunnel` | _pending_ | _pending_ | First-party |
| `testmu-jenkins` | _pending_ | _pending_ | First-party |
| `rook-cli` | _pending_ | _pending_ | First-party |
| `kane-qe-plugin` | _pending_ | _pending_ | First-party |
| `kane-cli-agent-tests` | _pending_ | _pending_ | First-party |
| `rook-plugin` | _pending_ | _pending_ | First-party |
| `testmu-browser-cloud` | _pending_ | _pending_ | First-party |
| `kane-cli-skill` | _pending_ | _pending_ | First-party |
| `kane-testing-skills` | _pending_ | _pending_ | First-party |
| `rook-skills` | _pending_ | _pending_ | First-party |
| `testmu-agent-skills` | _pending_ | _pending_ | First-party |
| `testmu-migration-skills` | _pending_ | _pending_ | First-party |
| `hyperexecute-skill` | _pending_ | _pending_ | First-party |
| `smartui-skill` | _pending_ | _pending_ | First-party |
| `accessibility-skill` | _pending_ | _pending_ | First-party |
| `testmu-mobile-skills` | _pending_ | _pending_ | First-party |
| `testing-best-practices-skills` | _pending_ | _pending_ | First-party |
| `kane-cli-browser-run-action` | _pending_ | _pending_ | First-party |
| `kane-cli-pr-action` | _pending_ | _pending_ | First-party |
| `kane-cli-kiro-power` | _pending_ | _pending_ | First-party |
| `testmu-cursor-plugin` | _pending_ | _pending_ | First-party |
| `testmu-n8n-node` | _pending_ | _pending_ | First-party |
| `kane-qe-skills` | _pending_ | _pending_ | First-party |
| `agent-testing-checks-skill` | _pending_ | _pending_ | First-party |
| `appium-skill` | _pending_ | _pending_ | First-party |
| `applitools-migration-skill` | _pending_ | _pending_ | First-party |
| `aws-device-farm-migration-skill` | _pending_ | _pending_ | First-party |
| `azure-playwright-migration-skill` | _pending_ | _pending_ | First-party |
| `browserstack-migration-skill` | _pending_ | _pending_ | First-party |
| `cypress-cloud-migration-skill` | _pending_ | _pending_ | First-party |
| `cypress-skill` | _pending_ | _pending_ | First-party |
| `detox-skill` | _pending_ | _pending_ | First-party |
| `digitalai-migration-skill` | _pending_ | _pending_ | First-party |
| `espresso-skill` | _pending_ | _pending_ | First-party |
| `firebase-test-lab-migration-skill` | _pending_ | _pending_ | First-party |
| `flaky-test-fixes-skill` | _pending_ | _pending_ | First-party |
| `flutter-testing-skill` | _pending_ | _pending_ | First-party |
| `headspin-migration-skill` | _pending_ | _pending_ | First-party |
| `kobiton-migration-skill` | _pending_ | _pending_ | First-party |
| `lowcode-tools-migration-skill` | _pending_ | _pending_ | First-party |
| `percy-migration-skill` | _pending_ | _pending_ | First-party |
| `perfecto-migration-skill` | _pending_ | _pending_ | First-party |
| `playwright-patterns-skill` | _pending_ | _pending_ | First-party |
| `playwright-skill` | _pending_ | _pending_ | First-party |
| `puppeteer-skill` | _pending_ | _pending_ | First-party |
| `saucelabs-migration-skill` | _pending_ | _pending_ | First-party |
| `selenium-patterns-skill` | _pending_ | _pending_ | First-party |
| `selenium-skill` | _pending_ | _pending_ | First-party |
| `selfhosted-grid-migration-skill` | _pending_ | _pending_ | First-party |
| `xcuitest-skill` | _pending_ | _pending_ | First-party |
