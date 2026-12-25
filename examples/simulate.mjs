import { MatchRules, FootballRules, GoalkeeperPhysics, TacticalAI } from '../src/index.js';
const seed = process.argv[2] || 'league-demo';
const result = MatchRules.simulateRemainder({currentMinute: 0, targetMinute:90, score:[0,0], homeRating:76, awayRating:72, userOnHomeTeam:true, userPosition:'ST', seed});
console.log(`Home ${result.score[0]} : ${result.score[1]} Away (seed: ${seed})`);
for (const goal of result.events) console.log(`${goal.minute}' ${goal.team===0?'Home':'Away'} goal (${goal.scorer})`);
console.log('Touchline restart:', FootballRules.classifyOutOfPlay({x:20,z:34.12,lastTouchTeam:0}).type);
console.log('Defensive shape:', TacticalAI.getProfile('defensive-block').formation);
console.log('Goalkeeper contact:', GoalkeeperPhysics.resolveContact({intent:{type:'catch',reachable:true},ball:{y:0.8},horizontalDistance:0.2,incomingSpeed:8,keeper:{rating:80}}).outcome);
