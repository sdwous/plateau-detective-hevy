
import assert from 'node:assert';import {createRequire} from 'node:module';
const {analyse,demoData,fromHevyWorkouts,e1rm}=createRequire(import.meta.url)('./app.js');
assert.ok(Math.abs(e1rm(100,5)-116.7)<0.1);
const bench=analyse(demoData().filter(d=>d.exercise==='Bench Press'));
assert.equal(bench.plateau,true);assert.ok(bench.verdict);assert.ok(bench.prescription.topSetKg>0);
const squat=analyse(demoData().filter(d=>d.exercise==='Squat'));
assert.equal(squat.plateau,false);
const mapped=fromHevyWorkouts([{start_time:'2026-12-01T10:00:00Z',exercises:[{title:'Bench Press',sets:[{weight_kg:80,reps:5},{weight_kg:60,reps:8}]}]}]);
assert.equal(mapped[0].topWeight,80);assert.equal(mapped[0].volumeKg,880);
console.log('hevy tests OK',bench.verdict.id,bench.slopePctPerWeek);
