/* Deterministic football-law helpers. These model core restart and offside
   decisions for the current 105 x 68 m pitch; they are not a certified
   implementation of every IFAB Law or competition-specific regulation. */
export const FootballRules = (function () {
  'use strict';

  // All positions are in metres. Goal dimensions describe the clear opening.
  var PITCH = Object.freeze({
    halfLength:52.5, halfWidth:34, goalHalfWidth:3.66, goalHeight:2.44, postRadius:.06,
    ballRadius:.11, goalDepth:2.2, penaltyDepth:16.5, penaltyHalfWidth:20.16,
    penaltySpotDistance:11, goalAreaDepth:5.5, cornerRadius:1,
    surfaceLength:112, surfaceWidth:74
  });

  // Sweep the sphere against upright and crossbar cylinders before testing a
  // full crossing. Fast shots can travel more than a metre in a single tick.
  function traceFlight(a,b) {
    const {halfLength:L,halfWidth:W,goalHalfWidth:G,goalHeight:H,postRadius:R,ballRadius:r}=PITCH;
    if(Math.max(Math.abs(a.x),Math.abs(b.x))<L-R-r &&
       Math.max(Math.abs(a.z),Math.abs(b.z))<W+r)return null;
    const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
    let hit=null;
    function record(t,kind,normal) {
      if(t<0 || t>1 || (hit && hit.t<=t))return;
      hit={kind,t,x:a.x+t*dx,y:a.y+t*dy,z:a.z+t*dz,normal};
    }
    const end=Math.sign(b.x || a.x);
    function cylinder(crossbar,offset) {
      const u=a.x-end*L, v=(crossbar?a.y:a.z)-offset, dv=crossbar?dy:dz;
      const speed2=dx*dx+dv*dv, dot=u*dx+v*dv;
      if(speed2<1e-12 || dot>=0)return;
      const q=dot*dot-speed2*(u*u+v*v-(r+R)**2);
      if(q<0)return;
      const t=Math.max(0,(-dot-Math.sqrt(q))/speed2);
      if(t>1 || (crossbar ? Math.abs(a.z+t*dz)>G+2*R : a.y+t*dy>H+2*R))return;
      const len=Math.hypot(u+t*dx,v+t*dv)||1;
      const nx=(u+t*dx)/len, nyz=(v+t*dv)/len;
      record(t,'frame',{x:nx,y:crossbar?nyz:0,z:crossbar?0:nyz});
    }
    if(Math.max(Math.abs(a.x),Math.abs(b.x))>=L-R-r) {
      cylinder(false,-G-R);cylinder(false,G+R);cylinder(true,H+R);
    }
    if(Math.abs(b.z)>=W+r) {
      const t=dz ? (Math.sign(b.z)*(W+r)-a.z)/dz : 0;
      record(Math.max(0,t),'touchline');
    }
    if(Math.abs(b.x)>=L+r) {
      const t=Math.max(0,dx ? (end*(L+r)-a.x)/dx : 0);
      // Judge the opening at the plane of the posts, even on an angled shot.
      const plane=dx ? clamp((end*L-a.x)/dx,0,t) : t;
      const inside=Math.abs(a.z+plane*dz)<=G-r && a.y+plane*dy<=H-r;
      record(t,inside?'goal':'goal-line');
    }
    return hit;
  }

  function rebound(ball,hit) {
    const n=hit.normal,v=ball.vel;
    const impulse=1.68*Math.min(0,v.x*n.x+v.y*n.y+v.z*n.z);
    for(const axis of ['x','y','z']){
      ball.pos[axis]=hit[axis]+n[axis]*.001;
      v[axis]-=n[axis]*impulse;
    }
    ball.owner=null;
  }

  function finite(value, label) {
    if (!Number.isFinite(value)) throw new TypeError(label + ' must be a finite number');
  }

  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }

  function attackDirection(team, secondHalf) {
    if (team !== 0 && team !== 1) throw new TypeError('team must be 0 or 1');
    return team === 0 ? (secondHalf ? -1 : 1) : (secondHalf ? 1 : -1);
  }

  function defendingTeamAtGoal(goalX, secondHalf) {
    finite(goalX, 'goalX');
    if (goalX === 0) throw new TypeError('goalX must identify a goal end');
    // Home attack the right end in the first half; away defend it.
    if (goalX > 0) return secondHalf ? 0 : 1;
    return secondHalf ? 1 : 0;
  }

  function classifyOutOfPlay(options) {
    options = options || {};
    var x = options.x, z = options.z, lastTouchTeam = options.lastTouchTeam;
    var secondHalf = !!options.secondHalf;
    finite(x, 'x'); finite(z, 'z');
    if (lastTouchTeam !== 0 && lastTouchTeam !== 1) throw new TypeError('lastTouchTeam must be 0 or 1');

    const {halfLength:L,halfWidth:W,ballRadius:r}=PITCH;
    if (options.boundary==='touchline' || (!options.boundary && Math.abs(z)>=W+r-1e-8)) {
      return {type:'throw-in',awardedTeam:1-lastTouchTeam,
        position:{x:clamp(x,-L+.5,L-.5),z:Math.sign(z)*W},reason:'The whole ball crossed the touchline.'};
    }
    if (options.boundary==='goal-line' || Math.abs(x)>=L+r-1e-8) {
      const end=Math.sign(x),defending=defendingTeamAtGoal(x,secondHalf);
      if (lastTouchTeam!==defending) {
        return {type:'goal-kick',awardedTeam:defending,defendingTeam:defending,
          position:{x:end*(L-PITCH.goalAreaDepth),z:0},reason:'Attacker last touch.'};
      }
      return {type:'corner',awardedTeam:1-defending,defendingTeam:defending,
        position:{x:end*(L-.5),z:Math.sign(z||1)*(W-.5)},reason:'Defender last touch.'};
    }

    return null;
  }

  function isOffsideExemptRestart(restartType) {
    return restartType === 'throw-in' || restartType === 'corner' || restartType === 'goal-kick';
  }

  function isInPenaltyArea(x, z, goalX) {
    finite(x, 'x'); finite(z, 'z'); finite(goalX, 'goalX');
    if (goalX === 0) return false;
    var towardGoal = x * Math.sign(goalX);
    return towardGoal >= PITCH.halfLength - PITCH.penaltyDepth && towardGoal <= PITCH.halfLength && Math.abs(z) <= PITCH.penaltyHalfWidth;
  }

  function evaluateOffsidePass(options) {
    options = options || {};
    var attackerX = options.attackerX, ballX = options.ballX, attackDir = options.attackDirection;
    var defenders = options.defenderXs;
    finite(attackerX, 'attackerX'); finite(ballX, 'ballX');
    if (attackDir !== 1 && attackDir !== -1) throw new TypeError('attackDirection must be 1 or -1');
    if (!Array.isArray(defenders) || defenders.some(function (x) {
      return !(Number.isFinite(x) || (x && Number.isFinite(x.x)));
    })) throw new TypeError('defenderXs must contain finite x positions');

    // Law 11 uses the nearest eligible part of the attacker (head, body or feet),
    // excluding hands/arms. The prototype supplies a single centre point unless
    // a caller provides body-point x coordinates for a more detailed model.
    var attackerPoints = Array.isArray(options.attackerBodyXs) && options.attackerBodyXs.length
      ? options.attackerBodyXs : [attackerX];
    if (attackerPoints.some(function (x) { return !Number.isFinite(x); })) throw new TypeError('attackerBodyXs must contain finite numbers');
    var projectedAttacker = Math.max.apply(Math, attackerPoints.map(function (x) { return x * attackDir; }));
    var projectedBall = ballX * attackDir;
    var projectedDefenders = defenders.map(function (entry) { return (typeof entry === 'number' ? entry : entry.x) * attackDir; }).sort(function (a, b) { return b - a; });
    var secondLastDefender = projectedDefenders.length >= 2 ? projectedDefenders[1] : (projectedDefenders[0] == null ? -Infinity : projectedDefenders[0]);
    var line = Math.max(projectedBall, secondLastDefender);
    var isOffsidePosition = projectedAttacker > 1e-6 && projectedAttacker > line + 1e-6;
    return {
      isOffsidePosition: isOffsidePosition,
      attackerProjection: projectedAttacker,
      ballProjection: projectedBall,
      secondLastDefenderProjection: secondLastDefender,
      offsideLine: line
    };
  }

  function createOffsidePhase(options) {
    options = options || {};
    var team = options.team;
    if (team !== 0 && team !== 1) throw new TypeError('team must be 0 or 1');
    var restartType = options.restartType || 'open-play';
    var exempt = isOffsideExemptRestart(restartType);
    return {
      team: team,
      minute: Number.isFinite(options.minute) ? options.minute : 0,
      restartType: restartType,
      exempt: exempt,
      candidates: exempt ? [] : (Array.isArray(options.candidates) ? options.candidates.slice() : []),
      active: !exempt
    };
  }

  function evaluateOffsideInvolvement(phase, player, action) {
    if (!phase || !phase.active || !player || !Array.isArray(phase.candidates)) return { offence: false, reset: false, reason: 'no-active-offside-phase' };
    action = action || {};
    var kind = (action && action.kind) || 'plays-ball';
    if (kind === 'opponent-deliberate-play') return { offence: false, reset: true, reason: 'opponent-deliberately-played-ball' };
    if (kind === 'new-teammate-play') return { offence: false, reset: true, reason: 'new-teammate-play-created-new-phase' };
    if (kind === 'restart') return { offence: false, reset: true, reason: 'restart-resets-offside-phase' };
    if (kind === 'deflection' || kind === 'rebound') return { offence: false, reset: false, reason: 'deflection-does-not-reset-offside' };
    if (kind === 'deliberate-save') return { offence: false, reset: false, reason: 'save-does-not-reset-offside' };

    var playerId = typeof player === 'string' ? player : (player.entityId || player.id);
    var candidate = phase.candidates.find(function (entry) {
      return (typeof entry === 'string' ? entry : (entry.entityId || entry.id)) === playerId;
    });
    if (!candidate) return { offence: false, reset: false, reason: 'player-not-in-offside-position' };
    if (kind === 'plays-ball' || kind === 'interferes-with-opponent' || kind === 'gains-advantage-after-save') {
      return { offence: true, reset: true, reason: kind };
    }
    return { offence: false, reset: false, reason: 'no-active-play-involvement' };
  }

  function classifyHandball(options) {
    options = options || {};
    var team = options.team;
    if (team !== 0 && team !== 1) throw new TypeError('team must be 0 or 1');
    var ownGoalX = options.ownGoalX;
    if (!Number.isFinite(ownGoalX) || ownGoalX === 0) throw new TypeError("ownGoalX must identify the player's own goal");
    var inOwnPenaltyArea = isInPenaltyArea(options.x, options.z, ownGoalX);
    var goalkeeper = !!options.goalkeeper;
    var illegalKeeperHandling = goalkeeper && inOwnPenaltyArea && !!options.illegalKeeperHandling;
    var directGoal = !!options.directGoal;
    var immediateGoal = !!options.immediateGoal;
    var deliberate = !!options.deliberate;
    var unnatural = !!options.armUnnaturallyEnlargesBody;
    var offence = illegalKeeperHandling || directGoal || immediateGoal || deliberate || unnatural;
    if (goalkeeper && inOwnPenaltyArea && !illegalKeeperHandling && !directGoal && !immediateGoal) offence = false;
    var type = illegalKeeperHandling ? 'indirect-free-kick' : 'direct-free-kick';
    if (offence && !illegalKeeperHandling && inOwnPenaltyArea) type = 'penalty';
    var card = 'none';
    if (offence && (deliberate || unnatural)) {
      if (options.deniesObviousGoal && deliberate) card = 'red';
      else if (options.stopsPromisingAttack && deliberate) card = 'yellow';
    }
    return {
      offence: offence,
      type: offence ? type : null,
      awardedTeam: offence ? 1 - team : null,
      offenseTeam: team,
      inOwnPenaltyArea: inOwnPenaltyArea,
      deliberate: deliberate,
      card: card,
      reason: illegalKeeperHandling ? 'goalkeeper-handling-restriction' : directGoal || immediateGoal ? 'handball-immediately-before-goal' : deliberate ? 'deliberate-handball' : unnatural ? 'unnatural-body-enlargement' : 'no-handball-offence'
    };
  }

  function shouldPlayAdvantage(options) {
    options = options || {};
    var severity = options.severity || 'careless';
    if (severity === 'excessive-force' || severity === 'violent-conduct' || severity === 'second-caution' || severity === 'denial-of-obvious-goal' || options.disciplinaryCard === 'red-second-yellow') {
      return !!options.clearImmediateGoalChance;
    }
    if (!options.offendedTeamHasPossession && !options.clearAttackingOpportunity) return false;
    return !!(options.offendedTeamHasPossession || options.clearAttackingOpportunity);
  }


  function estimateAddedTime(stats) {
    stats = stats || {};
    var seconds = (stats.substitutions || 0) * 25 + (stats.injuries || 0) * 55 + (stats.cards || 0) * 18 + (stats.goals || 0) * 28 + (stats.otherStoppages || 0) * 12;
    return Math.max(1, Math.min(8, Math.ceil(seconds / 60)));
  }

  function classifyFoul(options) {
    options = options || {};
    var x = options.x, z = options.z, offenseTeam = options.offenseTeam;
    finite(x, 'x'); finite(z, 'z');
    if (offenseTeam !== 0 && offenseTeam !== 1) throw new TypeError('offenseTeam must be 0 or 1');
    var offenseAttackDir = attackDirection(offenseTeam, !!options.secondHalf);
    var ownGoalX = -offenseAttackDir * PITCH.halfLength;
    var inPenaltyArea = isInPenaltyArea(x, z, ownGoalX);
    var severity = options.severity || 'careless';
    var card = disciplinaryDecision(severity, options.previousYellows || 0);
    return {
      type: inPenaltyArea ? 'penalty' : 'direct-free-kick',
      awardedTeam: 1 - offenseTeam,
      offenseTeam: offenseTeam,
      inPenaltyArea: inPenaltyArea,
      card: card,
      position: { x: clamp(x, -PITCH.halfLength, PITCH.halfLength), z: clamp(z, -PITCH.halfWidth, PITCH.halfWidth) }
    };
  }

  function disciplinaryDecision(severity, previousYellows) {
    if (!Number.isInteger(previousYellows) || previousYellows < 0) throw new TypeError('previousYellows must be a non-negative integer');
    if (severity === 'reckless') return previousYellows >= 1 ? 'red-second-yellow' : 'yellow';
    if (severity === 'excessive-force' || severity === 'denial-of-obvious-goal') return 'red';
    if (severity !== 'careless') throw new TypeError('unsupported foul severity');
    return 'none';
  }

  function validateSubstitution(state, outgoingId, incomingId, rules) {
    state = state || {}; rules = rules || {};
    var maxSubs = Number.isInteger(rules.maxSubstitutions) ? rules.maxSubstitutions : 5;
    var maxWindows = Number.isInteger(rules.maxWindows) ? rules.maxWindows : 3;
    var extraTime = !!rules.extraTime;
    if (extraTime && rules.extraTimeAdditionalSubs) maxSubs += Number.isInteger(rules.extraTimeAdditionalSubs) ? rules.extraTimeAdditionalSubs : 1;
    var windowLimit = maxWindows + (extraTime && rules.extraTimeAdditionalWindow ? 1 : 0);
    if (!Array.isArray(state.substitutions) || !Array.isArray(state.windowsUsed)) throw new TypeError('substitution state must include substitutions and windowsUsed arrays');
    if (!outgoingId || !incomingId || outgoingId === incomingId) return { ok: false, reason: 'Choose different outgoing and incoming players.' };
    if (Array.isArray(state.onPitchIds) && state.onPitchIds.indexOf(outgoingId) < 0) return { ok: false, reason: 'The outgoing player is not on the pitch.' };
    if (Array.isArray(state.benchIds) && state.benchIds.indexOf(incomingId) < 0) return { ok: false, reason: 'The incoming player is not an available substitute.' };
    if (state.substitutions.some(function (entry) { return entry.outgoingId === outgoingId || entry.incomingId === incomingId; })) return { ok: false, reason: 'A player can only participate in one substitution in this match.' };
    if (state.substitutions.length >= maxSubs) return { ok: false, reason: 'The substitution limit has been reached.' };
    var halfTime = !!state.halfTime;
    var usesWindow = !halfTime && !state.windowsUsed.some(function (windowId) { return windowId === state.currentWindow; });
    if (usesWindow && state.windowsUsed.length >= windowLimit) return { ok: false, reason: 'The substitution opportunity limit has been reached.' };
    return { ok: true, reason: null, usesWindow: usesWindow, maxSubs: maxSubs, windowsRemaining: Math.max(0, windowLimit - state.windowsUsed.length - (usesWindow ? 1 : 0)) };
  }

  return Object.freeze({
    PITCH: PITCH, traceFlight: traceFlight, rebound: rebound,
    attackDirection: attackDirection,
    defendingTeamAtGoal: defendingTeamAtGoal,
    classifyOutOfPlay: classifyOutOfPlay,
    isInPenaltyArea: isInPenaltyArea,
    isOffsideExemptRestart: isOffsideExemptRestart,
    evaluateOffsidePass: evaluateOffsidePass,
    createOffsidePhase: createOffsidePhase,
    evaluateOffsideInvolvement: evaluateOffsideInvolvement,
    classifyHandball: classifyHandball,
    shouldPlayAdvantage: shouldPlayAdvantage,
    classifyFoul: classifyFoul,
    disciplinaryDecision: disciplinaryDecision,
    validateSubstitution: validateSubstitution,
    estimateAddedTime: estimateAddedTime
  });
})();
