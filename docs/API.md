# API notes

Import `FootballRules`, `MatchRules`, `TacticalAI`, and `GoalkeeperPhysics` from `src/index.js`. The module objects are frozen and have no external dependency. The examples use Node ES modules. Methods not listed below are available on the corresponding exported object but are still experimental; consult source before integrating them.

## TypeScript

Version 0.2.0 bundles `src/index.d.ts`; the package exports resolve it automatically when using TypeScript NodeNext or compatible tooling. See [the typed consumer example](../examples/typed-consumer.mts). TypeScript is dev-only and is not needed to run the JavaScript modules. Declaration types describe inputs and outputs but do not enforce numeric ranges at runtime; continue to validate inputs. Experimental helpers are typed but remain subject to change.

## Typical methods

| Call | Return / behavior |
| --- | --- |
| `FootballRules.PITCH` | frozen pitch constants in metres |
| `FootballRules.attackDirection(0, false)` | `1`, or `-1` when reversed |
| `FootballRules.traceFlight({x:51,y:1,z:0},{x:54,y:1,z:0})` | first frame, goal, touchline or goal-line crossing with intersection position and fraction, or `null` |
| `FootballRules.classifyOutOfPlay({x:0,z:35,lastTouchTeam:0})` | restart object with `type`, `awardedTeam`, position and reason, or `null` |
| `FootballRules.evaluateOffsidePass({attackerX:31,ballX:20,attackDirection:1,defenderXs:[49,30,13]})` | position and line information; the position itself does not imply an offence |
| `FootballRules.createOffsidePhase({team:0,candidates:['p1']})` | phase to use in involvement evaluation |
| `FootballRules.classifyFoul({x:-43,z:0,offenseTeam:0})` | restart and disciplinary result |
| `FootballRules.disciplinaryDecision('reckless',1)` | second-yellow dismissal |
| `FootballRules.validateSubstitution({substitutions:[],windowsUsed:[],currentWindow:1},'out','in')` | `ok`, reason, and window usage |
| `MatchRules.simulateRemainder({...})` | `{score, userGoals, events}`; see README for complete input |
| `MatchRules.simulateShootout({homeRating:80,awayRating:70,seed:'cup'})` | score, winner, kick history, sudden-death rounds |
| `MatchRules.advanceClock(44,2,90,false)` | halftime event and minute 45; duration is real seconds for a 90-minute simulated match |
| `MatchRules.advanceLooseBall(ball,0.016)` | updates the position and velocity in an existing ball object; supply finite coordinates and time step |
| `TacticalAI.getFormation('high-press')` | eleven fresh `{role,x,z}` slot objects |
| `TacticalAI.getProfile('defensive-block')` | tactical parameters including formation label |
| `TacticalAI.deriveSkillProfile('GK',80,1)` | generated bounded skill values |
| `GoalkeeperPhysics.resolveContact({intent:{type:'catch',reachable:true},ball:{y:0.5},horizontalDistance:0.1,incomingSpeed:6,keeper:{rating:80}})` | outcome such as miss, catch, smother, claim, palm or parry |
| `GoalkeeperPhysics.getDivePose({progress:0.5,side:1})` | abstract pose angles, body lift and extension, not rigged artwork |
| `GoalkeeperPhysics.buildDeflection({attackDirection:1,incomingSpeed:20})` | deflection vector |

## Tactical profiles

`possession`, `high-press`, `counterattack`, `defensive-block`, `wing-focused`, `direct-play`.

## Limits

This library supplies simplified game mechanics. It is not a certified officiating or betting prediction model, not an official football governing-body implementation, and does not simulate the full playable 11v11 rendering loop. Calling games must implement movement, collision scheduling, team state management, UI and validation. Regression tests cover representative mechanics and deterministic properties; they do not prove every law interpretation, tactic quality, performance or integration scenario.
