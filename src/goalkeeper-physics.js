import { FootballRules } from './football-rules.js';

/* Deterministic keeper contact and articulated save-pose helpers. */
export const GoalkeeperPhysics = (function () {
  'use strict';

  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function finite(value, fallback) { return Number.isFinite(value) ? value : fallback; }

  function resolveContact(options) {
    options = options || {};
    var intent = options.intent || {};
    var ball = options.ball || {};
    var keeper = options.keeper || {};
    var attributes = keeper.attributes || {};
    var horizontalDistance = finite(options.horizontalDistance, Infinity);
    var speed = Math.max(0, finite(options.incomingSpeed, 0));
    var height = Math.max(0, finite(ball.y, FootballRules.PITCH.ballRadius));
    var type = String(intent.type || 'dive');
    var reflexes = clamp(finite(attributes.reflexes, finite(keeper.rating, 60)), 1, 99);
    var agility = clamp(finite(attributes.agility, finite(keeper.rating, 60)), 1, 99);
    var handling = clamp(finite(attributes.handling, finite(keeper.rating, 60)), 1, 99);
    var positioning = clamp(finite(attributes.goalkeeperPositioning, finite(attributes.positioning, finite(keeper.rating, 60))), 1, 99);
    var reach = Math.max(0.55, finite(intent.saveRadius, 1.25) + agility / 99 * 0.18 + reflexes / 99 * 0.12);
    var maxHeight = type === 'claim-cross' ? 3.35 : (type === 'dive' || type === 'parry' ? 2.7 + agility / 99 * 0.18 : 1.8);

    if (!intent.reachable || horizontalDistance > reach || height > maxHeight) {
      return Object.freeze({ outcome: 'miss', reach: reach, maxHeight: maxHeight, quality: 0, speed: speed, height: height });
    }

    var quality = clamp((reflexes * 0.36 + agility * 0.17 + handling * 0.29 + positioning * 0.18) / 99, 0.2, 1);
    var catchSpeedLimit = 9.5 + handling * 0.105 + positioning * 0.035;
    var centered = horizontalDistance <= reach * (0.42 + positioning / 260);
    var lowBall = height <= 1.25;
    var controlledHeight = height <= (type === 'claim-cross' ? 2.85 : 1.55);

    if (type === 'claim-cross' && height > 2.25) {
      return Object.freeze({ outcome: 'palm', reach: reach, maxHeight: maxHeight, quality: quality, speed: speed, height: height });
    }

    if ((type === 'catch' || type === 'claim-cross') && speed <= catchSpeedLimit && controlledHeight && (centered || handling >= 82)) {
      return Object.freeze({ outcome: type === 'claim-cross' ? 'claim' : (lowBall ? 'smother' : 'catch'), reach: reach, maxHeight: maxHeight, quality: quality, speed: speed, height: height });
    }

    if (speed > 24 || height > 2.0 || handling < 42) {
      return Object.freeze({ outcome: 'parry', reach: reach, maxHeight: maxHeight, quality: quality, speed: speed, height: height });
    }

    var smotherSpeedLimit = 10 + handling * 0.055;
    return Object.freeze({ outcome: lowBall && centered && handling >= 66 && speed <= smotherSpeedLimit ? 'smother' : 'parry', reach: reach, maxHeight: maxHeight, quality: quality, speed: speed, height: height });
  }

  function getDivePose(options) {
    options = options || {};
    var type = String(options.type || 'dive');
    var side = finite(options.side, 1) < 0 ? -1 : 1;
    var progress = clamp(finite(options.progress, 0), 0, 1);
    var smooth = progress * progress * (3 - 2 * progress);
    var arc = progress <= 0 || progress >= 1 ? 0 : Math.sin(progress * Math.PI);
    var dive = type === 'dive' || type === 'parry' || type === 'palm';
    var cross = type === 'claim-cross' || type === 'catch';
    var roll = dive ? -side * 0.98 * arc : 0.08 * side * arc;
    if (Math.abs(roll) < 1e-9) roll = 0;
    var pitch = dive ? 0.32 * arc : (cross ? -0.22 * arc : 0);
    var lead = dive ? 1.22 : 0.88;
    var trailing = dive ? 0.82 : 0.92;
    var armReach = (dive ? 1.45 : 1.1) * arc;
    return Object.freeze({
      roll: roll,
      pitch: pitch,
      bodyLift: dive ? 0.12 * arc : (cross ? 0.06 * arc : 0),
      leftArmX: cross ? -0.92 * arc : -0.38 * arc,
      rightArmX: cross ? -0.92 * arc : -0.38 * arc,
      leftArmZ: side < 0 ? -lead * arc : -trailing * arc,
      rightArmZ: side > 0 ? lead * arc : trailing * arc,
      leftLegX: dive ? 0.58 * arc : -0.18 * arc,
      rightLegX: dive ? -0.22 * arc : 0.18 * arc,
      extension: armReach * smooth,
      active: progress < 1
    });
  }

  function buildDeflection(options) {
    options = options || {};
    var attackDirection = options.attackDirection;
    if (attackDirection !== 1 && attackDirection !== -1) throw new TypeError('buildDeflection requires attackDirection of 1 or -1');
    var speed = Math.max(0, finite(options.incomingSpeed, 0));
    var side = finite(options.side, 1) < 0 ? -1 : 1;
    var quality = clamp(finite(options.quality, 0.65), 0.2, 1);
    var palm = !!options.palm;
    var forward = palm ? Math.max(5, speed * (0.28 + quality * 0.08)) : Math.max(7, speed * (0.42 + quality * 0.16));
    var vertical = palm ? Math.max(4.8, speed * 0.22) : Math.max(1.8, speed * (0.08 + quality * 0.06));
    var lateral = Math.max(3.5, speed * (0.14 + quality * 0.08));
    return Object.freeze({ x: attackDirection * forward, y: vertical, z: side * lateral });
  }

  return Object.freeze({ resolveContact: resolveContact, getDivePose: getDivePose, buildDeflection: buildDeflection });
})();
