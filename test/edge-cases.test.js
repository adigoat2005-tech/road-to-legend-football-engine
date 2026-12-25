import test from 'node:test';
import assert from 'node:assert/strict';
import { FootballRules as F, MatchRules as M, TacticalAI as T, GoalkeeperPhysics as K } from '../src/index.js';

test('goal-line restarts reverse with the half', () => {
  assert.equal(F.classifyOutOfPlay({x:53,z:8,lastTouchTeam:0,secondHalf:true}).type,'corner');
  assert.equal(F.classifyOutOfPlay({x:53,z:8,lastTouchTeam:1,secondHalf:true}).type,'goal-kick');
});
test('negative goal-end awards mirror positive goal-end', () => {
  const a=F.classifyOutOfPlay({x:53,z:8,lastTouchTeam:1});
  const b=F.classifyOutOfPlay({x:-53,z:-8,lastTouchTeam:0});
  assert.equal(a.type,b.type); assert.equal(a.awardedTeam,1-b.awardedTeam);
  assert.equal(a.position.x,-b.position.x); assert.equal(a.position.z,-b.position.z);
});
test('offside projects eligible body points and defender objects', () => {
  const p={attackerX:29,ballX:20,attackDirection:1,defenderXs:[{x:49},{x:30},{x:13}]};
  assert.equal(F.evaluateOffsidePass(p).isOffsidePosition,false);
  assert.equal(F.evaluateOffsidePass({...p,attackerBodyXs:[29,31]}).isOffsidePosition,true);
  assert.throws(()=>F.evaluateOffsidePass({...p,attackerBodyXs:[NaN]}),TypeError);
});
test('offside-exempt restart clears candidate list', () => {
  const p=F.createOffsidePhase({team:0,restartType:'throw-in',candidates:['p1']});
  assert.deepEqual(p.candidates,[]); assert.equal(p.active,false); assert.equal(p.exempt,true);
});
test('illegal keeper handling in own penalty area yields indirect free kick', () => {
  const r=F.classifyHandball({team:0,x:-44,z:0,ownGoalX:-52.5,goalkeeper:true,illegalKeeperHandling:true});
  assert.equal(r.offence,true); assert.equal(r.type,'indirect-free-kick'); assert.equal(r.awardedTeam,1);
});
test('penalty area follows the reversed direction', () => {
  assert.equal(F.classifyFoul({x:43,z:0,offenseTeam:0,secondHalf:true}).type,'penalty');
  assert.equal(F.classifyFoul({x:-43,z:0,offenseTeam:0,secondHalf:true}).type,'direct-free-kick');
});
test('serious foul advantage requires clear immediate goal chance', () => {
  assert.equal(F.shouldPlayAdvantage({severity:'excessive-force',offendedTeamHasPossession:true}),false);
  assert.equal(F.shouldPlayAdvantage({severity:'excessive-force',clearImmediateGoalChance:true}),true);
});
test('added-time estimate is bounded', () => {
  assert.equal(F.estimateAddedTime(),1);
  assert.equal(F.estimateAddedTime({injuries:30,goals:20}),8);
});
test('extra time can add substitution and window opportunities', () => {
  const s={substitutions:[0,1,2,3,4].map(i=>({outgoingId:'out'+i,incomingId:'in'+i})),windowsUsed:[1,2,3],currentWindow:4};
  assert.equal(F.validateSubstitution(s,'out5','in5').ok,false);
  const r=F.validateSubstitution(s,'out5','in5',{extraTime:true,extraTimeAdditionalSubs:1,extraTimeAdditionalWindow:true});
  assert.equal(r.ok,true);assert.equal(r.maxSubs,6);assert.equal(r.windowsRemaining,0);
});
test('period clock extends stoppage without moving backwards', () => {
  const state={startMinute:45,baseMinutes:45,elapsedSeconds:90,durationSeconds:90};
  const a=M.advancePeriodClock(state,2,2);
  const b=M.advancePeriodClock({...state,elapsedSeconds:a.elapsedSeconds},2,4);
  assert.equal(a.minute,91);assert.equal(b.minute,92);assert.equal(b.periodEndMinute,94);
  assert.equal(M.advancePeriodClock({...state,elapsedSeconds:96},20,4).event,'period-end');
});
test('no remaining time returns a fresh score tuple', () => {
  const score=[2,3]; const r=M.simulateRemainder({currentMinute:120,targetMinute:120,score,homeRating:80,awayRating:80});
  assert.deepEqual(r.score,[2,3]);assert.notEqual(r.score,score);assert.deepEqual(r.events,[]);
});
test('a shootout with custom keeper ratings is deterministically replayable', () => {
  const opts={homeRating:85,awayRating:75,homeKeeperRating:65,awayKeeperRating:95,seed:'keeper-ratings'};
  const a=M.simulateShootout(opts),b=M.simulateShootout(opts);
  assert.deepEqual(a,b);assert.notEqual(a.score[0],a.score[1]);assert.equal(a.kicks.filter(k=>k.team===a.winner&&k.scored).length,a.score[a.winner]);
  assert.throws(()=>M.simulateShootout({...opts,awayKeeperRating:101}),TypeError);
});
test('zero-second airborne integration preserves finite state', () => {
  const ball={pos:{x:1,y:3,z:2},vel:{x:4,y:5,z:6}}, before=structuredClone(ball);
  M.advanceLooseBall(ball,0);assert.deepEqual(ball,before);
});
test('contact rebound clears ball possession and reverses the normal speed', () => {
  const hit=F.traceFlight({x:51,y:1,z:3.72},{x:54,y:1,z:3.72});assert.equal(hit?.kind,'frame');
  const ball={pos:{x:51,y:1,z:3.72},vel:{x:20,y:0,z:0},owner:'p1'};
  const before=ball.vel.x*hit.normal.x;F.rebound(ball,hit);
  const after=ball.vel.x*hit.normal.x+ball.vel.y*hit.normal.y+ball.vel.z*hit.normal.z;
  assert.ok(before<0&&after>0);assert.equal(ball.owner,null);
});
test('late game changes tactical plan based on score and stamina', () => {
  assert.equal(T.selectManagerPlan({baseTactic:'possession',minute:79,scoreDiff:1}).activeTactic,'defensive-block');
  assert.equal(T.selectManagerPlan({baseTactic:'possession',minute:79,scoreDiff:-1,stamina:20}).activeTactic,'direct-play');
  assert.equal(T.selectManagerPlan({baseTactic:'possession',minute:79,scoreDiff:-1,stamina:80}).activeTactic,'high-press');
});
test('tactical passing rejects an offside receiver', () => {
  const opts={passer:{x:10,z:0},receiver:{x:35,z:1},opponents:[{x:48,z:0},{x:30,z:8}],attackDirection:1};
  assert.equal(T.scorePass(opts),-Infinity);
  assert.ok(Number.isFinite(T.scorePass({...opts,receiver:{x:25,z:1}})));
});
test('shape targets respect offside safety margin', () => {
  const t=T.shapeTarget({homeX:20,homeZ:0,ballX:35,ballZ:0,tactic:'high-press',role:'ST',attackDirection:1,inPossession:true,offsideLineProgress:23});
  assert.ok(t.x<=21.9+1e-8);
});
test('keeper deflection validates direction and keeps vectors finite', () => {
  assert.throws(()=>K.buildDeflection({attackDirection:0}),TypeError);
  const a=K.buildDeflection({attackDirection:1,incomingSpeed:0,side:-1,palm:true});
  assert.ok([a.x,a.y,a.z].every(Number.isFinite)); assert.ok(a.x>0&&a.y>0&&a.z<0);
});
