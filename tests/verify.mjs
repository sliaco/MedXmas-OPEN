import assert from 'node:assert/strict';
import {scorePersonality,types,questions,maxima} from '../src/personality.js';
import {books,totals} from '../src/data.js';
assert.equal(questions.length,8);assert.ok(questions.every(q=>q.options.length===4));
const theoretical=Object.fromEntries(types.map(t=>[t.code,questions.reduce((n,q)=>n+Math.max(...q.options.map(o=>o.weights[t.code]||0)),0)]));assert.deepEqual(theoretical,maxima);
const fixture=[0,1,2,3,0,1,2,3];assert.deepEqual(scorePersonality(fixture,8675309),scorePersonality(fixture,8675309));const otherSeed=scorePersonality(fixture,42);assert.ok(otherSeed.some(r=>r.mixed!==scorePersonality(fixture,8675309).find(x=>x.code===r.code).mixed));
let counts=Object.fromEntries(types.map(t=>[t.code,0]));let rawCounts={...counts};
for(let i=0;i<65536;i++){let n=i;const a=[];for(let j=0;j<8;j++){a.push(n%4);n=Math.floor(n/4)}const ranked=scorePersonality(a,2026);counts[ranked[0].code]++;const base=[...ranked].sort((a,b)=>b.normalized-a.normalized||b.raw-a.raw||a.order-b.order);rawCounts[base[0].code]++;assert.notEqual(ranked[0].code,ranked[1].code);assert.ok(ranked.every(r=>Number.isFinite(r.mixed)&&r.normalized<=1));}
assert.ok(Object.values(counts).every(n=>n>0));assert.equal(Object.values(counts).reduce((a,b)=>a+b),65536);
const a=[...fixture];a[0]=3;a[0]=0;assert.deepEqual(scorePersonality(a,11),scorePersonality(fixture,11));
assert.ok(books.length>=55);assert.equal(new Set(books.map(b=>b.id)).size,books.length);const t=totals([{pages:244},{pages:null}]);assert.equal(t.pages,244);assert.equal(t.unknown,1);assert.equal(t.known,1);assert.equal(totals([]).pages,0);
console.log(JSON.stringify({combinations:65536,withFestiveRandom:counts,normalizedWithoutRandom:rawCounts,books:books.length,nursing:books.filter(b=>b.categories.includes('护理学')).length},null,2));
