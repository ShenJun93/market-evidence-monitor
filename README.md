# Market Evidence Monitor — local release candidate

Research workspace for inspecting Solana supply observations and scoped market evidence. Local replay checks consistency, not independent provider authenticity. No trading recommendation.

## Setup

Requires Node.js 24+. No npm dependencies.

- node --test
- node report.mjs
- node live-server.mjs
- Open http://127.0.0.1:8787 in your browser.

The offline demonstration uses seven generated synthetic fixtures. Its quantities and timestamps are illustrative and do not describe actual market conditions. The source schemas are simulated. Live capture is separate and uses read-only public endpoints by default. Analyst access requires a process-local key and is not yet validated with real credentials. Never place keys in source or the browser.

Local imports recheck supply and optional mint and liquidity evidence. Downloaded bundles are private research artifacts, not permission to redistribute provider data. History is bounded to 12 observations per tab.

## Verification

Run node --test. With Python Playwright and Edge installed, run python browser_qa.py after generating report.html, and python live_qa.py for public-provider integration. Live QA makes network requests and stores raw test artifacts under ignored qa-local/. No wallet or transaction is required.

Fixture generator: node generate-synthetic.mjs (requires the seven fixture filenames to be absent; refuses overwrite). All offline examples are invented.

## Release status

Source derived from private research checkpoint 5670c3d without its Git history or raw API fixtures. Public publishing is NOT approved by this local checkpoint. Confirm applicable API terms, grant-specific data rights, attribution, dependency/license review, and Analyst live entitlement first. The localhost server is not hardened for public deployment. Do not publish generated live QA artifacts, captured raw receipts or secrets.

References: https://www.coingecko.com/en/api_terms ; https://brand.coingecko.com/resources/attribution-guide ; https://www.geckoterminal.com/terms-conditions

Evidence Card: after a successful capture or local import, open the research summary and download a limited text card. It includes the exact observed delta, mint, source attribution, capture time, slot, scope, caveats and receipt hash references, not raw API responses. Synthetic cards are explicitly labeled; actual-data cards remain local research only until sharing rights are confirmed. Run python card_qa.py for an isolated synthetic import/export browser test.
