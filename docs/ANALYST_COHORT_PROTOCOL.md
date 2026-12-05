# P81 — Analyst cohort protocol

Objective: evaluate supply-comparison coverage and evidence limitations across a reproducible, bounded Solana pool sample. This is a ranked convenience sample, not a random or market-representative study.

- Endpoint: GET /api/v3/onchain/pools/megafilter, Analyst authentication via x-cg-pro-api-key. Official contract: https://docs.coingecko.com/reference/pools-megafilter .
- Two pages per band, ordered by returned volume-ranked position. A: pool reserve [1000,10000) USD; B: [10000,100000] USD. Both: reported pool FDV 10000–1000000 USD and 24h volume at least 1000 USD.
- Ten distinct base mints maximum per band; global deduplication; exclude native WSOL, USDC and JUP. Recheck response identity, exact decimal metrics and bounds locally. No market-cap/FDV equivalence, pool reserve is not token-wide liquidity.
- Freeze selected mints before supply capture. Do not replace failures or fill an undersized band by changing the thresholds. Store returned/invalid/outside/excluded/duplicate/over-target counts.
- Obtain Analyst token supply and finalized RPC supply for every selected mint. First two mints in each band are preselected for additional mint and public liquidity context, not all 20. Report this context denominator separately.
- Four discovery requests maximum. At most four selected mints per wave, eight weighted RPC request units per wave, 61-second spacing between waves. Shared local eight-unit/60-second per-origin request budget. Maximum 24 Analyst requests, 28 RPC request units, four public pool requests in a completed full-size run; no retries or fallback. A supply-level rate/budget failure stops remaining captures and records them as not attempted.
- Save discovery and frozen plan before the capture loop; store each completed row and verified bundle incrementally in ignored qa-local/analyst-cohort-*; final summary retains the selected/failed/not-attempted denominator. A failed discovery does not produce a cohort; partial rows after interruption are not a completed study.
- No key or real response in Git. The launcher accepts one hidden key input, restores the previous process environment on exit and does not persist the key. The CLI prints only progress counts and final summary counts.

Mock-contract validation only at P81. The real Megafilter entitlement, response shapes/coverage, actual credit consumption and cohort outcomes remain unverified. P70 proved a different Analyst endpoint, not this one. Public source/demo remain unchanged until actual validation and data-rights review.

P82 update: authenticated Megafilter and bounded cohort capture exercised successfully in private local research; all selected receipts replayed. P83 adds offline report and follow-up verification; see ANALYST_RESEARCH_REPORT.md and TRANSACTION_RECONCILIATION.md. No actual values or aggregates are authorized for publication by these checks.
