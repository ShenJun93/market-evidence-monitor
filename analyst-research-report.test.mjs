import {test} from 'node:test';
import assert from 'node:assert/strict';
import {magnitude} from './analyst-cohort-report.mjs';
const r=(a,b,da=0,db=0,status='unverified_comparability')=>({r:{amount:a,decimals:da},g:{amount:b,decimals:db},result:{status,observedComparison:a===b&&da===db?'match':'difference'}});
test('magnitude uses exact normalized quantities and boundaries',()=>{
 for(const [b,band] of [['10000','equal'],['10001','under_1pct'],['10100','1_to_under_10pct'],['11000','10_to_under_100pct'],['20000','100pct_or_more'],['0','100pct_or_more']])assert.equal(magnitude(r('10000',b)).band,band);
 assert.equal(magnitude(r('100','1000')).analystOver10x,false);
 assert.equal(magnitude(r('100','1001')).analystOver10x,true);
 assert.equal(magnitude(r('0','1')).band,'zero_rpc_baseline');
 assert.equal(magnitude(r('100','1000',0,1)).direction,'equal');
 assert.equal(magnitude(r('100','1')).direction,'rpc_higher');
 assert.equal(magnitude(r('100','1',0,0,'not_comparable')).band,'not_assessed');
});
