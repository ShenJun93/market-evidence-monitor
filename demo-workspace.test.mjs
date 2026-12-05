import {test} from 'node:test';import assert from 'node:assert/strict';
import {demoEntries} from './demo-workspace.mjs';import {verifyBundle} from './bundle.mjs';
test('demo fixtures replay and remain synthetic',async()=>{const entries=await demoEntries();assert.equal(entries.length,4);assert.ok(entries.every(x=>x.receipt.synthetic&&verifyBundle(x).ok&&x.card.includes('SYNTHETIC EXAMPLE')));assert.equal(entries.at(-1).context.mintEvidence.status,'captured');assert.equal(entries[2].context.poolEvidence.status,'captured');});
