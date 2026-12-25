import { FootballRules } from './football-rules.js';

/* Deterministic, testable tactical decisions for Road to Legend. */
export const TacticalAI = (function () {
  'use strict';
  const field=FootballRules.PITCH;

  var clamp = function (value, min, max) { return Math.max(min, Math.min(max, value)); };
  var FORMATIONS = {
    'possession': [
      ['GK', -0.94, 0], ['LB', -0.68, -0.65], ['CB', -0.72, -0.22], ['CB', -0.72, 0.22], ['RB', -0.68, 0.65],
      ['CDM', -0.42, 0], ['CM', -0.28, -0.38], ['CM', -0.28, 0.38], ['LW', -0.08, -0.68], ['ST', -0.04, 0], ['RW', -0.08, 0.68]
    ],
    'high-press': [
      ['GK', -0.94, 0], ['LB', -0.68, -0.65], ['CB', -0.72, -0.22], ['CB', -0.72, 0.22], ['RB', -0.68, 0.65],
      ['CDM', -0.45, -0.18], ['CM', -0.43, 0.18], ['LW', -0.16, -0.68], ['CAM', -0.18, 0], ['RW', -0.16, 0.68], ['ST', 0.02, 0]
    ],
    'counterattack': [
      ['GK', -0.94, 0], ['LB', -0.68, -0.65], ['CB', -0.72, -0.22], ['CB', -0.72, 0.22], ['RB', -0.68, 0.65],
      ['LM', -0.38, -0.72], ['CM', -0.42, -0.22], ['CM', -0.42, 0.22], ['RM', -0.38, 0.72], ['ST', -0.02, -0.24], ['ST', -0.02, 0.24]
    ],
    'defensive-block': [
      ['GK', -0.94, 0], ['LB', -0.72, -0.62], ['CB', -0.76, -0.22], ['CB', -0.76, 0.22], ['RB', -0.72, 0.62],
      ['LM', -0.52, -0.72], ['CM', -0.54, -0.34], ['CDM', -0.58, 0], ['CM', -0.54, 0.34], ['RM', -0.52, 0.72], ['ST', -0.16, 0]
    ],
    'wing-focused': [
      ['GK', -0.94, 0], ['CB', -0.73, -0.38], ['CB', -0.76, 0], ['CB', -0.73, 0.38], ['LWB', -0.40, -0.82],
      ['CM', -0.43, -0.22], ['CM', -0.43, 0.22], ['RWB', -0.40, 0.82], ['LW', -0.08, -0.72], ['ST', 0.01, 0], ['RW', -0.08, 0.72]
    ],
    'direct-play': [
      ['GK', -0.94, 0], ['LB', -0.68, -0.65], ['CB', -0.72, -0.22], ['CB', -0.72, 0.22], ['RB', -0.68, 0.65],
      ['LM', -0.38, -0.70], ['CM', -0.44, -0.18], ['CM', -0.44, 0.18], ['RM', -0.38, 0.70], ['ST', 0.02, -0.24], ['ST', 0.02, 0.24]
    ]
  };

  var PROFILES = {
    'possession': Object.freeze({ name: 'Possession', formation: '4-3-3', width: 1.05, lineHeight: 0.58, compactness: 0.78, pressIntensity: 0.48, pressCount: 1, directness: 0.18, passRate: 0.76, shotRate: 0.18, dribbleRate: 0.06, supportRun: 1.2, forwardRun: 2.2, passDistance: 0.34, laneSafety: 1.3, keeperDepth: 0.10 }),
    'high-press': Object.freeze({ name: 'High Press', formation: '4-2-3-1', width: 1.08, lineHeight: 0.86, compactness: 0.69, pressIntensity: 0.98, pressCount: 3, directness: 0.42, passRate: 0.59, shotRate: 0.24, dribbleRate: 0.17, supportRun: 1.8, forwardRun: 3.0, passDistance: 0.27, laneSafety: 0.8, keeperDepth: 0.16 }),
    'counterattack': Object.freeze({ name: 'Counterattack', formation: '4-4-2', width: 0.96, lineHeight: 0.34, compactness: 0.88, pressIntensity: 0.36, pressCount: 1, directness: 0.84, passRate: 0.48, shotRate: 0.27, dribbleRate: 0.25, supportRun: 0.8, forwardRun: 5.0, passDistance: 0.20, laneSafety: 0.55, keeperDepth: 0.06 }),
    'defensive-block': Object.freeze({ name: 'Defensive Block', formation: '4-5-1', width: 0.82, lineHeight: 0.22, compactness: 0.98, pressIntensity: 0.22, pressCount: 1, directness: 0.60, passRate: 0.43, shotRate: 0.20, dribbleRate: 0.37, supportRun: 0.45, forwardRun: 1.4, passDistance: 0.24, laneSafety: 1.5, keeperDepth: 0.02 }),
    'wing-focused': Object.freeze({ name: 'Wing Focus', formation: '3-4-3', width: 1.36, lineHeight: 0.62, compactness: 0.70, pressIntensity: 0.52, pressCount: 2, directness: 0.48, passRate: 0.58, shotRate: 0.23, dribbleRate: 0.19, supportRun: 1.45, forwardRun: 3.8, passDistance: 0.29, laneSafety: 0.9, keeperDepth: 0.12 }),
    'direct-play': Object.freeze({ name: 'Direct Play', formation: '4-4-2', width: 1.02, lineHeight: 0.40, compactness: 0.83, pressIntensity: 0.40, pressCount: 1, directness: 0.98, passRate: 0.42, shotRate: 0.29, dribbleRate: 0.29, supportRun: 0.55, forwardRun: 5.5, passDistance: 0.14, laneSafety: 0.45, keeperDepth: 0.05 })
  };

  function resolveTactic(value) {
    var key = String(value || '').toLowerCase().trim().replace(/[_\s]+/g, '-');
    if (key === 'wing-play' || key === 'wide' || key === 'wing') key = 'wing-focused';
    if (key === 'counter' || key === 'counter-attacking') key = 'counterattack';
    if (key === 'defensive' || key === 'low-block' || key === 'low-defensive-block') key = 'defensive-block';
    if (key === 'direct' || key === 'long-ball') key = 'direct-play';
    return Object.prototype.hasOwnProperty.call(PROFILES, key) ? key : 'possession';
  }

  function inferTactic(club) {
    club = club || {};
    if (club.tactic || club.tacticalIdentity) return resolveTactic(club.tactic || club.tacticalIdentity);
    var style = String(club.style || club.philosophy || club.name || '').toLowerCase();
    if (/wing|wide|flank/.test(style)) return 'wing-focused';
    if (/counter|transition/.test(style)) return 'counterattack';
    if (/defen|low block|park the bus|compact/.test(style)) return 'defensive-block';
    if (/direct|long ball|route one|target man/.test(style)) return 'direct-play';
    if (/press|gegen|intense|high tempo|high-tempo/.test(style)) return 'high-press';
    if (/tiki|possession|total football|technical|control/.test(style)) return 'possession';
    return 'possession';
  }

  function getProfile(tactic) { return PROFILES[resolveTactic(tactic)]; }

  function roleFamily(role) {
    role = String(role || '').toUpperCase();
    if (role === 'GK') return 'GK';
    if (['CB', 'LB', 'RB'].includes(role)) return 'DEF';
    if (['LWB', 'RWB', 'LM', 'RM', 'LW', 'RW'].includes(role)) return 'WIDE';
    if (['CDM', 'CM', 'CAM'].includes(role)) return 'MID';
    if (['ST', 'CF'].includes(role)) return 'FWD';
    return 'MID';
  }

  function getRoleCompatibility(playerRole, slotRole) {
    var a = String(playerRole || '').toUpperCase();
    var b = String(slotRole || '').toUpperCase();
    if (!a || !b) return 0;
    if (a === b) return 100;
    var familyA = roleFamily(a), familyB = roleFamily(b);
    if (familyA === familyB) return 65;
    if ((familyA === 'DEF' && familyB === 'WIDE') || (familyA === 'WIDE' && familyB === 'DEF')) return 45;
    if ((familyA === 'MID' && familyB === 'WIDE') || (familyA === 'WIDE' && familyB === 'MID')) return 28;
    if ((familyA === 'MID' && familyB === 'FWD') || (familyA === 'FWD' && familyB === 'MID')) return 18;
    return 0;
  }

  function deriveSkillProfile(role, overall, seed) {
    var family = roleFamily(role);
    var base = clamp(Number.isFinite(overall) ? overall : 60, 35, 95);
    var offsets = {
      GK: { finishing: -35, passing: -1, dribbling: -20, composure: 5, pace: -6, reflexes: 13 },
      DEF: { finishing: -14, passing: 2, dribbling: -5, composure: 3, pace: -1, reflexes: -3 },
      MID: { finishing: -2, passing: 8, dribbling: 3, composure: 5, pace: 0, reflexes: -2 },
      WIDE: { finishing: 4, passing: 2, dribbling: 9, composure: 1, pace: 7, reflexes: -2 },
      FWD: { finishing: 12, passing: -2, dribbling: 4, composure: 5, pace: 5, reflexes: -3 }
    }[family];
    var variation = ((Math.abs(Math.floor(Number.isFinite(seed) ? seed : 0) * 17 + 11) % 7) - 3);
    var skills = {};
    Object.keys(offsets).forEach(function (key) { skills[key] = Math.round(clamp(base + offsets[key] + variation, 1, 99)); });
    return Object.freeze(skills);
  }

  function getFormation(tactic) {
    var source = FORMATIONS[resolveTactic(tactic)];
    return source.map(function (slot) { return { role: slot[0], x: slot[1], z: slot[2] }; });
  }

  function selectManagerPlan(options) {
    options = options || {};
    var base = resolveTactic(options.baseTactic || inferTactic(options.club));
    var tactic = base;
    var minute = clamp(Number.isFinite(options.minute) ? options.minute : 0, 0, 130);
    var scoreDiff = Number.isFinite(options.scoreDiff) ? options.scoreDiff : 0;
    var stamina = clamp(Number.isFinite(options.stamina) ? options.stamina : 100, 0, 100);
    var teamRating = clamp(Number.isFinite(options.teamRating) ? options.teamRating : 60, 1, 100);
    var opponentRating = clamp(Number.isFinite(options.opponentRating) ? options.opponentRating : 60, 1, 100);
    var availableCount = clamp(Number.isFinite(options.availableCount) ? Math.floor(options.availableCount) : 11, 0, 11);
    var sentOff = Math.max(0, Math.floor(options.sentOff || 0));
    var opponent = options.opponentTactic ? resolveTactic(options.opponentTactic) : null;
    var reason = 'Club playing philosophy';

    if (sentOff > 0 || availableCount < 10) {
      tactic = scoreDiff > 0 && minute >= 55 ? 'defensive-block' : 'counterattack';
      reason = 'Rebalance for reduced player availability';
    } else if (minute >= 72 && scoreDiff < 0) {
      tactic = stamina >= 42 ? 'high-press' : 'direct-play';
      reason = stamina >= 42 ? 'Chase the match with pressure' : 'Chase the match with direct attacks';
    } else if (minute >= 76 && scoreDiff > 0) {
      tactic = 'defensive-block';
      reason = 'Protect the lead late in the match';
    } else if (opponentRating >= teamRating + 14) {
      tactic = 'counterattack';
      reason = 'Counter the stronger opponent';
    } else if (opponent === 'high-press' && base === 'possession') {
      tactic = 'wing-focused';
      reason = 'Use width to play around the opponent press';
    } else if (opponent === 'defensive-block' && (base === 'counterattack' || base === 'direct-play')) {
      tactic = 'wing-focused';
      reason = 'Stretch the compact defensive block';
    }

    return Object.freeze({ baseTactic: base, activeTactic: tactic, formation: getProfile(tactic).formation, reason: reason, adapted: tactic !== base });
  }

  function pressAssignment(rank, tactic, distance, hasOpponentPossession) {
    var profile = getProfile(tactic);
    if (!hasOpponentPossession || !Number.isInteger(rank) || rank < 0 || !Number.isFinite(distance)) return 'hold';
    var radius = 11 + profile.pressIntensity * 23;
    if (distance > radius) return 'hold';
    if (rank < profile.pressCount) return rank === 0 ? 'press' : 'cover';
    return 'hold';
  }

  function buildDefensiveAssignments(options) {
    options = options || {};
    var attackDirection = options.attackDirection;
    if (attackDirection !== 1 && attackDirection !== -1) throw new TypeError('buildDefensiveAssignments requires attackDirection 1 or -1');
    var players = Array.isArray(options.players) ? options.players.filter(function (player) {
      return player && Number.isFinite(player.x) && Number.isFinite(player.z)
        && Number.isFinite(player.homeX) && Number.isFinite(player.homeZ);
    }) : [];
    if (!Array.isArray(options.players)) throw new TypeError('buildDefensiveAssignments requires a players array');
    var tactic = resolveTactic(options.tactic);
    var profile = getProfile(tactic);
    var ball = options.ball || {};
    var ballX = Number.isFinite(ball.x) ? ball.x : options.carrier && options.carrier.x;
    var ballZ = Number.isFinite(ball.z) ? ball.z : options.carrier && options.carrier.z;
    if (!Number.isFinite(ballX) || !Number.isFinite(ballZ)) throw new TypeError('buildDefensiveAssignments requires finite ball coordinates');
    var carrier = options.carrier && Number.isFinite(options.carrier.x) && Number.isFinite(options.carrier.z) ? options.carrier : null;
    var support = (Array.isArray(options.support) ? options.support : []).filter(function (player) {
      return player && Number.isFinite(player.x) && Number.isFinite(player.z)
        && (!carrier || player.id !== carrier.id);
    });
    var assignments = new Map();
    var available = players.slice();
    var triggerRadius = 11 + profile.pressIntensity * 23;

    function assign(player, assignment, target, markerId) {
      if (!player) return;
      var id = player.id == null ? players.indexOf(player) : player.id;
      assignments.set(id, {
        id: id,
        assignment: assignment,
        targetX: clamp(target.x, 2.5-field.halfLength, field.halfLength-2.5),
        targetZ: clamp(target.z, 3-field.halfWidth, field.halfWidth-3),
        markerId: markerId == null ? null : markerId
      });
      available = available.filter(function (candidate) { return candidate !== player; });
    }

    if (carrier) {
      var touchline = Math.abs(carrier.z) > 15;
      var pressingCandidates = available.map(function (player) {
        var distance = Math.hypot(player.x - carrier.x, player.z - carrier.z);
        var role = String(player.role || '').toUpperCase();
        var wideRole = ['LB', 'RB', 'LWB', 'RWB', 'LM', 'RM'].includes(role);
        var centralRole = ['CB', 'CDM', 'CM'].includes(role);
        var roleBonus = touchline && wideRole ? 2.1 : (!touchline && centralRole ? 1.2 : 0);
        var stamina = Number.isFinite(player.stamina) ? clamp(player.stamina, 0, 100) : 100;
        var pace = Number.isFinite(player.pace) ? clamp(player.pace, 1, 99) : 60;
        return { player: player, distance: distance, score: distance + (100 - stamina) * 0.035 - roleBonus - (pace - 60) * 0.012 };
      }).filter(function (candidate) { return candidate.distance <= triggerRadius; })
        .sort(function (a, b) { return a.score - b.score || String(a.player.id).localeCompare(String(b.player.id)); });

      if (pressingCandidates.length) {
        var presser = pressingCandidates[0].player;
        var pressTarget = { x: carrier.x - attackDirection * 1.35, z: carrier.z * 0.92 };
        assign(presser, 'press', pressTarget, carrier.id);
      }

      var coverCount = Math.min(Math.max(0, profile.pressCount - 1), support.length, available.length);
      var threats = support.map(function (target) {
        var distance = Math.hypot(target.x - carrier.x, target.z - carrier.z);
        var forwardProgress = target.x * -attackDirection;
        var carrierProgress = carrier.x * -attackDirection;
        return { target: target, distance: distance, threat: (forwardProgress - carrierProgress) * 0.075 - distance * 0.23 };
      }).filter(function (entry) { return entry.distance <= 34; })
        .sort(function (a, b) { return b.threat - a.threat || String(a.target.id).localeCompare(String(b.target.id)); });

      for (var index = 0; index < coverCount && index < threats.length; index++) {
        var threat = threats[index].target;
        var ratio = 0.38;
        var laneTarget = {
          x: carrier.x + (threat.x - carrier.x) * ratio,
          z: carrier.z + (threat.z - carrier.z) * ratio
        };
        // Nudge the shadow into the central passing lane rather than chasing
        // the receiver and opening the direct route behind the defender.
        laneTarget.z *= 0.88;
        var coverer = available.map(function (player) {
          var distance = Math.hypot(player.x - laneTarget.x, player.z - laneTarget.z);
          var stamina = Number.isFinite(player.stamina) ? clamp(player.stamina, 0, 100) : 100;
          var role = String(player.role || '').toUpperCase();
          var roleBonus = ['CDM', 'CM', 'CB'].includes(role) ? 1.0 : 0;
          return { player: player, score: distance + (100 - stamina) * 0.025 - roleBonus };
        }).sort(function (a, b) { return a.score - b.score || String(a.player.id).localeCompare(String(b.player.id)); })[0];
        if (coverer) assign(coverer.player, 'cover-shadow', laneTarget, threat.id);
      }
    } else if (options.looseBall) {
      var interceptor = available.map(function (player) {
        var distance = Math.hypot(player.x - ballX, player.z - ballZ);
        return { player: player, distance: distance };
      }).filter(function (entry) { return entry.distance <= triggerRadius; })
        .sort(function (a, b) { return a.distance - b.distance || String(a.player.id).localeCompare(String(b.player.id)); })[0];
      if (interceptor) assign(interceptor.player, 'intercept', { x: ballX, z: ballZ }, null);
    }

    available.forEach(function (player) {
      var recovery = shapeTarget({
        tactic: tactic,
        role: player.role,
        homeX: player.homeX,
        homeZ: player.homeZ,
        attackDirection: attackDirection,
        ballX: ballX,
        ballZ: ballZ,
        inPossession: false
      });
      assign(player, 'recover', recovery, null);
    });

    return players.map(function (player, index) {
      var id = player.id == null ? index : player.id;
      return assignments.get(id);
    });
  }

  function getOffsideLineProgress(opponents, attackDirection) {
    if (attackDirection !== 1 && attackDirection !== -1) throw new TypeError('attackDirection must be 1 or -1');
    var progress = (Array.isArray(opponents) ? opponents : [])
      .filter(function (player) { return player && Number.isFinite(player.x); })
      .map(function (player) { return player.x * attackDirection; })
      .sort(function (a, b) { return b - a; });
    // With fewer than two defenders, the goal line is the relevant offside line.
    return progress.length >= 2 ? progress[1] : field.halfLength;
  }

  function isOnsideAtPass(options) {
    options = options || {};
    var receiver = options.receiver, passer = options.passer;
    var attackDirection = options.attackDirection;
    if (!receiver || !passer || (attackDirection !== 1 && attackDirection !== -1) || !Number.isFinite(receiver.x) || !Number.isFinite(passer.x)) {
      throw new TypeError('isOnsideAtPass requires valid passer, receiver and attack direction');
    }
    var receiverProgress = receiver.x * attackDirection;
    if (receiverProgress <= 0) return true;
    var ballProgress = passer.x * attackDirection;
    var defenderLine = getOffsideLineProgress(options.opponents, attackDirection);
    return receiverProgress <= Math.max(ballProgress, defenderLine) + 0.05;
  }

  function shapeTarget(options) {
    options = options || {};
    var attackDirection = options.attackDirection;
    var homeX = options.homeX, homeZ = options.homeZ;
    var ballX = options.ballX, ballZ = options.ballZ;
    if (attackDirection !== 1 && attackDirection !== -1) throw new TypeError('attackDirection must be 1 or -1');
    [homeX, homeZ, ballX, ballZ].forEach(function (value) { if (!Number.isFinite(value)) throw new TypeError('shape coordinates must be finite'); });
    if (options.offsideLineProgress != null && !Number.isFinite(options.offsideLineProgress)) throw new TypeError('offsideLineProgress must be finite');
    var tactic = resolveTactic(options.tactic);
    var profile = getProfile(tactic);
    var inPossession = !!options.inPossession;
    var role = String(options.role || '').toUpperCase();
    var homeProgress = homeX * attackDirection;
    var ballProgress = ballX * attackDirection;
    var shift = clamp(ballProgress * (inPossession ? profile.lineHeight : profile.lineHeight * 0.68) * 0.18, -8, 8);
    var run = 0;
    if (inPossession) {
      if (role === 'ST' || role === 'CF') run = profile.forwardRun;
      else if (role === 'LW' || role === 'RW' || role === 'LM' || role === 'RM' || role === 'LWB' || role === 'RWB') run = profile.supportRun + profile.directness * 1.4;
      else if (role === 'CAM' || role === 'CM') run = profile.supportRun * 0.7;
    }
    var xProgress = homeProgress + shift + run;
    // Attacking support runs should not leave a teammate stranded beyond the
    // active offside line before the ball is played. Keep a small safety margin.
    if (inPossession && Number.isFinite(options.offsideLineProgress) && xProgress > 0) {
      xProgress = Math.min(xProgress, options.offsideLineProgress - 1.1);
    }
    var x = xProgress * attackDirection;
    var width = profile.width;
    var z = homeZ * width + ballZ * (inPossession ? 0.09 : (1 - profile.compactness) * 0.13);
    var laneSign = homeZ < 0 ? -1 : 1;
    if (role === 'LW' || role === 'LM' || role === 'LWB') z = laneSign * Math.max(Math.abs(z), 13 * width);
    if (role === 'RW' || role === 'RM' || role === 'RWB') z = laneSign * Math.max(Math.abs(z), 13 * width);
    return { x: clamp(x, 3-field.halfLength, field.halfLength-3), z: clamp(z, 4-field.halfWidth, field.halfWidth-4) };
  }

  function distancePointToSegment(point, start, end) {
    var dx = end.x - start.x, dz = end.z - start.z;
    var lengthSq = dx * dx + dz * dz;
    if (lengthSq <= 1e-9) return Math.hypot(point.x - start.x, point.z - start.z);
    var t = clamp(((point.x - start.x) * dx + (point.z - start.z) * dz) / lengthSq, 0, 1);
    return Math.hypot(point.x - (start.x + t * dx), point.z - (start.z + t * dz));
  }

  function scorePass(options) {
    options = options || {};
    var passer = options.passer, receiver = options.receiver;
    var opponents = Array.isArray(options.opponents) ? options.opponents : [];
    var attackDirection = options.attackDirection;
    if (!passer || !receiver || (attackDirection !== 1 && attackDirection !== -1)) throw new TypeError('scorePass requires passer, receiver and a valid attack direction');
    var tactic = resolveTactic(options.tactic);
    var profile = getProfile(tactic);
    var dx = receiver.x - passer.x, dz = receiver.z - passer.z;
    var distance = Math.hypot(dx, dz);
    if (distance < 1 || distance > 48) return -Infinity;
    var forwardGain = dx * attackDirection;
    if (!isOnsideAtPass({ passer: passer, receiver: receiver, opponents: opponents, attackDirection: attackDirection })) return -Infinity;
    var laneClearance = Infinity;
    opponents.forEach(function (opponent) {
      if (!opponent || !Number.isFinite(opponent.x) || !Number.isFinite(opponent.z)) return;
      laneClearance = Math.min(laneClearance, distancePointToSegment(opponent, passer, receiver));
    });
    var laneRisk = laneClearance === Infinity ? 0 : clamp((3.5 - laneClearance) / 3.5, 0, 1);
    var progressWeight = 0.45 + profile.directness * 1.15;
    var distancePenalty = distance * profile.passDistance;
    var safetyPenalty = laneRisk * profile.laneSafety * 8;
    var widthBonus = tactic === 'wing-focused' && Math.abs(receiver.z) > Math.abs(passer.z) + 3 ? 5 : 0;
    var targetBonus = (tactic === 'direct-play' || tactic === 'counterattack') && (receiver.role === 'ST' || receiver.role === 'CF') ? 7 : 0;
    var supportBonus = tactic === 'possession' && distance < 20 && forwardGain >= -4 ? 5 : 0;
    var aimBonus = 0;
    if (Number.isFinite(options.aimX) && Number.isFinite(options.aimZ) && Math.hypot(options.aimX, options.aimZ) > 0.25) {
      aimBonus = ((dx / distance) * (options.aimX / Math.hypot(options.aimX, options.aimZ)) + (dz / distance) * (options.aimZ / Math.hypot(options.aimX, options.aimZ))) * 12;
    }
    var ratingBonus = clamp(((receiver.rating || 60) - 60) * 0.08, -3, 3);
    return forwardGain * progressWeight - distancePenalty - safetyPenalty + widthBonus + targetBonus + supportBonus + aimBonus + ratingBonus;
  }

  function chooseCarrierAction(options) {
    options = options || {};
    var tactic = resolveTactic(options.tactic);
    var profile = getProfile(tactic);
    var randomValue = options.randomValue;
    var distanceToGoal = options.distanceToGoal;
    if (!Number.isFinite(randomValue) || randomValue < 0 || randomValue >= 1 || !Number.isFinite(distanceToGoal) || distanceToGoal < 0) {
      throw new TypeError('chooseCarrierAction requires randomValue in [0,1) and a non-negative distanceToGoal');
    }
    var attrs = options.attributes || {};
    var fallback = Number.isFinite(options.rating) ? options.rating : 60;
    var shooting = clamp(Number.isFinite(attrs.finishing) ? attrs.finishing : Number.isFinite(attrs.shooting) ? attrs.shooting : fallback, 1, 99);
    var derivedPassing = Number.isFinite(attrs.shortPassing) || Number.isFinite(attrs.longPassing)
      ? ((Number.isFinite(attrs.shortPassing) ? attrs.shortPassing : fallback) + (Number.isFinite(attrs.longPassing) ? attrs.longPassing : fallback)) / 2
      : fallback;
    var passing = clamp(Number.isFinite(attrs.passing) ? attrs.passing : derivedPassing, 1, 99);
    var dribbling = clamp(Number.isFinite(attrs.dribbling) ? attrs.dribbling : fallback, 1, 99);
    var composure = clamp(Number.isFinite(attrs.composure) ? attrs.composure : fallback, 1, 99);
    var pressure = clamp(Number.isFinite(options.pressure) ? options.pressure : 0, 0, 1);

    // Tactical identity sets the base preference; player skills, composure and
    // nearby pressure adjust the relative weights without hidden difficulty boosts.
    var shotWeight = distanceToGoal < 21 ? profile.shotRate + (21 - distanceToGoal) * 0.018 : 0;
    shotWeight *= 0.78 + shooting / 250 + composure / 500;
    shotWeight *= 1 - pressure * 0.34;
    var passWeight = profile.passRate * (0.76 + passing / 250) * (1 - pressure * 0.10);
    var dribbleWeight = Math.max(0.035, profile.dribbleRate) * (0.72 + dribbling / 230) * (1 + pressure * 0.30);
    var total = shotWeight + passWeight + dribbleWeight;
    if (total <= 0) return 'dribble';
    var roll = randomValue * total;
    if (roll < shotWeight) return 'shoot';
    if (roll < shotWeight + passWeight) return 'pass';
    return 'dribble';
  }

  function goalkeeperTarget(options) {
    options = options || {};
    var attackDirection = options.attackDirection;
    var ballX = options.ballX, ballZ = options.ballZ;
    if (attackDirection !== 1 && attackDirection !== -1 || !Number.isFinite(ballX) || !Number.isFinite(ballZ)) {
      throw new TypeError('goalkeeperTarget requires a valid attack direction and ball coordinates');
    }
    var tactic = resolveTactic(options.tactic);
    var ownGoalX = -attackDirection * (field.halfLength-1.5);
    var distanceToGoal = Math.abs(ballX - ownGoalX);
    var stepOut = clamp((30 - distanceToGoal) * (0.18 + getProfile(tactic).keeperDepth), 0, 5.5);
    var result = {
      x: ownGoalX + attackDirection * stepOut,
      z: clamp(ballZ * 0.52, -field.goalHalfWidth, field.goalHalfWidth),
      saveThreat: false,
      timeToGoal: null,
      crossingHeight: null
    };
    var velocity = options.ballVelocity || {};
    if (Number.isFinite(velocity.x) && Math.abs(velocity.x) > 0.1
      && Number.isFinite(velocity.z) && Number.isFinite(velocity.y)) {
      var timeToGoal = (ownGoalX - ballX) / velocity.x;
      if (timeToGoal > 0.04 && timeToGoal <= 2.6) {
        var ballY = Number.isFinite(options.ballY) ? options.ballY : field.ballRadius;
        const crossingHeight=Math.max(field.ballRadius,ballY+velocity.y*timeToGoal-9*timeToGoal*timeToGoal);
        const crossingZ=ballZ+velocity.z*timeToGoal;
        if (crossingHeight<=field.goalHeight+.24 && Math.abs(crossingZ)<=field.goalHalfWidth+.2) {
          result.x=ownGoalX+attackDirection*.35;
          result.z=clamp(crossingZ,-field.goalHalfWidth,field.goalHalfWidth);
          result.saveThreat = true;
          result.timeToGoal = timeToGoal;
          result.crossingHeight = crossingHeight;
        }
      }
    }
    return result;
  }


  // A broader, deterministic squad profile used by the match engine. These
  // are generated game attributes, not licensed real-world player data.
  function deriveSquadAttributes(role, overall, seed) {
    var base = clamp(Number.isFinite(overall) ? overall : 60, 35, 95);
    var family = roleFamily(role);
    var n = Math.abs(Math.floor(Number.isFinite(seed) ? seed : 0));
    var variation = (n * 17 + 11) % 9 - 4;
    var offsets = {
      pace: family === 'WIDE' || family === 'FWD' ? 8 : family === 'DEF' ? -2 : 0,
      acceleration: family === 'WIDE' || family === 'FWD' ? 9 : family === 'DEF' ? -1 : 1,
      stamina: family === 'MID' ? 8 : family === 'DEF' ? 4 : 0,
      strength: family === 'DEF' ? 8 : family === 'FWD' ? 5 : family === 'WIDE' ? -2 : 1,
      agility: family === 'WIDE' || family === 'MID' ? 6 : family === 'DEF' ? -1 : 2,
      passing: family === 'MID' ? 9 : family === 'DEF' ? 1 : family === 'FWD' ? -2 : 3,
      shortPassing: family === 'MID' ? 10 : family === 'DEF' ? 2 : 0,
      longPassing: family === 'MID' ? 6 : family === 'DEF' ? 4 : -2,
      crossing: family === 'WIDE' ? 11 : family === 'DEF' ? 2 : -5,
      vision: family === 'MID' ? 9 : family === 'FWD' ? 2 : 0,
      dribbling: family === 'WIDE' ? 10 : family === 'MID' ? 3 : family === 'DEF' ? -5 : 5,
      ballControl: family === 'MID' || family === 'WIDE' ? 7 : 0,
      finishing: family === 'FWD' ? 13 : family === 'WIDE' ? 4 : family === 'DEF' ? -15 : 0,
      shotPower: family === 'FWD' ? 8 : family === 'DEF' ? -3 : 0,
      heading: family === 'DEF' || family === 'FWD' ? 9 : -2,
      defensiveAwareness: family === 'DEF' ? 13 : family === 'MID' ? 2 : -9,
      standingTackle: family === 'DEF' ? 12 : family === 'MID' ? 3 : -12,
      slidingTackle: family === 'DEF' ? 11 : family === 'MID' ? 1 : -13,
      interceptions: family === 'DEF' ? 10 : family === 'MID' ? 8 : -8,
      composure: family === 'MID' || family === 'FWD' ? 5 : 1,
      decisions: family === 'MID' ? 7 : family === 'DEF' ? 3 : 0,
      tacticalAwareness: family === 'MID' || family === 'DEF' ? 8 : 1,
      positioning: family === 'GK' ? 13 : family === 'DEF' ? 8 : family === 'FWD' ? 5 : 0,
      reflexes: family === 'GK' ? 18 : -20,
      handling: family === 'GK' ? 18 : -25,
      kicking: family === 'GK' ? 12 : -18,
      goalkeeperPositioning: family === 'GK' ? 18 : -25
    };
    var attributes = {};
    Object.keys(offsets).forEach(function (key) {
      attributes[key] = Math.round(clamp(base + offsets[key] + variation, 1, 99));
    });
    attributes.workRate = Math.round(clamp(base + (family === 'MID' ? 8 : 2) + variation, 1, 99));
    attributes.aggression = Math.round(clamp(base + (family === 'DEF' ? 7 : 0) + variation, 1, 99));
    attributes.reactions = Math.round(clamp(base + (family === 'GK' ? 15 : family === 'FWD' ? 3 : 0) + variation, 1, 99));
    return Object.freeze(attributes);
  }

  function initialTacticalFamiliarity(role, tactic, seed) {
    var n = Math.abs(Math.floor(Number.isFinite(seed) ? seed : 0));
    var roleBias = roleFamily(role) === 'MID' ? 7 : roleFamily(role) === 'DEF' ? 4 : 0;
    var profileBias = resolveTactic(tactic) === 'possession' ? 2 : 0;
    return Math.round(clamp(46 + ((n * 13 + 7) % 23) + roleBias + profileBias, 35, 82));
  }

  function advanceTacticalFamiliarity(current, awareness, dt) {
    var value = clamp(Number.isFinite(current) ? current : 45, 0, 100);
    var tacticalAwareness = clamp(Number.isFinite(awareness) ? awareness : 50, 1, 99);
    var elapsed = clamp(Number.isFinite(dt) ? dt : 0, 0, 0.1);
    return clamp(value + elapsed * (0.008 + tacticalAwareness / 99 * 0.012), 0, 100);
  }

  function buildTacticalFamiliarityProfile(role, seed, saved) {
    saved = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
    var profile = {};
    Object.keys(PROFILES).forEach(function (tactic) {
      var value = saved[tactic];
      profile[tactic] = clamp(Number.isFinite(value) ? value : initialTacticalFamiliarity(role, tactic, seed), 0, 100);
    });
    return profile;
  }

  function attackingRunTarget(options) {
    options = options || {};
    var current = options.current || {};
    var home = options.home || {};
    var ball = options.ball || {};
    var direction = options.attackDirection;
    if (direction !== 1 && direction !== -1 || ![current.x, current.z, home.x, home.z, ball.x, ball.z].every(Number.isFinite)) {
      throw new TypeError('attackingRunTarget requires finite player, home and ball coordinates plus attackDirection');
    }
    var role = String(options.role || '').toUpperCase();
    var teammates = Array.isArray(options.teammates) ? options.teammates : [];
    var familiarity = clamp(Number.isFinite(options.familiarity) ? options.familiarity : 55, 0, 100);
    var attrs = options.attributes || {};
    var pace = clamp(Number.isFinite(attrs.pace) ? attrs.pace : 60, 1, 99);
    var awareness = clamp(Number.isFinite(attrs.tacticalAwareness) ? attrs.tacticalAwareness : 55, 1, 99);
    var flank = Math.sign(home.z || current.z || ball.z || 1);
    var sameFlank = function (player) { return player && Number.isFinite(player.z) && Math.sign(player.z || flank) === flank; };
    var sameFlankWinger = teammates.some(function (player) {
      return sameFlank(player) && ['LW', 'RW', 'LM', 'RM'].includes(String(player.role || '').toUpperCase())
        && Math.abs(player.z - current.z) < 17;
    });
    var sameFlankFullback = teammates.some(function (player) {
      return sameFlank(player) && ['LB', 'RB', 'LWB', 'RWB'].includes(String(player.role || '').toUpperCase())
        && Math.abs(player.z - current.z) < 17;
    });
    var type = 'support';
    if (['LB', 'RB', 'LWB', 'RWB'].includes(role)) type = sameFlankWinger ? 'overlap' : 'underlap';
    else if (['LW', 'RW', 'LM', 'RM'].includes(role)) type = sameFlankFullback ? 'hold-width' : 'underlap';
    else if (['ST', 'CF'].includes(role)) type = 'channel-run';
    else if (['CM', 'CAM', 'CDM'].includes(role)) type = 'third-man-support';

    var skillFactor = 0.72 + pace / 260 + awareness / 500;
    var familiarityFactor = 0.72 + familiarity / 360;
    var runDistance = (type === 'overlap' ? 7.5 : type === 'underlap' ? 5.8 : type === 'channel-run' ? 8.5 : type === 'third-man-support' ? 4.2 : 1.4) * skillFactor * familiarityFactor;
    var x = current.x + direction * runDistance;
    var z = current.z;
    if (type === 'overlap' || type === 'hold-width') {
      z = flank * clamp(Math.max(Math.abs(current.z), Math.abs(ball.z) + 5), 9, 25);
    } else if (type === 'underlap') {
      z = flank * clamp(Math.min(Math.abs(current.z), Math.max(3.5, Math.abs(ball.z) * 0.55 + 2.5)), 3.5, 17);
    } else if (type === 'channel-run') {
      var channel = Math.abs(current.z - ball.z) > 8 ? Math.sign(current.z - ball.z) : flank;
      z = (channel || flank) * clamp(Math.abs(current.z) * 0.55 + 4, 4, 15);
    } else if (type === 'third-man-support') {
      z = clamp(current.z * 0.58 + ball.z * 0.22, -16, 16);
    }

    // Do not send several runners into the same corridor. A small lateral
    // adjustment gives the runner a distinct lane without leaving the pitch.
    var nearest = teammates.filter(function (player) { return player && player !== options.self && Number.isFinite(player.x) && Number.isFinite(player.z); })
      .map(function (player) { return { player: player, d: Math.hypot(player.x - x, player.z - z) }; })
      .sort(function (a, b) { return a.d - b.d; })[0];
    if (nearest && nearest.d < 4.5) z += (z >= nearest.player.z ? 1 : -1) * (4.5 - nearest.d) * 0.8;

    var offsideLine = options.offsideLineProgress;
    var progress = x * direction;
    if (Number.isFinite(offsideLine) && progress > 0) x = Math.min(progress, offsideLine - 1.25) * direction;
    return { type: type, x: clamp(x, 3-field.halfLength, field.halfLength-3), z: clamp(z, 4-field.halfWidth, field.halfWidth-4), runDistance: runDistance, familiarity: familiarity };
  }

  function chooseThirdMan(options) {
    options = options || {};
    var passer = options.passer, receiver = options.receiver;
    var direction = options.attackDirection;
    if (!passer || !receiver || (direction !== 1 && direction !== -1)) throw new TypeError('chooseThirdMan requires passer, receiver and attackDirection');
    var candidates = Array.isArray(options.candidates) ? options.candidates : [];
    var opponents = Array.isArray(options.opponents) ? options.opponents : [];
    var best = null, bestScore = -Infinity;
    candidates.forEach(function (candidate) {
      if (!candidate || candidate === passer || candidate === receiver || !Number.isFinite(candidate.x) || !Number.isFinite(candidate.z)) return;
      var gap = Math.hypot(candidate.x - receiver.x, candidate.z - receiver.z);
      if (gap < 3.5 || gap > 27) return;
      if (!isOnsideAtPass({ passer: receiver, receiver: candidate, opponents: opponents, attackDirection: direction })) return;
      var passValue = scorePass({
        tactic: options.tactic || 'possession', attackDirection: direction,
        passer: receiver, receiver: candidate, opponents: opponents
      });
      if (!Number.isFinite(passValue)) return;
      var forward = (candidate.x - receiver.x) * direction;
      var laneSpread = Math.abs(candidate.z - receiver.z);
      var familiarity = clamp(Number.isFinite(options.familiarity) ? options.familiarity : 50, 0, 100);
      var awareness = clamp(Number.isFinite(candidate.tacticalAwareness) ? candidate.tacticalAwareness : 55, 1, 99);
      var score = passValue + Math.min(9, Math.max(-5, forward * 0.45)) + Math.min(5, laneSpread * 0.18)
        + familiarity * 0.035 + awareness * 0.025;
      if (score > bestScore) { bestScore = score; best = candidate; }
    });
    return best;
  }

  function buildCounterPressAssignments(options) {
    options = options || {};
    var attackDirection = options.attackDirection;
    var carrier = options.carrier;
    var players = Array.isArray(options.players) ? options.players.filter(function (player) {
      return player && Number.isFinite(player.x) && Number.isFinite(player.z)
        && Number.isFinite(player.homeX) && Number.isFinite(player.homeZ);
    }) : [];
    if (attackDirection !== 1 && attackDirection !== -1 || !carrier || !Number.isFinite(carrier.x) || !Number.isFinite(carrier.z)) {
      throw new TypeError('buildCounterPressAssignments requires an opponent carrier and attackDirection');
    }
    var familiarity = clamp(Number.isFinite(options.familiarity) ? options.familiarity : 50, 0, 100);
    var radius = 9 + familiarity * 0.10;
    var ranked = players.map(function (player) {
      var distance = Math.hypot(player.x - carrier.x, player.z - carrier.z);
      var pace = clamp(Number.isFinite(player.pace) ? player.pace : 60, 1, 99);
      var stamina = clamp(Number.isFinite(player.stamina) ? player.stamina : 100, 0, 100);
      return { player: player, distance: distance, score: distance - (pace - 60) * 0.018 + (100 - stamina) * 0.025 };
    }).sort(function (a, b) { return a.score - b.score; });
    var assigned = new Map();
    if (ranked[0] && ranked[0].distance <= radius + 8) {
      var first = ranked[0].player;
      assigned.set(first.id, { id: first.id, assignment: 'counter-press', targetX: carrier.x - attackDirection * 1.0, targetZ: carrier.z, markerId: carrier.id || null });
    }
    var coverCount = familiarity >= 65 ? 2 : 1;
    ranked.slice(1).filter(function (entry) { return entry.distance <= radius + 5; }).slice(0, coverCount).forEach(function (entry, index) {
      var player = entry.player;
      var side = index % 2 === 0 ? -1 : 1;
      assigned.set(player.id, {
        id: player.id, assignment: 'counter-cover',
        targetX: carrier.x - attackDirection * (2.5 + index),
        targetZ: clamp(carrier.z + side * (3.5 + index), -27, 27), markerId: carrier.id || null
      });
    });
    players.forEach(function (player, index) {
      if (assigned.has(player.id)) return;
      var recovery = shapeTarget({
        tactic: options.tactic || 'high-press', role: player.role,
        homeX: player.homeX, homeZ: player.homeZ,
        attackDirection: attackDirection, ballX: carrier.x, ballZ: carrier.z, inPossession: false
      });
      assigned.set(player.id, { id: player.id, assignment: 'counter-recover', targetX: recovery.x, targetZ: recovery.z, markerId: null });
    });
    return players.map(function (player, index) { return assigned.get(player.id == null ? index : player.id); });
  }

  function goalkeeperAction(options) {
    options = options || {};
    var keeper = options.keeper || {};
    var velocity = options.ballVelocity || {};
    var target = goalkeeperTarget(options);
    var direction = options.attackDirection;
    var attrs = keeper.attributes || {};
    var reflexes = clamp(Number.isFinite(attrs.reflexes) ? attrs.reflexes : keeper.rating || 60, 1, 99);
    var agility = clamp(Number.isFinite(attrs.agility) ? attrs.agility : keeper.rating || 60, 1, 99);
    var handling = clamp(Number.isFinite(attrs.handling) ? attrs.handling : keeper.rating || 60, 1, 99);
    var speed = Math.hypot(velocity.x || 0, velocity.y || 0, velocity.z || 0);
    if (target.saveThreat) {
      var lateralGap = Math.abs((Number.isFinite(keeper.z) ? keeper.z : 0) - target.z);
      var diveReach = 1.05 + agility / 90 + reflexes / 120;
      if (lateralGap > diveReach + 1.25) return { type: 'set', targetX: target.x, targetZ: target.z, reachable: false, saveThreat: true };
      if (target.timeToGoal > 0.78) {
        return { type: 'set', targetX: target.x, targetZ: target.z, reachable: true, saveThreat: true, timeToContact: target.timeToGoal };
      }
      var type = speed < 16 && target.crossingHeight <= 1.45 && lateralGap < 1.1 && handling >= 58
        ? 'catch'
        : (speed > 23 || target.crossingHeight > 1.85 ? 'parry' : 'dive');
      return {
        type: type, targetX: target.x, targetZ: target.z, reachable: true,
        saveThreat: true, duration: type === 'catch' ? 0.38 : 0.56,
        timeToContact: target.timeToGoal + 0.28,
        lateralGap: lateralGap, saveRadius: type === 'dive' ? 1.85 + agility / 120 : 1.22
      };
    }

    // A cross may pass through the penalty area without intersecting the goal
    // mouth. The keeper comes off the line when its near-post/central path is
    // reachable and the ball remains at a claimable height.
    var ownGoalX = -direction * (field.halfLength-1.5);
    var claimX = ownGoalX + direction * 7.5;
    if (Number.isFinite(velocity.x) && Math.abs(velocity.x) > 0.2 && velocity.x * direction < 0
      && Number.isFinite(velocity.z) && Number.isFinite(velocity.y)) {
      var t = (claimX - options.ballX) / velocity.x;
      if (t > 0.12 && t < 1.9) {
        var y = (Number.isFinite(options.ballY) ? options.ballY : field.ballRadius) + velocity.y * t - 9 * t * t;
        var z = options.ballZ + velocity.z * t;
        var keeperDistance = Math.hypot((Number.isFinite(keeper.z) ? keeper.z : 0) - z, (Number.isFinite(keeper.x) ? keeper.x : ownGoalX) - claimX);
        if (y > 0.55 && y < 3.4 && Math.abs(z) < 9.5 && keeperDistance < 12.5) {
          if (t > 0.72) return { type: 'set', targetX: claimX, targetZ: clamp(z, -8.5, 8.5), reachable: true, saveThreat: false, timeToContact: t };
          return { type: 'claim-cross', targetX: claimX, targetZ: clamp(z, -8.5, 8.5), reachable: true, saveThreat: false, duration: 0.48, timeToContact: t + 0.25, saveRadius: 1.35 };
        }
      }
    }
    return { type: 'set', targetX: target.x, targetZ: target.z, reachable: true, saveThreat: false };
  }

  return Object.freeze({
    tactics: Object.freeze(Object.keys(PROFILES)),
    resolveTactic: resolveTactic,
    inferTactic: inferTactic,
    getProfile: getProfile,
    getRoleCompatibility: getRoleCompatibility,
    deriveSkillProfile: deriveSkillProfile,
    getFormation: getFormation,
    selectManagerPlan: selectManagerPlan,
    getOffsideLineProgress: getOffsideLineProgress,
    isOnsideAtPass: isOnsideAtPass,
    pressAssignment: pressAssignment,
    buildDefensiveAssignments: buildDefensiveAssignments,
    shapeTarget: shapeTarget,
    distancePointToSegment: distancePointToSegment,
    scorePass: scorePass,
    chooseCarrierAction: chooseCarrierAction,
    goalkeeperTarget: goalkeeperTarget,
    deriveSquadAttributes: deriveSquadAttributes,
    initialTacticalFamiliarity: initialTacticalFamiliarity,
    advanceTacticalFamiliarity: advanceTacticalFamiliarity,
    buildTacticalFamiliarityProfile: buildTacticalFamiliarityProfile,
    attackingRunTarget: attackingRunTarget,
    chooseThirdMan: chooseThirdMan,
    buildCounterPressAssignments: buildCounterPressAssignments,
    goalkeeperAction: goalkeeperAction
  });
})();
