import { FootballRules } from './football-rules.js';

/* Small deterministic match-timeline helpers shared by the 3D match engine and tests. */
export const MatchRules = (function () {
  'use strict';

  function getAttackDirection(team, secondHalf) {
    var homeDirection = secondHalf ? -1 : 1;
    return team === 0 ? homeDirection : -homeDirection;
  }

  function scoringTeamAtGoalX(goalX, secondHalf) {
    var rightGoalScoringTeam = secondHalf ? 1 : 0;
    return goalX > 0 ? rightGoalScoringTeam : 1 - rightGoalScoringTeam;
  }

  // Keep ownership, final-touch attribution and assist context in sync.
  // A teammate reception retains the original passer; a change of possession
  // can explicitly clear that context.
  function recordTouch(ball, player, clearPasser) {
    if (!ball || !player || (player.team !== 0 && player.team !== 1)) {
      throw new TypeError('recordTouch requires a ball and a player on team 0 or 1');
    }
    ball.lastTouchTeam = player.team;
    ball.lastTouchPlayer = player;
    if (clearPasser) ball.lastPasser = null;
    return ball;
  }

  // FNV-1a-style string seeding and Mulberry32 mixing. Credits and references
  // are in THIRD_PARTY_NOTICES.md; for simulation only, not cryptography.
  function seededRandom(seed) {
    var text = String(seed == null ? 'road-to-legend-match' : seed);
    var state = 2166136261;
    for (var i = 0; i < text.length; i++) state = Math.imul(state ^ text.charCodeAt(i), 16777619);
    state >>>= 0;
    if (state === 0) state = 0x9e3779b9;
    return function () {
      state = (state + 0x6d2b79f5) >>> 0;
      var t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function poisson(random, lambda) {
    var threshold = Math.exp(-lambda);
    var product = 1;
    var count = 0;
    do {
      count++;
      product *= random();
    } while (product > threshold && count < 12);
    return count - 1;
  }

  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }

  /* Deterministic second-half/remaining-time simulation. It returns explicit
     goal events so the scoreboard and player record are derived from one result. */
  function simulateRemainder(options) {
    options = options || {};
    var minute = options.currentMinute;
    var targetMinute = options.targetMinute == null ? 90 : options.targetMinute;
    var score = options.score;
    var homeRating = options.homeRating;
    var awayRating = options.awayRating;
    if (!Number.isFinite(targetMinute) || targetMinute < 1 || targetMinute > 130) throw new TypeError('targetMinute must be between 1 and 130');
    if (!Number.isFinite(minute) || minute < 0 || minute > targetMinute) throw new TypeError('currentMinute must be between 0 and targetMinute');
    if (!Array.isArray(score) || score.length !== 2 || !score.every(function (n) { return Number.isInteger(n) && n >= 0 && n <= 100; })) throw new TypeError('score must contain two non-negative integer values');
    if (!Number.isFinite(homeRating) || homeRating < 1 || homeRating > 100 || !Number.isFinite(awayRating) || awayRating < 1 || awayRating > 100) throw new TypeError('team ratings must be between 1 and 100');

    var resultScore = [score[0], score[1]];
    var remaining = targetMinute - minute;
    if (remaining <= 0) return { score: resultScore, userGoals: 0, events: [] };

    var random = seededRandom(options.seed);
    var homeLambda = clamp((remaining / 90) * 1.28 * Math.exp((homeRating - awayRating + 3) / 28), 0.02, 3.2);
    var awayLambda = clamp((remaining / 90) * 1.22 * Math.exp((awayRating - homeRating) / 28), 0.02, 3.2);
    var homeGoals = poisson(random, homeLambda);
    var awayGoals = poisson(random, awayLambda);
    var userPosition = String(options.userPosition || 'ST').toUpperCase();
    var scorerShare = {
      GK: 0.005, CB: 0.025, LB: 0.03, RB: 0.03, LWB: 0.04, RWB: 0.04,
      CDM: 0.06, CM: 0.10, CAM: 0.15, LM: 0.14, RM: 0.14,
      LW: 0.19, RW: 0.19, CF: 0.23, ST: 0.27
    }[userPosition] || 0.08;
    var finishing = Number.isFinite(options.userFinishing) ? clamp(options.userFinishing, 1, 99) : 60;
    var userGoalChance = options.userOnHomeTeam ? clamp(scorerShare * (0.7 + finishing / 180), 0.003, 0.32) : 0;
    var events = [];
    var userGoals = 0;

    for (var h = 0; h < homeGoals; h++) {
      var homeUserScores = random() < userGoalChance;
      if (homeUserScores) userGoals++;
      events.push({
        minute: Math.min(targetMinute, Math.floor(minute + random() * remaining) + 1),
        team: 0,
        scorer: homeUserScores ? 'user' : 'teammate'
      });
    }
    for (var a = 0; a < awayGoals; a++) {
      events.push({
        minute: Math.min(targetMinute, Math.floor(minute + random() * remaining) + 1),
        team: 1,
        scorer: 'opponent'
      });
    }
    events.sort(function (a, b) { return a.minute - b.minute || a.team - b.team; });
    resultScore[0] += homeGoals;
    resultScore[1] += awayGoals;
    return { score: resultScore, userGoals: userGoals, events: events };
  }

  function advanceClock(currentMinute, deltaSeconds, totalDurationSeconds, halfTimeShown) {
    if (!Number.isFinite(currentMinute) || currentMinute < 0 || currentMinute > 90) {
      throw new TypeError('currentMinute must be between 0 and 90');
    }
    if (!Number.isFinite(deltaSeconds) || deltaSeconds < 0) {
      throw new TypeError('deltaSeconds must be a non-negative number');
    }
    if (!Number.isFinite(totalDurationSeconds) || totalDurationSeconds <= 0) {
      throw new TypeError('totalDurationSeconds must be greater than zero');
    }

    var nextMinute = Math.min(90, currentMinute + deltaSeconds * (90 / totalDurationSeconds));
    if (nextMinute >= 90) return { minute: 90, event: 'fulltime', halfTimeShown: true };
    if (!halfTimeShown && currentMinute < 45 && nextMinute >= 45) {
      return { minute: 45, event: 'halftime', halfTimeShown: true };
    }
    return { minute: nextMinute, event: null, halfTimeShown: !!halfTimeShown };
  }


  function advancePeriodClock(state, deltaSeconds, addedMinutes) {
    state = state || {};
    var startMinute = state.startMinute;
    var baseMinutes = state.baseMinutes;
    var elapsedSeconds = state.elapsedSeconds;
    var baseDurationSeconds = state.durationSeconds;
    var added = Number.isFinite(addedMinutes) ? Math.max(0, addedMinutes) : 0;
    if (!Number.isFinite(startMinute) || startMinute < 0 || startMinute > 120) throw new TypeError('startMinute must be between 0 and 120');
    if (!Number.isFinite(baseMinutes) || baseMinutes <= 0 || baseMinutes > 45) throw new TypeError('baseMinutes must be between 0 and 45');
    if (!Number.isFinite(elapsedSeconds) || elapsedSeconds < 0) throw new TypeError('elapsedSeconds must be non-negative');
    if (!Number.isFinite(deltaSeconds) || deltaSeconds < 0) throw new TypeError('deltaSeconds must be non-negative');
    if (!Number.isFinite(baseDurationSeconds) || baseDurationSeconds <= 0) throw new TypeError('durationSeconds must be positive');

    // `durationSeconds` is the normal period duration. Added time extends the
    // playable duration at the same simulated-minutes-per-second rate. If a new
    // stoppage increases the allowance, the end is extended without moving the
    // already elapsed match clock backwards.
    var secondsPerMinute = baseDurationSeconds / baseMinutes;
    var totalDurationSeconds = baseDurationSeconds + added * secondsPerMinute;
    var nextElapsed = Math.min(totalDurationSeconds, elapsedSeconds + deltaSeconds);
    var nextMinute = nextElapsed <= baseDurationSeconds
      ? startMinute + baseMinutes * (nextElapsed / baseDurationSeconds)
      : startMinute + baseMinutes + ((nextElapsed - baseDurationSeconds) / secondsPerMinute);
    return {
      minute: nextElapsed >= totalDurationSeconds - 1e-9 ? startMinute + baseMinutes + added : nextMinute,
      elapsedSeconds: nextElapsed,
      event: nextElapsed >= totalDurationSeconds - 1e-9 ? 'period-end' : null,
      periodEndMinute: startMinute + baseMinutes + added,
      addedMinutes: added,
      totalDurationSeconds: totalDurationSeconds
    };
  }

  function seededShootout(options) {
    options = options || {};
    var homeRating = options.homeRating, awayRating = options.awayRating;
    var homeKeeper = options.homeKeeperRating == null ? homeRating : options.homeKeeperRating;
    var awayKeeper = options.awayKeeperRating == null ? awayRating : options.awayKeeperRating;
    [homeRating, awayRating, homeKeeper, awayKeeper].forEach(function (value) {
      if (!Number.isFinite(value) || value < 1 || value > 100) throw new TypeError('shootout ratings must be between 1 and 100');
    });
    var random = seededRandom(options.seed || 'road-to-legend-shootout');
    var kicks = [];
    var score = [0, 0];
    var taken = [0, 0];
    function take(team) {
      var attack = team === 0 ? homeRating : awayRating;
      var keeper = team === 0 ? awayKeeper : homeKeeper;
      var probability = clamp(0.74 + (attack - keeper) * 0.0032, 0.58, 0.9);
      var scored = random() < probability;
      taken[team]++;
      if (scored) score[team]++;
      kicks.push({ team: team, kick: taken[team], scored: scored, score: score.slice() });
    }
    function decided() {
      return score[0] > score[1] + 5 - taken[1] || score[1] > score[0] + 5 - taken[0];
    }
    for (var round = 0; round < 5; round++) {
      take(0);
      if (decided()) break;
      take(1);
      if (decided()) break;
    }
    var suddenDeathRounds = 0;
    while (score[0] === score[1] && suddenDeathRounds < 1000) {
      take(0); take(1);
      suddenDeathRounds++;
      if (score[0] !== score[1]) break;
    }
    if (score[0] === score[1]) throw new Error('Penalty shootout did not resolve after 1,000 sudden-death rounds.');
    if (suddenDeathRounds) kicks[kicks.length - 1].suddenDeathDecider = true;
    return { score: score, winner: score[0] > score[1] ? 0 : 1, kicks: kicks, suddenDeathRounds: suddenDeathRounds };
  }

  function hasWinnerRequired(options) {
    options = options || {};
    return !!(options.requiresWinner && options.homeGoals === options.awayGoals);
  }

  // Integrate free flight to the instant of ground contact, then use the
  // remaining time for the rebound or roll. Coordinates are in pitch units.
  function advanceLooseBall(ball, dt) {
    const p = ball.pos, v = ball.vel, radius = FootballRules.PITCH.ballRadius, gravity = 18;
    const height = Math.max(0, p.y - radius);
    const impactSpeed = Math.sqrt(v.y*v.y + 2*gravity*height);
    const contactTime = (v.y + impactSpeed) / gravity;
    const flight = Math.min(dt, Math.max(0, contactTime));
    const speed = Math.hypot(v.x, v.z);
    const drag = .0025 * speed;
    const travel = drag ? Math.log1p(drag * flight) / drag : flight;
    p.x += v.x * travel;
    p.z += v.z * travel;
    v.x /= 1 + drag * flight;
    v.z /= 1 + drag * flight;
    p.y = radius + height + v.y * flight - .5 * gravity * flight * flight;
    v.y -= gravity * flight;
    if (contactTime > dt) return;
    p.y = radius;
    v.y = impactSpeed > 1.5 ? impactSpeed * .48 : 0;
    const remaining = dt - flight;
    if (v.y && remaining > 0) {
      advanceLooseBall(ball, remaining);
      return;
    }
    const rolling = Math.hypot(v.x,v.z);
    if (!rolling) return;
    const deceleration = .85 + .57 * rolling;
    const rollTime = Math.min(remaining, rolling / deceleration);
    const distanceFactor = rollTime * (1 - .5 * deceleration * rollTime / rolling);
    p.x += v.x * distanceFactor;
    p.z += v.z * distanceFactor;
    const retention = Math.max(0, 1 - deceleration * remaining / rolling);
    v.x *= retention;
    v.z *= retention;
  }

  return Object.freeze({ advanceLooseBall, getAttackDirection: getAttackDirection, scoringTeamAtGoalX: scoringTeamAtGoalX, advanceClock: advanceClock, advancePeriodClock: advancePeriodClock, simulateRemainder: simulateRemainder, simulateShootout: seededShootout, requiresWinner: hasWinnerRequired, recordTouch: recordTouch });
})();
