# Publication security gate — P74

Scope: release candidate only; never publish the original research repository.
- Gitleaks 8.30.1 all-ref scan at 01cf782: 8 commits, no findings. Git fsck passed. All commit email addresses checked without displaying them: GitHub noreply.
- Historical tracked-file inventory has no private receipt, real .env, or qa-local artifact.
- stage-pages.mjs independently regenerates all seven deterministic fixtures, compares their JSON to the tracked fixtures, rebuilds the standalone demo, checks exact artifact equality, and rejects unexpected network or capture/import code. Staging contains only index.html and .nojekyll. This is a narrow preflight, not a security certification.
- Standalone demo is not the live capture server. Never expose the localhost server publicly. Imported receipts are self-reported evidence; replay cannot authenticate provenance, timestamps, or synthetic/live labels.
- No third-party runtime npm dependency. Python/Playwright/Pillow and FFmpeg are local QA/render tools, not bundled dependencies. Source license is not selected. Public source visibility is not an open-source license. Owner must approve a license (MIT is a simple option if the owner wants broad reuse); no permission grant made by this audit.
- Linked textual attribution exists but final on-chain attribution needs the official GeckoTerminal logo and source-appropriate link per the CoinGecko brand guide. Do not claim endorsement or apply an open-source license to provider brand assets or data. Grant-specific retention and redistribution permissions remain unverified.

## Proposed zero-cost hosting
Use a new public GitHub repository for the audited RC source, only after owner approval. Use a separate gh-pages branch containing the two validated files from qa-local/pages-stage; configure Pages to serve branch root, or use a manually approved static-only workflow. No API key, no raw provider receipt, no private QA directory, no server deployment. GitHub Free supports Pages for public repositories. Do not create the remote or publish during P74.

Steps for a later authorized publication:
1. Reconfirm git status, all-ref secret scan, fixture regeneration and stage hash.
2. Confirm license decision, rights, repository owner/name and intended public files.
3. Publish RC source only; publish the allowlisted static artifact separately. Verify the actual HTTPS URL and mobile/desktop interaction; do not invent URLs.
4. Upload approved video to an accepted link-viewable service; validate link anonymously before submission.

References:
- https://brand.coingecko.com/resources/attribution-guide
- https://support.coingecko.com/articles/1043089972-what-are-the-differences-between-commercial-and-custom-licenses
- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository
- https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data/

P74 stage SHA-256: 3912fc0ed86bea468bdc736084d188139dbe06919460f49c007d50eb6297a539.
No public repository, Pages deployment, video upload or submission created.

P76 update: official attribution guide rechecked. Official Brand Kit download could not be retrieved; no unverified logo added. Live on-chain text attribution now uses source-appropriate wording and links. Evidence Card includes retrieval-gap caveat and explicit liquidity-source attribution. Logo compliance and grant-specific rights remain open. New standalone artifact SHA-256: 1e48716b99e4771b1242cdb0ecdcea546f0158d8bddcbcccb022321127f27fbe. Old P74 hash is historical only.

P78 update: official Brand Kit retrieved successfully; unmodified GeckoTerminal lockup integrated with source-specific hyperlink and adjacent attribution. See THIRD_PARTY_BRAND.md for asset provenance. Offline browser verification covered synthetic-hidden logo, mocked public context, actual private Analyst receipt, exact image bytes and no external requests. Public demo strips the logo and uses only synthetic examples. 124 unit tests and five static viewport checks passed. Current staged artifact SHA-256 3f3e18829752c057d3e240c1537a72420d7a5b34c898aece5827508e1a7a951d. Logo integration verified technically, not a blanket legal compliance opinion. Source license/owner authorization and grant-specific rights remain open. No publication.

P79: owner approved the proposed MIT license (original work only) and public RC repository plus synthetic-only GitHub Pages. The account handle is used in the copyright notice, without inferring a legal name. Publication of real provider data, private research repository, video upload and contest submission remain outside this approval.
