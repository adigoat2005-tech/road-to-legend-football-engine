// Compile-only sample: npm run check:types
import { FootballRules, MatchRules, GoalkeeperPhysics, TacticalAI } from 'road-to-legend-football-engine';
import type { MatchOptions, MatchResult, Tactic, Team, Direction, Ball, FormationSlot } from 'road-to-legend-football-engine';

const scenario: MatchOptions = {
  currentMinute: 45, targetMinute: 90, score: [1, 0],
  homeRating: 78, awayRating: 75,
  userOnHomeTeam: true, userPosition: 'ST', seed: 'fixture-001',
};
const result: MatchResult = MatchRules.simulateRemainder(scenario);
const [home, away] = result.score;
const team: Team = 0;
const direction: Direction = FootballRules.attackDirection(team);
const restart = FootballRules.classifyOutOfPlay({x:0, z:35, lastTouchTeam:team});
if (restart) console.log(restart.type, restart.awardedTeam);
const profile: Tactic = TacticalAI.resolveTactic('low block');
const slots: FormationSlot[] = TacticalAI.getFormation(profile);
const shot = FootballRules.traceFlight({x:51,y:1,z:3.72},{x:54,y:1,z:3.72});
const ball: Ball = {pos:{x:51,y:1,z:3.72},vel:{x:20,y:0,z:0}};
if (shot?.kind === 'frame') FootballRules.rebound(ball,shot);
const keeper = GoalkeeperPhysics.resolveContact({
  intent:{type:'catch',reachable:true}, ball:{y:.5}, horizontalDistance:.1, incomingSpeed:6, keeper:{rating:80},
});
const plan = TacticalAI.selectManagerPlan({baseTactic:'possession',minute:80,scoreDiff:-1});
const shootout = MatchRules.simulateShootout({homeRating:80,awayRating:75,seed:'cup-final'});
console.log(home,away,direction,slots.length,keeper.outcome,plan.activeTactic,shootout.winner);

// Negative compile-time assertions must fail under strict TypeScript.
// @ts-expect-error invalid team; team is 0 or 1
FootballRules.attackDirection(3);
// @ts-expect-error the score must have two entries
MatchRules.simulateRemainder({...scenario,score:[1]});
// @ts-expect-error the rating is numeric
MatchRules.simulateRemainder({...scenario,homeRating:'80'});
// @ts-expect-error the direction is exactly -1 or 1
GoalkeeperPhysics.buildDeflection({attackDirection:0});
// @ts-expect-error a frozen profile cannot have its width mutated
TacticalAI.getProfile('possession').width = 9;
// @ts-expect-error frame-normal must be narrowed before rebounding
FootballRules.rebound(ball,shot);
