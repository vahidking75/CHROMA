import { MeshStage, V, rot, at } from "./mesh";
import { Quaternion } from "three";
import type { Pose } from "./choreography";
const { sin, cos, PI, sqrt } = Math,
  up = new V(0, 1, 0);
const gold = 0xffcc69,
  cream = 0xffe5ab,
  ink = 0x181222,
  hair = 0x221221,
  boot = 0x291729,
  red = 0xe24b44;
const satin = [0x039793, 0xc92e4c, 0x2754ae, 0xf58436, 0x68319a, 0xa21b4b];
const dir = (from: V, to: V) =>
  new Quaternion().setFromUnitVectors(up, to.clone().sub(from).normalize());
const mid = (from: V, to: V, k: number) => from.clone().lerp(to, k);
// Two-bone leg IK. The ankle's target is fixed in stage coordinates during
// stance, with the knee constrained to bend towards the local toe.
function knee(hip: V, ankle: V, forward: V) {
  const axis = ankle.clone().sub(hip),
    length = axis.length();
  axis.normalize();
  const pole = forward.addScaledVector(axis, -forward.dot(axis)).normalize();
  return mid(hip, ankle, 0.5).addScaledVector(
    pole,
    sqrt(Math.max(0, 0.438 ** 2 - length ** 2 * 0.25)),
  );
}
type Trail = { hand: number[]; sign: number };
export function performer(
  m: MeshStage,
  pose: Pose,
  style: number,
  lane: number,
  shade: number,
  pan: number,
) {
  const { x, yaw, pelvis, rock, lean, shimmy, head, foot, arm, b, slow, lift } =
    pose;
  const male = style % 2 === 1,
    baba = style === 1,
    gulf = style === 2,
    azeri = style === 3;
  const skin = lane === 1 ? 0xc77a55 : lane ? 0xe9a479 : 0xe29869;
  const suit = male
    ? baba
      ? 0x251e32
      : lane
        ? 0x1a3449
        : 0x842137
    : satin[(style * 2 + (lane ? lane + 2 : 0) + shade) % 6];
  const accent = male
    ? baba
      ? 0xc73b34
      : 0x131d2b
    : gulf
      ? 0x246179
      : lane
        ? 0x842248
        : 0xc42449;
  const shirt = baba ? 0xffefca : suit;
  const small = lane !== 0,
    detail = small ? 10 : 16;
  const axis = rot(0, yaw + pan);
  const root = new V(x, pelvis, 0).applyQuaternion(rot(0, pan));
  const hips = axis
    .clone()
    .multiply(rot(0, 0.109 * sin(b), 0.07 * sin(b + 0.45)));
  const torso = axis
    .clone()
    .multiply(rot(lean, 0.19 * sin(b + 0.5), rock + shimmy));
  const waist = at(root, hips, 0, 0.125);
  const neck = at(waist, torso, 0, 0.469);
  const face = torso
    .clone()
    .multiply(
      rot(
        -lean * 0.7 + 0.049 * cos(2 * b),
        head - 0.18 * sin(b),
        -rock * 0.61 + 0.055 * cos(b),
      ),
    );
  const center = at(neck, face, 0, 0.144, 0.015);
  const trails: Trail[] = [];
  const pants = male ? 0x1d1d31 : accent;
  for (const sign of [-1, 1]) {
    const step = foot(sign);
    const hip = at(root, hips, 0.095 * sign, 0);
    const ankle = at(root, axis, step.x, step.y - pelvis, step.z);
    const joint = knee(
      hip,
      ankle,
      new V(0.09 * sign, 0, 1).applyQuaternion(axis),
    );
    if (male) {
      m.segment(hip, joint, 0.092, 0.071, pants);
      m.oval(joint, axis, 0.075, 0.079, 0.078, pants, 8);
      m.segment(joint, ankle, 0.074, 0.044, pants);
    }
    const leg = dir(ankle, joint);
    m.loft(
      ankle,
      leg,
      [
        [0, 0.05, 0.048, boot],
        [0.052, 0.056, 0.056, boot],
        [0.066, 0.057, 0.056, male ? boot : gold],
        [0.13, 0.063, 0.06, male ? boot : accent],
        [0.15, 0.064, 0.061, male ? boot : gold],
        [male ? 0.3 : 0.185, 0.068, 0.063, azeri ? boot : pants],
        [male ? 0.32 : 0.201, 0.071, 0.068, azeri ? gold : pants],
      ],
      8,
    );
    const shoe = axis.clone().multiply(rot(0.29 * step.arc, 0.17 * sign, 0));
    m.oval(
      at(ankle, shoe, 0, -0.036, 0.058),
      shoe,
      0.061,
      0.043,
      0.138,
      male ? boot : gold,
      10,
    );
    if (!male)
      m.oval(
        at(ankle, shoe, 0, -0.02, 0.16),
        shoe,
        0.04,
        0.031,
        0.054,
        accent,
        8,
      );
  }
  const sway = 0.073 * sin(b - 0.58) + 0.071 * sin(2 * slow);
  if (!male || azeri) {
    const length = gulf ? 0.738 : azeri ? 0.315 : 0.65;
    const flare =
      (gulf ? 0.431 : azeri ? 0.265 : 0.358) +
      0.078 * lift +
      0.067 * sin(pose.turn) ** 2;
    const hem = azeri ? ink : accent,
      drift = azeri ? 0.04 : 0.09;
    const skirt = axis
      .clone()
      .multiply(rot(0, 0, gulf ? -0.08 * sin(0.5 * b) : -0.06 * sin(b)));
    m.loft(
      root,
      skirt,
      [
        [-length, 0, 0, hem, 0, sway, drift],
        [-length, flare, flare * 0.83, hem, 0.13, sway, drift],
        [-length + 0.019, flare, flare * 0.83, gold, 0.13, sway, drift],
        [-length + 0.054, flare * 0.99, flare * 0.8, hem, 0.13, sway, drift],
        [-length + 0.067, flare * 0.98, flare * 0.79, gold, 0.13, sway, drift],
        [-length * 0.7, flare * 0.89, 0.27, suit, 0.124, sway * 0.55, 0.074],
        [-0.154, 0.225, 0.194, suit, 0.047, 0, 0.04],
        [-0.127, 0.222, 0.186, gold, 0.047, 0, 0.038],
        [-0.113, 0.216, 0.182, accent, 0.047, 0, 0.036],
        [0, 0.184, 0.142, suit, 0.04],
        [0.048, 0.173, 0.132, suit, 0.013],
      ],
      small ? 20 : 32,
      slow + b * 0.25,
      small ? 7 : 11,
    );
    if (!male)
      for (let j = -5; j <= 5; j++) {
        const angle = j * 0.194;
        const fold =
          1 +
          0.13 *
            sin(
              (small ? 7 : 11) * angle +
                slow +
                b * 0.25 +
                1.31 * (-length + 0.035),
            );
        m.oval(
          at(
            root,
            skirt,
            sway + sin(angle) * flare * fold,
            -length + 0.035,
            drift + cos(angle) * flare * 0.83 * fold,
          ),
          skirt,
          0.012,
          0.017,
          0.012,
          cream,
          6,
        );
      }
  }
  // Tunic, sash and fitted shoulder line.
  const width = male ? 0.219 : 0.181;
  m.loft(
    waist,
    torso,
    [
      [-0.17, 0.155, 0.128, suit],
      [-0.09, 0.181, 0.14, suit],
      [-0.048, 0.172, 0.131, gold],
      [-0.042, 0.17, 0.135, cream],
      [0.016, 0.16, 0.121, accent],
      [0.031, 0.159, 0.123, gold],
      [0.114, 0.146, 0.113, suit],
      [0.257, width, 0.143, suit],
      [0.343, width + 0.014, 0.125, suit],
      [0.39, 0.164, 0.099, suit],
      [0.418, 0.072, 0.065, gold],
      [0.422, 0, 0, suit],
    ],
    detail,
  );
  m.segment(
    at(neck, torso, 0, -0.068),
    at(neck, torso, 0, 0.065),
    0.061,
    0.051,
    skin,
  );
  for (const sign of [-1, 1]) {
    const edge = at(waist, torso, 0.097 * sign, 0.395, 0.085);
    m.segment(
      edge,
      at(waist, torso, 0, 0.22, 0.15),
      male ? 0.019 : 0.014,
      male ? 0.03 : 0.017,
      baba ? cream : gold,
    );
    if (azeri)
      for (let k = 0; k < 5; k++)
        m.segment(
          at(waist, torso, sign * (0.07 + k * 0.023), 0.236, 0.145 - k * 0.007),
          at(waist, torso, sign * (0.07 + k * 0.023), 0.306, 0.139 - k * 0.007),
          0.009,
          0.009,
          cream,
          6,
        );
  }
  for (let k = 0; k < 5; k++)
    m.oval(
      at(waist, torso, 0, 0.058 + k * 0.038, 0.125 + k * 0.006),
      torso,
      0.009,
      0.009,
      0.009,
      gold,
      6,
    );
  m.oval(at(waist, torso, 0, -0.011, 0.139), torso, 0.046, 0.042, 0.016, gold);
  m.oval(
    at(waist, torso, 0, -0.011, 0.158),
    torso,
    0.025,
    0.025,
    0.011,
    0x22abb1,
  );
  // Arms swing through independent shoulder, elbow and wrist arcs.
  for (const sign of [-1, 1]) {
    const { upper, fore, front, wrist } = arm(sign);
    const shoulder = at(
      waist,
      torso,
      sign * width,
      0.342,
      sign * shimmy * 0.36,
    );
    const limb = (angle: number, z: number) =>
      new V(sign * sin(angle), -cos(angle), z)
        .normalize()
        .applyQuaternion(torso);
    const elbow = shoulder.clone().addScaledVector(limb(upper, front), 0.306);
    const hand = elbow
      .clone()
      .addScaledVector(limb(fore, front + 0.087), 0.273);
    m.oval(shoulder, torso, 0.083, 0.083, 0.085, shirt, detail);
    m.segment(shoulder, elbow, 0.079, 0.061, shirt);
    m.oval(elbow, torso, 0.063, 0.063, 0.064, shirt, 8);
    const cuff = gulf ? 0.139 : male ? 0.045 : 0.086;
    const sleeve = dir(elbow, hand);
    m.loft(
      elbow,
      sleeve,
      [
        [0, 0.061, 0.061, shirt],
        [0.102, 0.067, 0.07, shirt],
        [0.186, cuff * 0.94, cuff * 0.94, shirt],
        [0.194, cuff, cuff, male ? shirt : gold],
        [0.229, cuff, cuff, baba ? shirt : accent],
        [0.248, cuff, cuff, male ? shirt : gold],
        [0.251, 0.025, 0.025, shirt],
      ],
      detail,
    );
    m.segment(mid(elbow, hand, 0.87), hand, 0.031, 0.028, skin);
    const bearing = fore + wrist;
    const handDir = limb(bearing, front + 0.22);
    const palm = hand.clone().addScaledVector(handDir, 0.053);
    const q = dir(hand, palm);
    m.oval(palm, q, 0.037, 0.064, 0.028, skin, 8);
    m.segment(
      hand,
      mid(hand, palm, 0.36),
      0.034,
      0.036,
      baba ? cream : gold,
      8,
    );
    if (!small)
      for (let i = -1; i < 3; i++)
        m.segment(
          at(palm, q, (i - 0.5) * 0.013, 0.04),
          at(
            palm,
            q,
            (i - 0.5) * 0.02,
            0.102 - 0.012 * Math.abs(i - 0.5),
            0.019 * sin(wrist),
          ),
          0.009,
          0.006,
          skin,
          6,
        );
    if (!small)
      m.segment(
        hand,
        at(palm, q, sign * 0.049, 0.032, 0.016),
        0.015,
        0.011,
        skin,
        6,
      );
    trails.push({ hand: m.project(palm), sign });
    if (!male || (sign === 1 && baba)) {
      const end = at(
        palm,
        axis,
        0.074 * sin(b + sign) + sign * 0.06,
        baba ? -0.225 : gulf ? -0.402 : -0.28,
        -0.061,
      );
      let prev = palm;
      for (let j = 1; j <= 6; j++) {
        const u = j / 6,
          point = mid(palm, end, u).add(
            new V(
              0.07 * sin(b * 1.53 + u * 4) * u,
              0,
              0.05 * cos(u * 4 + b) * u,
            ),
          );
        m.segment(
          prev,
          point,
          0.018 + 0.017 * u,
          0.024 + 0.016 * u,
          j === 6 ? gold : accent,
          6,
        );
        prev = point;
      }
    }
  }
  // Stylised portrait. The hair follows the head with a delayed counter-swing.
  const h = (x: number, y: number, z: number) => at(center, face, x, y, z);
  if (!male)
    for (let k = -2; k <= 2; k++) {
      let start = h(k * 0.041, 0.045, -0.083);
      const len = gulf ? 0.61 : 0.41;
      for (let j = 1; j <= 5; j++) {
        const u = j / 5;
        const tip = h(
          k * 0.042 + (gulf ? 0.32 : 0.11) * sin(0.5 * b - u * 1.4) * u,
          -len * u,
          -0.14 - 0.09 * u,
        );
        m.segment(start, tip, 0.052 - u * 0.014, 0.05 - u * 0.022, hair, 7);
        start = tip;
      }
    }
  m.oval(center, face, 0.115, 0.15, 0.116, skin, detail);
  m.oval(h(0, 0.077, -0.033), face, 0.134, 0.123, 0.137, hair, detail);
  for (const sign of [-1, 1]) {
    m.oval(h(0.109 * sign, -0.014, 0), face, 0.022, 0.033, 0.023, skin, 7);
    const eye = face.clone().multiply(rot(0, sign * 0.31, sign * 0.13));
    m.oval(h(0.046 * sign, -0.013, 0.105), eye, 0.027, 0.01, 0.007, ink, 8);
    m.oval(h(0.044 * sign, -0.012, 0.112), eye, 0.004, 0.004, 0.003, cream, 6);
    m.oval(h(0.047 * sign, 0.013, 0.105), eye, 0.033, 0.006, 0.007, hair, 7);
    if (!male) {
      m.segment(
        h(0.119 * sign, -0.03, 0.01),
        h(0.133 * sign, -0.083, 0.02),
        0.008,
        0.005,
        gold,
        6,
      );
      m.oval(
        h(0.133 * sign, -0.094, 0.022),
        face,
        0.018,
        0.026,
        0.018,
        gold,
        6,
      );
    }
    if (baba)
      m.oval(
        h(0.028 * sign, -0.065, 0.11),
        face.clone().multiply(rot(0, 0, -sign * 0.28)),
        0.04,
        0.014,
        0.01,
        hair,
        8,
      );
  }
  m.oval(h(0, -0.035, 0.113), face, 0.013, 0.021, 0.021, skin, 8);
  m.oval(
    h(0, -0.083, 0.096),
    face,
    0.027,
    0.008,
    0.008,
    male ? 0x793330 : 0xbe263c,
    9,
  );
  if (male) {
    const brim = baba ? 0.19 : 0.132;
    m.loft(
      center,
      face,
      [
        [0.069, 0.118, 0.11, ink],
        [0.08, brim, brim, ink],
        [0.095, brim, brim, ink],
        [0.097, 0.131, 0.136, ink],
        [0.133, 0.13, 0.13, baba ? 0x4e3948 : ink],
        [
          azeri ? 0.268 : 0.204,
          azeri ? 0.148 : 0.116,
          azeri ? 0.142 : 0.117,
          ink,
        ],
        [azeri ? 0.275 : 0.212, 0, 0, ink],
      ],
      detail,
    );
  } else {
    m.loft(
      center,
      face,
      [
        [0.042, 0.13, 0.123, hair],
        [0.057, 0.136, 0.131, gold],
        [0.109, 0.138, 0.132, gulf ? hair : accent],
        [0.122, 0.139, 0.131, gold],
        [0.177, 0.094, 0.088, suit],
        [0.203, 0, 0, accent],
      ],
      detail,
    );
    for (let j = -4; j <= 4; j++) {
      const a = j * 0.282;
      m.oval(
        h(0.138 * sin(a), 0.049 - 0.027 * cos(a), 0.137 * cos(a)),
        face,
        0.013,
        j ? 0.018 : 0.039,
        0.013,
        j ? gold : 0x32e6da,
        6,
      );
    }
  }
  return trails;
}
