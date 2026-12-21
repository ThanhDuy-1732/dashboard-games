// Every pose a fighter takes, as joint angles. Angles are in degrees from straight down, positive
// toward the way the fighter faces: an arm at 90 points straight ahead, at 180 straight up.
// A pose is { lean, drop, armF, armB, legF, legB, prop }: torso lean, how far the hips sink,
// [upper, lower] segment angles for each limb (F front, B back) and an angle for a held weapon.
import { movePhase, moveTotal } from '../fighter.js';

const STANCE = {
  volta: { lean: 8, drop: 12, armF: [38, 128], armB: [22, 140], legF: [24, -6], legB: [-20, -24], prop: 0 },
  morrah: { lean: 6, drop: 14, armF: [48, 92], armB: [30, 100], legF: [22, -4], legB: [-18, -22], prop: 96 },
};

/** Startup and active key poses of each move; recovery eases from active back to the stance. */
const MOVE_POSES = {
  volta: {
    light: [{ lean: 4, armF: [28, 100] }, { lean: 16, drop: 14, armF: [88, 90], armB: [10, 120] }],
    heavy: [{ lean: -4, drop: 8, legF: [50, -20], armF: [30, 110] }, { lean: -24, drop: 0, legF: [102, 98], legB: [-6, -10], armF: [10, 70], armB: [-30, 30] }],
    special: [{ lean: -6, armF: [-30, 40], armB: [-40, 30] }, { lean: 14, drop: 18, armF: [84, 88], armB: [76, 84] }],
    air: [{ lean: -10, legF: [60, 10], legB: [10, -50] }, { lean: -18, legF: [70, 52], legB: [-10, -70], armF: [120, 150], armB: [-60, -20] }],
    surge: [{ lean: -10, drop: 22, armF: [-50, 10], armB: [-60, 0] }, { lean: 20, drop: 24, armF: [90, 90], armB: [86, 88], legF: [40, 0], legB: [-36, -40] }],
  },
  morrah: {
    light: [{ lean: 0, armF: [36, 70], armB: [20, 80], prop: 92 }, { lean: 18, drop: 18, armF: [84, 88], armB: [70, 90], legF: [36, 0], legB: [-30, -34], prop: 90, reach: 50 }],
    heavy: [{ lean: -8, drop: 20, armF: [10, 60], armB: [-10, 40], prop: 150 }, { lean: 30, drop: 54, armF: [62, 70], armB: [50, 66], legF: [62, -10], legB: [-46, -60], prop: 70, reach: 40 }],
    special: [{ lean: -6, drop: 24, armF: [-20, 40], armB: [-30, 30], prop: 140 }, { lean: 34, drop: 30, armF: [70, 120], armB: [60, 120], legF: [56, 10], legB: [-40, -52], prop: 120 }],
    air: [{ lean: -10, armF: [150, 170], armB: [140, 160], legF: [50, 0], legB: [-10, -40], prop: 170 }, { lean: 20, armF: [80, 60], armB: [70, 50], legF: [40, 0], legB: [-20, -50], prop: 40, reach: 30 }],
    surge: [{ lean: -10, drop: 30, armF: [150, 170], armB: [140, 165], prop: 175 }, { lean: 36, drop: 34, armF: [80, 100], armB: [70, 96], legF: [60, 10], legB: [-46, -56], prop: 100, reach: 60 }],
  },
};

const HIT_POSE = { lean: -24, drop: 8, armF: [-28, -6], armB: [-44, -24], legF: [14, -6], legB: [-26, -18] };
const GUARD_POSE = { lean: -4, drop: 18, armF: [52, 168], armB: [40, 160], legF: [26, -4], legB: [-24, -30] };
const JUMP_POSE = { lean: 6, drop: 0, armF: [60, 130], armB: [30, 110], legF: [74, -16], legB: [8, -64] };
const LYING_POSE = { lean: 0, drop: 0, armF: [150, 165], armB: [130, 150], legF: [8, 2], legB: [-6, -2], prop: 175 };
const WIN_POSE = { lean: -4, drop: 6, armF: [172, 178], armB: [24, 70] };

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function blend(base, over, t) {
  const out = {};
  for (const key of Object.keys(base)) {
    const from = base[key];
    const to = over[key] ?? from;
    out[key] = Array.isArray(from) ? [lerp(from[0], to[0], t), lerp(from[1], to[1], t)] : lerp(from, to, t);
  }
  out.reach = lerp(base.reach ?? 0, over.reach ?? 0, t);
  return out;
}

function ease(t) {
  return t * t * (3 - 2 * t);
}

/** The pose of `fighter` this frame, plus `lying`: 0 standing up to 1 flat on the floor. */
export function poseOf(fighter) {
  const id = fighter.def.id;
  const stance = { ...STANCE[id], reach: 0 };
  const breath = Math.sin(fighter.age * 0.09);
  let pose = { ...stance, drop: stance.drop + breath * 2 };
  let lying = 0;

  switch (fighter.state) {
    case 'walk': {
      const s = Math.sin(fighter.walkCycle);
      pose.legF = [stance.legF[0] + s * 20, stance.legF[1] + Math.max(0, s) * -30];
      pose.legB = [stance.legB[0] - s * 20, stance.legB[1] + Math.max(0, -s) * -30];
      pose.drop = stance.drop + Math.abs(s) * 4;
      if (fighter.guarding) pose = blend(pose, GUARD_POSE, 0.5);
      break;
    }
    case 'jump':
      pose = blend(stance, JUMP_POSE, 0.9);
      break;
    case 'land':
      pose.drop = stance.drop + 22;
      break;
    case 'attack': {
      const [windup, strike] = MOVE_POSES[id][fighter.moveKey];
      const phase = movePhase(fighter);
      const move = fighter.move;
      const base = fighter.moveKey === 'air' ? blend(stance, JUMP_POSE, 0.9) : stance;
      if (phase === 'startup') pose = blend(base, windup, ease(Math.min(1, (fighter.moveFrame + 1) / move.startup)));
      else if (phase === 'active') pose = blend(blend(base, windup, 1), strike, 1);
      else {
        const t = (fighter.moveFrame - move.startup - move.active) / move.recovery;
        pose = blend(blend(blend(base, windup, 1), strike, 1), base, ease(Math.min(1, t * (moveTotal(move) > 30 ? 0.9 : 1.1))));
      }
      break;
    }
    case 'hitstun': {
      const t = Math.min(1, fighter.stateFrames / 4);
      pose = blend(stance, HIT_POSE, 1 - t * 0.3);
      if (fighter.knockdownOnLand) lying = Math.min(0.6, fighter.stateFrames / 20);
      break;
    }
    case 'blockstun':
      pose = blend(stance, GUARD_POSE, 1);
      break;
    case 'down':
      pose = blend(stance, LYING_POSE, 1);
      lying = 1;
      break;
    case 'rise':
      pose = blend(stance, LYING_POSE, 1 - fighter.stateFrames / 22);
      lying = 1 - ease(Math.min(1, fighter.stateFrames / 22));
      break;
    case 'ko':
      lying = Math.min(1, fighter.stateFrames / 24);
      pose = blend(blend(stance, HIT_POSE, 1), LYING_POSE, lying);
      break;
    case 'win': {
      const t = ease(Math.min(1, fighter.stateFrames / 18));
      pose = blend(stance, WIN_POSE, t);
      pose.prop = lerp(stance.prop, 175, t);
      break;
    }
    default:
      if (fighter.guarding) pose = blend(pose, GUARD_POSE, 1);
  }
  return { pose, lying };
}
