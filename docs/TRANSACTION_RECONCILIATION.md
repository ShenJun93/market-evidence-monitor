# Transaction reconciliation

Offline CLI: `node transaction-reconciliation.mjs <followup-json> <case-id> <history-json>`.

Replays original supply and later same-slot consistent mint/supply evidence, then validates bounded finalized mint-address signature/transaction records, raw hashes, request identity, successful transaction identity, exact atomic mint/burn arithmetic, and stored derivations. Supports original SPL Token only. Reports incomplete coverage separately; no assertion of complete ledger coverage or provider authenticity. A reconciliation concerns the observed RPC supply reduction, not the Analyst/RPC discrepancy or its cause.

The research capture script and actual response bodies remain in ignored qa-local/. CLI makes no network requests. No public real-data sharing or publication implied. Test fixtures are invented.
