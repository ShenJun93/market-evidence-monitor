# P84 — Independent user validation protocol

Target users: a Solana token researcher, analyst or crypto data writer who needs to verify a supply claim before publishing. Recruit 2–3 independent consenting participants. Do not supply the answer during the task or label automated QA as user feedback. No personal identifying data needed.

Give participants the updated synthetic demo or local standalone file, not private receipts. Ask them to:
1. Explain what the product does after opening the page, without coaching.
2. Navigate Discover and Detect and explain whether different supply amounts prove a provider error.
3. Navigate Investigate and Reconcile, identify the reconciled amount and state which discrepancy the burn explains.
4. Load the synthetic example, open Evidence Card, download and identify its limitations.
5. Explain whether the tool would help their own research next week, and name the missing feature or obstacle that matters most.

Observe task completion independently, time to first correct explanation, navigation mistakes, and verbatim anonymized feedback. Suggested acceptance: each participant distinguishes RPC reduction from cross-provider discrepancy; at least two of three finish the core workflow without assistance; at least two identify a specific plausible recurring use. If fewer than three participants, report the actual denominator rather than extrapolating. These are internal usability gates, not judging odds.

Record results privately (participant codes, tasks, time, feedback, consent to quote if desired). No results claimed until actual sessions occur. Automated responsive/browser QA is separate.

## Release priorities
- P0: public source and demo must match tested revision; refreshed screenshots and <=3-minute truthful video, accessible anonymously.
- P0: grant-specific actual-data sharing rights unresolved; publish synthetic examples only until verified. Do not include private captures or actual-data aggregates in Git or video without clearance.
- P0: final eligibility and submission review. The RC history begins 2026-12-05; private precursor provenance must be checked rather than inferred from RC creation date.
- P1: independent target-user sessions and fix only observed high-impact usability failures.
- P1: consider safe repeat Analyst observations only if they answer a concrete unresolved research question; no speculative causal claims.
- Defer additional broad engine expansion.
