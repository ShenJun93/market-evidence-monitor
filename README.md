# Market Evidence Monitor

A research workspace for checking Solana supply-related claims before publishing them. Compare finalized mint supply with reported market supply, isolate arithmetic changes by source, inspect evidence scope, and export a replayable research case. Local replay checks consistency, not independent provider authenticity. No trading recommendation.

[Open the interactive synthetic demo](https://shenjun93.github.io/market-evidence-monitor/) — no key, wallet, or live provider requests. For actual market observations, run the local capture application below.

## Long Tail Hackathon — new feature built from 1 December 2026

This entry is the **Analyst cohort research and transaction-reconciliation workflow**, developed on 5 December 2026 on top of the existing Market Evidence Monitor research workspace. The earlier workspace is the foundation, not the claim of new hackathon work. The public release was derived from an earlier private research checkpoint, so its first public commit alone is not evidence of the precursor's creation date.

- Baseline: [a46e78c](https://github.com/ShenJun93/market-evidence-monitor/tree/a46e78ce19752272c570104a0ff75b6916f2842c).
- New feature: [5c69e05](https://github.com/ShenJun93/market-evidence-monitor/commit/5c69e0595a3c2c14978ee62928a706c10079d93c) adds Analyst Megafilter discovery, frozen sample selection and bounded cohort capture; [e9ea68d](https://github.com/ShenJun93/market-evidence-monitor/commit/e9ea68da5de07aff6a21e6c8063d2a00392cb4ff) adds cohort replay, research reporting, RPC follow-up, transaction reconciliation and an interactive synthetic walkthrough.
- [Review the feature diff](https://github.com/ShenJun93/market-evidence-monitor/compare/a46e78c...e9ea68d).
- Judge workflow: open the guided synthetic demo; then follow the cohort CLI and report instructions below to run a real local investigation with your own authorized API access. The transaction reconciliation CLI validates saved bounded RPC history; the hosted walkthrough demonstrates the arithmetic using invented data.

The new workflow is a distinct batch-research capability, not a claim that all earlier workspace code was newly written during the event. Local live capture and replay have been exercised. No actual provider figures, raw responses or credentials are included in the public demonstration.

## Setup

Requires Node.js 24+. No npm dependencies.

- node --test
- node report.mjs
- node live-server.mjs
- Open http://127.0.0.1:8787 in your browser.

The offline demonstration uses seven generated synthetic fixtures. Its quantities and timestamps are illustrative and do not describe actual market conditions. The source schemas are simulated. Live capture is separate and uses read-only public endpoints by default. Analyst access requires a process-local key and has been exercised with real credentials through the CLI, including a bounded long-tail discovery and supply cohort on 2026-12-05. Never place keys in source or the browser.

Local imports recheck supply and optional mint and liquidity evidence. Downloaded bundles are private research artifacts, not permission to redistribute provider data. History is bounded to 12 observations per tab.

## Verification

Run node --test. With Python Playwright and Edge installed, run python browser_qa.py after generating report.html, and python live_qa.py for public-provider integration. Live QA makes network requests and stores raw test artifacts under ignored qa-local/. No wallet or transaction is required.

Fixture generator: node generate-synthetic.mjs (requires the seven fixture filenames to be absent; refuses overwrite). All offline examples are invented.

## Release status

Source derived from private research checkpoint 5670c3d without its Git history or raw API fixtures. The original code and synthetic viewer were published with owner approval in P79. Actual API responses remain private. Confirm applicable grant-specific data rights before sharing real-data reports or fixtures. The localhost server is not hardened for public deployment. Do not publish generated live QA artifacts, captured raw receipts or secrets.

References: https://www.coingecko.com/en/api_terms ; https://brand.coingecko.com/resources/attribution-guide ; https://www.geckoterminal.com/terms-conditions

Evidence Card: after a successful capture or local import, open the research summary and download a limited text card. It includes the exact observed delta, mint, source attribution, capture time, slot, scope, caveats and receipt hash references, not raw API responses. Synthetic cards are explicitly labeled; actual-data cards remain local research only until sharing rights are confirmed. Run python card_qa.py for an isolated synthetic import/export browser test.

P68 scope: Mint Evidence supports original SPL Token and Token-2022 with only metadataPointer/tokenMetadata extensions (or no extensions). Unrecognized extensions are rejected; no claim of comprehensive Token-2022 support. The localhost server shares a conservative per-origin rolling budget of eight request units per 60 seconds, charging each RPC batch item separately. HTTP 429 imposes at least 60 seconds of cooldown and honors a longer Retry-After. It does not auto-retry. These are local limits, not official provider quotas. Context failures retain safe reason codes; imported reasons describe reported capture failures and are not independently authenticated. Standalone CLI and original research cohort do not yet share this server budget. RPC JSON-level 429 is classified in mint batches, but does not activate the HTTP-header cooldown mechanism. A private live smoke test on the first fixed P67 cohort mint passed mint receipt replay with different finalized slots; P69 subsequently replayed all four public-provider cohort bundles; P70 subsequently validated one Analyst CLI capture. See https://solana.com/developers/docs/tokens/extensions/metadata and https://solana.com/developers/docs/tokens/extensions/scaled-ui-amount.

P70: the user completed the hidden-input local launcher successfully. The resulting private Analyst receipt passed CLI replay, bundle verification and browser import, attribution, and limited Evidence Card download with external browser requests blocked. No API key was persisted for reuse. At P70, live Analyst browser capture and long-tail coverage remained untested; the latter was subsequently exercised through the CLI in P81–P82. No raw data or credential is included in tracked files.

P71: redesigned responsive workspace and one-click local synthetic demo. The demo loads four validated example receipts, including a three-observation history and separate mint/pool contexts. It makes no upstream requests and never evicts existing session observations to load examples. Run python demo_qa.py for browser verification at 320, 390, 768, 1024 and 1440 px. The demo is not a live market claim. The localhost server remains local-only; no public deployment approval.

## How CoinGecko API is used

The local workspace compares CoinGecko Analyst onchain token supply observations (server-side key) or public GeckoTerminal observations with finalized Solana supply. Provider timestamps and equivalence of supply definitions are not established. The public-only liquidity context describes one returned page, not market-wide liquidity. No provider error is inferred solely from a difference. Analyst CLI authentication, Megafilter discovery and cohort replay passed locally; browser-based Analyst live capture is not yet tested.

For a bounded cohort, run `run-analyst-cohort-local.ps1` in PowerShell (hidden key prompt), or configure a process-local `COINGECKO_API_KEY` securely and run `node analyst-cohort.mjs`. Use `node analyst-research-report.mjs <cohort-directory>` to replay and generate a private Markdown report without further requests. See docs/ANALYST_COHORT_PROTOCOL.md and docs/ANALYST_RESEARCH_REPORT.md. Actual research output is excluded from the public demo.

## How Solana is used

Read-only finalized getTokenSupply and getAccountInfo requests provide exact supply amounts, mint account metadata, and slot alignment. Original SPL Token and metadata-only Token-2022 mints are supported; unknown extensions are excluded. Same-slot internal consistency is not independent corroboration. No wallet or transaction is necessary. The offline transaction reconciliation CLI checks bounded finalized mint-address history and exact mint/burn arithmetic against observed RPC supply changes; see docs/TRANSACTION_RECONCILIATION.md. It does not establish the cause of a cross-provider discrepancy.

## Standalone demonstration

Run node build-public-demo.mjs and open public-demo/index.html. This is an interactive static viewer with four invented observations and a four-step guided research walkthrough (Discover, Detect, Investigate, Reconcile). The walkthrough uses independent invented quantities and build-checked reconciliation arithmetic. No actual provider responses are embedded. No backend, API key, live capture, or upstream requests. Replay occurs during the build; download and replay bundles locally for further verification. The full working local application remains available via node live-server.mjs. Run python public_demo_qa.py for offline browser checks.

![Desktop synthetic demonstration](docs/screenshots/synthetic-desktop.png)

![Mobile synthetic demonstration](docs/screenshots/synthetic-mobile.png)

See docs/SUBMISSION_READINESS.md for the outstanding publication gates and video storyboard, and docs/USER_VALIDATION.md for the evaluation protocol.

## License

Original project code, documentation and synthetic examples are MIT licensed. Third-party assets, trademarks and provider data are excluded. See LICENSE, NOTICE.md and docs/THIRD_PARTY_BRAND.md. Public source availability does not grant permission to redistribute API responses. The hosted synthetic viewer is not a live market feed.
