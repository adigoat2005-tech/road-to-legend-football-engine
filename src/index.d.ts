/** Public and experimental JavaScript engine API, v0.2.0. */
export type Team = 0 | 1;
export type Direction = -1 | 1;
export type EntityId = string | number;
export type Seed = string | number;
export type Score = [home: number, away: number];
export interface Point { x: number; z: number }
export interface Vector extends Point { y: number }
export interface PlayerRef { id?: EntityId; entityId?: EntityId }
export interface PlayerTouch extends PlayerRef { team: Team }
export interface Ball { pos: Vector; vel: Vector; owner?: unknown }
export interface TouchBall<P extends PlayerTouch = PlayerTouch> {
  lastTouchTeam?: Team;
  lastTouchPlayer?: P;
  lastPasser?: P | null;
}
export type Role = 'GK'|'CB'|'LB'|'RB'|'LWB'|'RWB'|'CDM'|'CM'|'CAM'|'LM'|'RM'|'LW'|'RW'|'CF'|'ST';
export type Tactic = 'possession'|'high-press'|'counterattack'|'defensive-block'|'wing-focused'|'direct-play';
export type Severity = 'careless'|'reckless'|'excessive-force'|'denial-of-obvious-goal';
export type Card = 'none'|'yellow'|'red'|'red-second-yellow';
export interface PitchDimensions {
  halfLength: number; halfWidth: number; goalHalfWidth: number; goalHeight: number;
  postRadius: number; ballRadius: number; goalDepth: number; penaltyDepth: number;
  penaltyHalfWidth: number; penaltySpotDistance: number; goalAreaDepth: number;
  cornerRadius: number; surfaceLength: number; surfaceWidth: number;
}
export interface FrameHit extends Vector { kind: 'frame'; t: number; normal: Vector }
export interface BoundaryHit extends Vector { kind: 'goal'|'goal-line'|'touchline'; t: number; normal: undefined }
export type FlightHit = FrameHit | BoundaryHit;
export interface RestartDecision { type: 'throw-in'|'goal-kick'|'corner'; awardedTeam: Team; defendingTeam?: Team; position: Point; reason: string }
export interface OutOfPlayOptions extends Point { lastTouchTeam: Team; secondHalf?: boolean; boundary?: 'touchline'|'goal-line' }
export interface OffsideOptions { attackerX: number; ballX: number; attackDirection: Direction; defenderXs: readonly (number|{x:number})[]; attackerBodyXs?: readonly number[] }
export interface OffsideDecision {
  isOffsidePosition: boolean; attackerProjection: number; ballProjection: number;
  secondLastDefenderProjection: number; offsideLine: number;
}
export type OffsideCandidate = string | PlayerRef;
export interface OffsidePhase {
  team: Team; minute: number; restartType: string; exempt: boolean;
  candidates: OffsideCandidate[]; active: boolean;
}
export type OffsideAction = 'opponent-deliberate-play'|'new-teammate-play'|'restart'|'deflection'|'rebound'|'deliberate-save'|'plays-ball'|'interferes-with-opponent'|'gains-advantage-after-save';
export interface OffsideInvolvement { offence: boolean; reset: boolean; reason: string }
export interface HandballOptions extends Point {
  team: Team; ownGoalX: number; goalkeeper?: boolean; illegalKeeperHandling?: boolean;
  directGoal?: boolean; immediateGoal?: boolean; deliberate?: boolean;
  armUnnaturallyEnlargesBody?: boolean; deniesObviousGoal?: boolean; stopsPromisingAttack?: boolean;
}
export interface HandballDecision {
  offence: boolean; type: 'indirect-free-kick'|'direct-free-kick'|'penalty'|null;
  awardedTeam: Team|null; offenseTeam: Team; inOwnPenaltyArea: boolean; deliberate: boolean; card: Card; reason: string;
}
export interface FoulOptions extends Point { offenseTeam: Team; secondHalf?: boolean; severity?: Severity; previousYellows?: number }
export interface FoulDecision { type: 'penalty'|'direct-free-kick'; awardedTeam: Team; offenseTeam: Team; inPenaltyArea:boolean; card:Card; position:Point }
export interface SubstitutionState {
  substitutions: readonly {outgoingId:EntityId; incomingId:EntityId}[];
  windowsUsed: readonly EntityId[]; currentWindow?: EntityId; onPitchIds?: readonly EntityId[];
  benchIds?: readonly EntityId[]; halfTime?: boolean;
}
export interface SubstitutionRules { maxSubstitutions?:number; maxWindows?:number; extraTime?:boolean; extraTimeAdditionalSubs?:number|boolean; extraTimeAdditionalWindow?:boolean }
export type SubstitutionDecision = {ok:false;reason:string} | {ok:true;reason:null;usesWindow:boolean;maxSubs:number;windowsRemaining:number};
export interface AdvantageOptions {
  severity?:Severity|'violent-conduct'|'second-caution'; disciplinaryCard?:Card;
  offendedTeamHasPossession?:boolean; clearAttackingOpportunity?:boolean; clearImmediateGoalChance?:boolean;
}
export interface AddedTimeStats { substitutions?:number; injuries?:number; cards?:number; goals?:number; otherStoppages?:number }
export const FootballRules: Readonly<{
  PITCH: Readonly<PitchDimensions>;
  traceFlight(a:Readonly<Vector>,b:Readonly<Vector>):FlightHit|null;
  /** Mutates position, velocity and owner. Only a frame hit is valid. */
  rebound(ball:Ball,hit:FrameHit):void;
  attackDirection(team:Team,secondHalf?:boolean):Direction;
  defendingTeamAtGoal(goalX:number,secondHalf?:boolean):Team;
  classifyOutOfPlay(options:OutOfPlayOptions):RestartDecision|null;
  isInPenaltyArea(x:number,z:number,goalX:number):boolean;
  isOffsideExemptRestart(restartType:string):boolean;
  evaluateOffsidePass(options:OffsideOptions):OffsideDecision;
  createOffsidePhase(options:{team:Team;minute?:number;restartType?:string;candidates?:readonly OffsideCandidate[]}):OffsidePhase;
  evaluateOffsideInvolvement(phase:OffsidePhase|null,player:OffsideCandidate|null,action?:{kind?:OffsideAction}):OffsideInvolvement;
  classifyHandball(options:HandballOptions):HandballDecision;
  shouldPlayAdvantage(options?:AdvantageOptions):boolean;
  classifyFoul(options:FoulOptions):FoulDecision;
  disciplinaryDecision(severity:Severity,previousYellows:number):Card;
  validateSubstitution(state:SubstitutionState,outgoingId:EntityId,incomingId:EntityId,rules?:SubstitutionRules):SubstitutionDecision;
  estimateAddedTime(stats?:AddedTimeStats):number;
}>;

export interface MatchOptions {
  currentMinute:number; targetMinute?:number; score:Readonly<Score>;
  homeRating:number; awayRating:number; userOnHomeTeam?:boolean;
  userPosition?:Role; userFinishing?:number; seed?:Seed;
}
export interface GoalEvent { minute:number; team:Team; scorer:'user'|'teammate'|'opponent' }
export interface MatchResult { score:Score; userGoals:number; events:GoalEvent[] }
export interface ClockResult { minute:number; event:'fulltime'|'halftime'|null; halfTimeShown:boolean }
export interface PeriodState { startMinute:number; baseMinutes:number; elapsedSeconds:number; durationSeconds:number }
export interface PeriodResult {
  minute:number; elapsedSeconds:number; event:'period-end'|null; periodEndMinute:number;
  addedMinutes:number; totalDurationSeconds:number;
}
export interface ShootoutOptions { homeRating:number; awayRating:number; homeKeeperRating?:number; awayKeeperRating?:number; seed?:Seed }
export interface PenaltyKick { team:Team; kick:number; scored:boolean; score:Score; suddenDeathDecider?:boolean }
export interface ShootoutResult { score:Score; winner:Team; kicks:PenaltyKick[]; suddenDeathRounds:number }
export const MatchRules: Readonly<{
  /** Mutates ball coordinates. Supply finite values and a small nonnegative dt (seconds). */
  advanceLooseBall(ball:Ball,dt:number):void;
  getAttackDirection(team:Team,secondHalf?:boolean):Direction;
  scoringTeamAtGoalX(goalX:number,secondHalf?:boolean):Team;
  advanceClock(currentMinute:number,deltaSeconds:number,totalDurationSeconds:number,halfTimeShown?:boolean):ClockResult;
  advancePeriodClock(state:PeriodState,deltaSeconds:number,addedMinutes?:number):PeriodResult;
  simulateRemainder(options:MatchOptions):MatchResult;
  simulateShootout(options:ShootoutOptions):ShootoutResult;
  requiresWinner(options:{requiresWinner?:boolean;homeGoals:number;awayGoals:number}):boolean;
  recordTouch<P extends PlayerTouch,B extends TouchBall<P>>(ball:B,player:P,clearPasser?:boolean):B & {lastTouchTeam:Team;lastTouchPlayer:P;lastPasser?:P|null};
}>;

export interface KeeperAttributes { reflexes?:number; agility?:number; handling?:number; goalkeeperPositioning?:number; positioning?:number }
export interface KeeperContactOptions {
  intent?:{type?:'catch'|'claim-cross'|'dive'|'parry'|'palm'|'set';reachable?:boolean;saveRadius?:number};
  ball?:{y?:number}; keeper?:{rating?:number;attributes?:KeeperAttributes};
  horizontalDistance?:number; incomingSpeed?:number;
}
export interface KeeperContact { outcome:'miss'|'palm'|'claim'|'smother'|'catch'|'parry'; reach:number; maxHeight:number; quality:number; speed:number; height:number }
export interface DivePose {
  roll:number; pitch:number; bodyLift:number; leftArmX:number; rightArmX:number;
  leftArmZ:number; rightArmZ:number; leftLegX:number; rightLegX:number; extension:number; active:boolean;
}
export const GoalkeeperPhysics: Readonly<{
  resolveContact(options?:KeeperContactOptions):Readonly<KeeperContact>;
  getDivePose(options?:{type?:string;side?:number;progress?:number}):Readonly<DivePose>;
  buildDeflection(options:{attackDirection:Direction;incomingSpeed?:number;side?:number;quality?:number;palm?:boolean}):Readonly<Vector>;
}>;

export interface TacticalProfile {
  name:string; formation:string; width:number; lineHeight:number; compactness:number; pressIntensity:number;
  pressCount:number; directness:number; passRate:number; shotRate:number; dribbleRate:number;
  supportRun:number; forwardRun:number; passDistance:number; laneSafety:number; keeperDepth:number;
}
export interface FormationSlot extends Point { role:Role }
export interface SkillProfile { finishing:number; passing:number; dribbling:number; composure:number; pace:number; reflexes:number }
export interface SquadAttributes extends SkillProfile {
  acceleration:number; stamina:number; strength:number; agility:number; shortPassing:number; longPassing:number;
  crossing:number; vision:number; ballControl:number; shotPower:number; heading:number; defensiveAwareness:number;
  standingTackle:number; slidingTackle:number; interceptions:number; decisions:number; tacticalAwareness:number;
  positioning:number; handling:number; kicking:number; goalkeeperPositioning:number; workRate:number; aggression:number; reactions:number;
}
export interface ClubTactic { tactic?:string; tacticalIdentity?:string; style?:string; philosophy?:string; name?:string }
export interface ManagerOptions {
  baseTactic?:string; club?:ClubTactic; minute?:number; scoreDiff?:number; stamina?:number; teamRating?:number;
  opponentRating?:number; availableCount?:number; sentOff?:number; opponentTactic?:string;
}
export interface ManagerPlan { baseTactic:Tactic; activeTactic:Tactic; formation:string; reason:string; adapted:boolean }
export interface TacticalPlayer extends Point, PlayerRef { role?:Role; rating?:number; pace?:number; stamina?:number; tacticalAwareness?:number }
export interface DefensivePlayer extends TacticalPlayer { homeX:number; homeZ:number }
export interface Assignment {
  id:EntityId; assignment:'press'|'cover-shadow'|'intercept'|'recover'|'counter-press'|'counter-cover'|'counter-recover';
  targetX:number; targetZ:number; markerId:EntityId|null;
}
export interface DefensiveOptions { attackDirection:Direction; players:readonly DefensivePlayer[]; tactic?:string; ball?:Point; carrier?:TacticalPlayer; support?:readonly TacticalPlayer[]; looseBall?:boolean }
export interface ShapeOptions { attackDirection:Direction; homeX:number; homeZ:number; ballX:number; ballZ:number; tactic?:string; role?:Role; inPossession?:boolean; offsideLineProgress?:number }
export interface PassOptions { passer:Point; receiver:TacticalPlayer; attackDirection:Direction; opponents?:readonly TacticalPlayer[]; tactic?:string; aimX?:number; aimZ?:number }
export interface CarrierOptions { randomValue:number; distanceToGoal:number; tactic?:string; attributes?:Partial<SquadAttributes & {shooting:number}>; rating?:number; pressure?:number }
export interface KeeperTargetOptions { attackDirection:Direction;ballX:number;ballZ:number;ballY?:number;ballVelocity?:Vector;tactic?:string }
export interface KeeperTarget extends Point { saveThreat:boolean;timeToGoal:number|null;crossingHeight:number|null }
export interface KeeperAction { type:'set'|'catch'|'parry'|'dive'|'claim-cross';targetX:number;targetZ:number;reachable:boolean;saveThreat:boolean;timeToContact?:number;duration?:number;lateralGap?:number;saveRadius?:number }
export interface RunOptions {
  current:Point;home:Point;ball:Point;attackDirection:Direction;role?:Role;teammates?:readonly TacticalPlayer[];
  familiarity?:number;attributes?:Partial<SquadAttributes>;self?:TacticalPlayer;offsideLineProgress?:number;
}
export interface RunTarget extends Point {type:'support'|'overlap'|'underlap'|'hold-width'|'channel-run'|'third-man-support';runDistance:number;familiarity:number}
export interface CounterPressOptions { attackDirection:Direction;carrier:TacticalPlayer;players:readonly (DefensivePlayer & {id:EntityId})[];familiarity?:number;tactic?:string }
export interface ThirdManOptions<P extends TacticalPlayer> { passer:TacticalPlayer;receiver:TacticalPlayer;attackDirection:Direction;candidates?:readonly P[];opponents?:readonly TacticalPlayer[];tactic?:string;familiarity?:number }
export const TacticalAI: Readonly<{
  tactics:readonly Tactic[];
  resolveTactic(value?:string):Tactic;
  inferTactic(club?:ClubTactic):Tactic;
  getProfile(tactic?:string):Readonly<TacticalProfile>;
  getRoleCompatibility(playerRole:string,slotRole:string):number;
  deriveSkillProfile(role:string,overall?:number,seed?:number):Readonly<SkillProfile>;
  getFormation(tactic?:string):FormationSlot[];
  /** Experimental match-engine helpers below may evolve; see docs/API.md. */
  selectManagerPlan(options?:ManagerOptions):Readonly<ManagerPlan>;
  getOffsideLineProgress(opponents:readonly {x:number}[],attackDirection:Direction):number;
  isOnsideAtPass(options:{passer:{x:number};receiver:{x:number};opponents?:readonly {x:number}[];attackDirection:Direction}):boolean;
  pressAssignment(rank:number,tactic:string,distance:number,hasOpponentPossession:boolean):'hold'|'press'|'cover';
  buildDefensiveAssignments(options:DefensiveOptions):Assignment[];
  shapeTarget(options:ShapeOptions):Point;
  distancePointToSegment(point:Point,start:Point,end:Point):number;
  /** Returns -Infinity for an invalid, too distant or offside pass. */
  scorePass(options:PassOptions):number;
  chooseCarrierAction(options:CarrierOptions):'shoot'|'pass'|'dribble';
  goalkeeperTarget(options:KeeperTargetOptions):KeeperTarget;
  deriveSquadAttributes(role:string,overall?:number,seed?:number):Readonly<SquadAttributes>;
  initialTacticalFamiliarity(role:string,tactic?:string,seed?:number):number;
  advanceTacticalFamiliarity(current:number,awareness:number,dt:number):number;
  buildTacticalFamiliarityProfile(role:string,seed?:number,saved?:Partial<Record<Tactic,number>>):Record<Tactic,number>;
  attackingRunTarget(options:RunOptions):RunTarget;
  chooseThirdMan<P extends TacticalPlayer>(options:ThirdManOptions<P>):P|null;
  buildCounterPressAssignments(options:CounterPressOptions):Assignment[];
  goalkeeperAction(options:KeeperTargetOptions & {keeper?:Partial<Point> & {rating?:number;attributes?:KeeperAttributes}}):KeeperAction;
}>;
