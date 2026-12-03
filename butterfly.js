/* The site's hero insect: a winged body with real flight dynamics, not a sprite on a sine.
 *
 * One file flies on both product pages; the canvas's data-palette picks its colours
 * (aham is the blue, monarch the music page's ember) and its parent section is its sky.
 *
 * The wings are a spring lattice driven at the root, integrated at 240 Hz, and the lift they
 * actually produce is what holds the body up. Density and stroke tilt are calibrated once so
 * mean lift equals weight and mean forward force is zero, which lets the creature be steered by
 * a target instead of by a keyframe.
 *
 * That authority is genuinely small: a butterfly crosses a body-length, not a screen. So the
 * physics owns the pose and the short nervous wander, and the lens carries the insect the rest
 * of the way across the hero, easing toward the pointer while it moves and drifting away on its
 * own once it stops.
 *
 * It never takes the page's scroll: the canvas is pointer-transparent and there is no drag or
 * wheel handler here. It stops when the hero leaves the screen or the tab is hidden.
 */
(function () {
  var canvas = document.getElementById('heroFly');
  var stage = canvas && (canvas.closest('.world') || canvas.parentNode);
  if (!canvas || !stage || !canvas.getContext) return;

  var ctx = canvas.getContext('2d', { alpha: true });
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(pointer:fine)').matches;
  var small = Math.min(window.innerWidth, window.innerHeight) < 620;

  var TWO_PI = Math.PI * 2;
  // The lattice is coarse on purpose: it is the wing's bending, not a CAD model of it.
  var SPAN_SEGS = small ? 9 : 13;
  var CHORD_SEGS = small ? 6 : 8;
  var PH_SPAN = small ? 4 : 6;
  var PH_CHORD = 3;
  var NS = small ? 5 : 7;
  var PHYS_DT = 1 / 240;
  var G = 1100;
  var MASS = 1;
  var I_PITCH = 2600, I_YAW = 3000, I_ROLL = 2600;
  var BASE_PITCH = 0.30;

  var PALETTES = {
    aham: {
      dark: {
        iridescenceShift: 46,
        innerLight: [212, 232, 255], midPrimary: [104, 150, 232], midSecondary: [42, 62, 146],
        outerMargin: [8, 12, 28], veinRgb: [6, 10, 26], spotRgb: [236, 246, 255], rimRgb: [150, 190, 255]
      },
      light: {
        iridescenceShift: 34,
        innerLight: [226, 240, 255], midPrimary: [78, 124, 214], midSecondary: [30, 48, 124],
        outerMargin: [22, 28, 54], veinRgb: [16, 22, 46], spotRgb: [244, 250, 255], rimRgb: [70, 104, 180]
      }
    },
    // Nebula Monarch: the music page's own ember ramp, cream at the body out to a near-black
    // wing edge, with the amber the app icon is struck in as the rim light.
    monarch: {
      dark: {
        iridescenceShift: 62,
        innerLight: [255, 238, 206], midPrimary: [246, 199, 154], midSecondary: [142, 75, 52],
        outerMargin: [30, 14, 10], veinRgb: [26, 12, 8], spotRgb: [255, 246, 226], rimRgb: [251, 203, 91]
      },
      light: {
        iridescenceShift: 44,
        innerLight: [255, 231, 194], midPrimary: [236, 166, 106], midSecondary: [176, 96, 60],
        outerMargin: [52, 24, 14], veinRgb: [42, 20, 12], spotRgb: [255, 248, 238], rimRgb: [200, 118, 44]
      }
    }
  };
  var PAL_SET = canvas.dataset.palette === 'monarch' ? PALETTES.monarch : PALETTES.aham;

  var width = 1, height = 1, dpr = 1, fov = 400, span = 120;
  var DISTANCE = 540;
  var camera = { yaw: 0.30, pitch: 0.20 };
  var pointer = { x: 0, y: 0, inside: false, lastMove: -10 };
  var running = false, born = 0;

  function rotZ(p, a) { var c = Math.cos(a), s = Math.sin(a); return { x: p.x * c - p.y * s, y: p.x * s + p.y * c, z: p.z }; }
  function rotX(p, a) { var c = Math.cos(a), s = Math.sin(a); return { x: p.x, y: p.y * c - p.z * s, z: p.y * s + p.z * c }; }
  function rotY(p, a) { var c = Math.cos(a), s = Math.sin(a); return { x: p.x * c + p.z * s, y: p.y, z: -p.x * s + p.z * c }; }
  function rotateEuler(p, pitch, yaw, roll) { return rotY(rotX(rotZ(p, roll), pitch), yaw); }
  function rotateEulerInv(p, pitch, yaw, roll) { return rotZ(rotX(rotY(p, -yaw), -pitch), -roll); }

  var clamp = function (v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; };
  var clampByte = function (v) { return v < 0 ? 0 : v > 255 ? 255 : v | 0; };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var arc = function (v) { return (v < 0 ? -1 : 1) * Math.sqrt(Math.abs(v)); };
  var wrapAngle = function (a) { while (a > Math.PI) a -= TWO_PI; while (a < -Math.PI) a += TWO_PI; return a; };
  var mixRgb = function (c1, c2, t) { return [c1[0] + (c2[0] - c1[0]) * t, c1[1] + (c2[1] - c1[1]) * t, c1[2] + (c2[2] - c1[2]) * t]; };

  var b = {
    pos: { x: 0, y: 0, z: 0 }, vel: { x: 0, y: 0, z: 0 },
    pitch: BASE_PITCH, yaw: 0.2, roll: 0, wx: 0, wy: 0, wz: 0,
    phase: 0, freq: 4.2, freqTarget: 4.2, omega: 4.2 * TWO_PI,
    amp: 1, ampCmd: 1, trim: 1, asym: 0, center: 0.38,
    sweepAmp: 0.42, sweepBias: 0, strokeTilt: -BASE_PITCH,
    glide: 0, glideTarget: 0, glideTimer: 4, follow: 0,
    pitchT: BASE_PITCH, rollT: 0, yawT: 0.2, yawGoal: 0.2, leanI: 0,
    target: { x: 0, y: 0, z: 0 }, vmax: 120, roamX: 120, roamY: 80, roamZ: 66,
    boxX: 140, boxY: 92, boxZ: 102,
    travelX: 0, travelY: 0, travel: { x: 0, y: 0, vx: 0, vy: 0 }, lap: 0.9,
    abd: 0, abdV: 0, Floc: { x: 0, y: 0, z: 0 }, Tloc: { x: 0, y: 0, z: 0 },
    rho: 0.001, cgZ: 0, iX: 0, iZ: 0
  };

  function makeGrid(S, C) {
    var n = (S + 1) * (C + 1) * 3;
    return { S: S, C: C, pos: new Float64Array(n), prev: new Float64Array(n) };
  }

  var WINGS = [{ side: -1, isFore: true }, { side: 1, isFore: true }, { side: -1, isFore: false }, { side: 1, isFore: false }]
    .map(function (cfg) {
      return {
        side: cfg.side, isFore: cfg.isFore,
        flex: new Float64Array(NS), flexV: new Float64Array(NS),
        tw: new Float64Array(NS), twV: new Float64Array(NS),
        elev: 0, elevVel: 0, elevAcc: 0, sweep: 0,
        phys: makeGrid(PH_SPAN, PH_CHORD), render: makeGrid(SPAN_SEGS, CHORD_SEGS)
      };
    });

  function forewing(u, v) {
    var span = 104 * Math.pow(u, 0.94);
    var leadZ = -12 - 58 * Math.sin(u * Math.PI * 0.62) + 14 * Math.pow(u, 3.2);
    var rootTaper = 0.36 + 0.64 * Math.sin(Math.min(1, u * 1.35) * Math.PI * 0.5);
    var tipTaper = Math.pow(Math.max(0.03, 1 - Math.pow(u, 3.6)), 0.48);
    var chord = 68 * rootTaper * tipTaper;
    var scallop = v > 0.2 ? Math.sin(v * Math.PI * 5) * 2.2 * Math.pow(u, 2) : 0;
    return { x: 4 + span + scallop * 0.35, z: leadZ + v * chord + scallop * 0.25 };
  }

  function hindwing(u, v) {
    var span = 76 * Math.pow(u, 0.92);
    var leadZ = 1 + 14 * Math.pow(u, 1.4);
    var rootTaper = 0.42 + 0.58 * Math.sin(Math.min(1, u * 1.4) * Math.PI * 0.5);
    var tipTaper = Math.pow(Math.max(0.04, 1 - Math.pow(u, 3.2)), 0.52);
    var chord = 64 * rootTaper * tipTaper;
    var lobe = Math.sin(u * Math.PI * 3.5 + v * 1.5) * 3.0 * Math.pow(u, 1.5) * v;
    return { x: 3.5 + span * (1 - 0.18 * v) + lobe * 0.3, z: leadZ + v * chord + lobe };
  }

  function bake(f, S, C) {
    var n = (S + 1) * (C + 1);
    var T = { x: new Float64Array(n), z: new Float64Array(n), lz: new Float64Array(n) };
    for (var i = 0; i <= S; i++) {
      for (var j = 0; j <= C; j++) {
        var k = i * (C + 1) + j;
        T.x[k] = f(i / S, j / C).x; T.z[k] = f(i / S, j / C).z; T.lz[k] = f(i / S, 0).z;
      }
    }
    return T;
  }

  var PLAN = {
    render: { fore: bake(forewing, SPAN_SEGS, CHORD_SEGS), hind: bake(hindwing, SPAN_SEGS, CHORD_SEGS) },
    phys: { fore: bake(forewing, PH_SPAN, PH_CHORD), hind: bake(hindwing, PH_SPAN, PH_CHORD) }
  };

  function waveform(ph) {
    var a = -0.22, bb = 0.06, s2 = 2 * ph - 0.25;
    var raw = Math.sin(ph) + a * Math.sin(s2) + bb * Math.sin(3 * ph);
    var d = Math.cos(ph) + 2 * a * Math.cos(s2) + 3 * bb * Math.cos(3 * ph);
    var dd = -Math.sin(ph) - 4 * a * Math.sin(s2) - 9 * bb * Math.sin(3 * ph);
    return { n: raw / 1.2, d: d / 1.2, dd: dd / 1.2 };
  }

  function driveWing(w) {
    var ph = b.phase + (w.isFore ? 0 : -0.35);
    var wf = waveform(ph);
    var sideAmp = 1 + w.side * b.asym;
    var A = (w.isFore ? 0.95 : 0.85) * b.amp * sideAmp;
    var center = b.center + (w.isFore ? 0 : -0.06);
    var om = b.omega;
    w.elev = center + A * wf.n;
    w.elevVel = A * wf.d * om;
    w.elevAcc = A * wf.dd * om * om;
    w.sweep = b.sweepAmp * (w.isFore ? 1 : 0.8) * b.amp * Math.cos(ph - 0.55) + b.sweepBias;
  }

  function updateWingDynamics(w, dt) {
    for (var k = 0; k < NS; k++) {
      var u = k / (NS - 1);
      if (k === 0) { w.flex[0] = 0; w.flexV[0] = 0; }
      else {
        var w0 = 130 - 78 * Math.pow(u, 0.8);
        var K = w0 * w0, C = 2 * 0.34 * w0;
        var acc = -w.elevAcc - K * w.flex[k] - C * w.flexV[k];
        w.flexV[k] += acc * dt;
        w.flex[k] = clamp(w.flex[k] + w.flexV[k] * dt, -0.7, 0.7);
      }
      var localVel = w.elevVel + w.flexV[k];
      var Kt = 26000 - 20500 * u;
      var Ct = 2 * 0.45 * Math.sqrt(Kt);
      var Ta = -4.5 * localVel * Math.abs(localVel) * (0.3 + 0.7 * u);
      var tacc = Ta - Kt * w.tw[k] - Ct * w.twV[k];
      w.twV[k] += tacc * dt;
      w.tw[k] = clamp(w.tw[k] + w.twV[k] * dt, -0.75, 0.75);
    }
  }

  function sampleStations(arr, u) {
    var x = u * (NS - 1);
    var i = Math.min(NS - 2, Math.floor(x));
    var t = x - i;
    return arr[i] * (1 - t) + arr[i + 1] * t;
  }

  function fillGrid(w, g, T) {
    var S = g.S, C = g.C, pos = g.pos;
    var hingeX = 4, hingeZ = w.isFore ? -6 : 2;
    var ct = Math.cos(b.strokeTilt), st = Math.sin(b.strokeTilt);
    var cs = Math.cos(w.sweep), ss = Math.sin(w.sweep);
    var billow = clamp(w.elevVel / 26, -1, 1);

    for (var i = 0; i <= S; i++) {
      var u = i / S;
      var fl = sampleStations(w.flex, u);
      var tw = sampleStations(w.tw, u);
      var ctw = Math.cos(tw), stw = Math.sin(tw);
      var E0 = w.elev + fl;
      var archU = Math.sin(u * Math.PI * 0.85);

      for (var j = 0; j <= C; j++) {
        var v = j / C, k = i * (C + 1) + j;
        var r = T.x[k] - hingeX;
        var c = T.z[k] - T.lz[k];
        var dz = (T.lz[k] - hingeZ) + c * ctw;
        var y = -c * stw;
        y += 5.5 * billow * Math.sin(v * Math.PI) * archU - 1.2 * Math.sin(v * Math.PI) * archU;
        var E = clamp(E0 - 0.011 * Math.pow(v, 1.15) * (w.elevVel + 0.5 * sampleStations(w.flexV, u)), -1.2, 1.62);
        var rs = r * cs + dz * ss;
        var dzs = -r * ss + dz * cs;
        var ce = Math.cos(E), se = Math.sin(E);
        var rx = rs * ce + y * se;
        var yy = -rs * se + y * ce;
        var y2 = yy * ct - dzs * st;
        var z2 = yy * st + dzs * ct;
        var idx = k * 3;
        pos[idx] = w.side * (hingeX + rx);
        pos[idx + 1] = y2;
        pos[idx + 2] = hingeZ + z2;
      }
    }
  }

  function computeAero(dt) {
    var vb = rotateEulerInv(b.vel, b.pitch, b.yaw, b.roll);
    var wx = b.wx, wy = b.wy, wz = b.wz, rho = b.rho, cgZ = b.cgZ;
    var Fx = 0, Fy = 0, Fz = 0, Tx = 0, Ty = 0, Tz = 0;

    for (var wi = 0; wi < WINGS.length; wi++) {
      var w = WINGS[wi], g = w.phys, S = g.S, C = g.C, P = g.pos, Q = g.prev;
      var inv = 1 / dt;
      for (var i = 0; i < S; i++) {
        for (var j = 0; j < C; j++) {
          var a = (i * (C + 1) + j) * 3;
          var bb = ((i + 1) * (C + 1) + j) * 3;
          var cc = ((i + 1) * (C + 1) + j + 1) * 3;
          var d = (i * (C + 1) + j + 1) * 3;
          var cx = (P[a] + P[bb] + P[cc] + P[d]) * 0.25;
          var cy = (P[a + 1] + P[bb + 1] + P[cc + 1] + P[d + 1]) * 0.25;
          var cz = (P[a + 2] + P[bb + 2] + P[cc + 2] + P[d + 2]) * 0.25;
          var px = (Q[a] + Q[bb] + Q[cc] + Q[d]) * 0.25;
          var py = (Q[a + 1] + Q[bb + 1] + Q[cc + 1] + Q[d + 1]) * 0.25;
          var pz = (Q[a + 2] + Q[bb + 2] + Q[cc + 2] + Q[d + 2]) * 0.25;
          var ax = P[cc] - P[a], ay = P[cc + 1] - P[a + 1], az = P[cc + 2] - P[a + 2];
          var bx = P[d] - P[bb], by = P[d + 1] - P[bb + 1], bz = P[d + 2] - P[bb + 2];
          var nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
          var nl = Math.sqrt(nx * nx + ny * ny + nz * nz);
          if (nl < 1e-6) continue;
          var area = nl * 0.5;
          nx /= nl; ny /= nl; nz /= nl;
          var rz = cz - cgZ;
          var vx = (cx - px) * inv + vb.x + (wy * rz - wz * cy);
          var vy = (cy - py) * inv + vb.y + (wz * cx - wx * rz);
          var vz = (cz - pz) * inv + vb.z + (wx * cy - wy * cx);
          var vn = vx * nx + vy * ny + vz * nz;
          var f = -0.5 * rho * area * vn * Math.abs(vn);
          var fx = f * nx, fy = f * ny, fz = f * nz;
          Fx += fx; Fy += fy; Fz += fz;
          Tx += cy * fz - cz * fy; Ty += cz * fx - cx * fz; Tz += cx * fy - cy * fx;
        }
      }
    }
    b.Floc.x = Fx; b.Floc.y = Fy; b.Floc.z = Fz;
    b.Tloc.x = Tx; b.Tloc.y = Ty; b.Tloc.z = Tz;
  }

  /** The hero has edges. The insect feels them as a slope it turns against, not a wall it hits. */
  function wall(pos, limit) {
    var over = Math.abs(pos) - limit * 0.7;
    return over > 0 ? (pos < 0 ? over : -over) * 2.4 : 0;
  }

  function control() {
    var t = b.target, p = b.pos, v = b.vel;
    var edged = Math.abs(p.x) > b.boxX * 0.7 || Math.abs(p.z) > b.boxZ * 0.7;
    if (edged) { b.iX *= 0.93; b.iZ *= 0.93; }
    else {
      var iCap = b.vmax * 0.3;
      b.iX = clamp(b.iX + (t.x - p.x) * 0.25 * PHYS_DT, -iCap, iCap);
      b.iZ = clamp(b.iZ + (t.z - p.z) * 0.25 * PHYS_DT, -iCap, iCap);
    }
    var vdx = clamp((t.x - p.x) * 0.9 + b.iX + wall(p.x, b.boxX), -b.vmax, b.vmax);
    var vdy = clamp((t.y - p.y) * 1.1 + wall(p.y, b.boxY), -b.vmax * 0.8, b.vmax * 0.8);
    var vdz = clamp((t.z - p.z) * 0.9 + b.iZ + wall(p.z, b.boxZ), -b.vmax, b.vmax);
    var adx = (vdx - v.x) * 2.2, ady = (vdy - v.y) * 2.6, adz = (vdz - v.z) * 2.2;

    var upNeed = -ady / G;
    b.upNeed = upNeed;
    if (b.glide < 0.2) b.trim = clamp(b.trim + clamp(upNeed, -1, 1) * 0.5 * PHYS_DT, 0.4, 1.3);
    b.ampCmd = clamp(b.trim + 0.5 * upNeed, 0.3, 1.4);

    b.yawGoal = 0.2 + Math.sin(born * 0.5) * 0.28;
    var dYaw = wrapAngle(b.yawGoal - b.yawT);
    b.yawT = wrapAngle(b.yawT + clamp(dYaw, -1.6 * PHYS_DT, 1.6 * PHYS_DT));

    var sy = Math.sin(b.yaw), cy = Math.cos(b.yaw);
    var fx = -sy, fz = -cy, rx = cy, rz = -sy;
    var aF = adx * fx + adz * fz;
    var aL = adx * rx + adz * rz;
    var vF = v.x * fx + v.z * fz;
    var vdF = vdx * fx + vdz * fz;
    b.leanI = clamp(b.leanI + 1.5 * (vdF - vF) / G * PHYS_DT, -0.35, 0.35);
    b.pitchT = BASE_PITCH + clamp(aF / G, -0.32, 0.52) + b.leanI;
    b.rollT = clamp(aL / G, -0.72, 0.72) + clamp(-0.18 * b.wy, -0.3, 0.3);
    b.asym = -clamp(b.rollT * 0.16, -0.19, 0.19);
  }

  function integrate(dt) {
    var F = b.Floc;
    var T = { x: b.Tloc.x + b.cgZ * F.y, y: b.Tloc.y - b.cgZ * F.x, z: b.Tloc.z };
    var Fw = rotateEuler(F, b.pitch, b.yaw, b.roll);
    var updraft = b.glide * 0.8 * G;
    b.vel.x += (Fw.x / MASS - 0.4 * b.vel.x) * dt;
    b.vel.y += (Fw.y / MASS + G - updraft - 0.4 * b.vel.y) * dt;
    b.vel.z += (Fw.z / MASS - 0.4 * b.vel.z) * dt;
    b.pos.x += b.vel.x * dt; b.pos.y += b.vel.y * dt; b.pos.z += b.vel.z * dt;

    var aX = T.x / I_PITCH - 90 * (b.pitch - b.pitchT) - 9 * b.wx;
    var aY = T.y / I_YAW - 40 * wrapAngle(b.yaw - b.yawT) - 7 * b.wy;
    var aZ = T.z / I_ROLL - 120 * (b.roll - b.rollT) - 12 * b.wz;
    b.wx += aX * dt; b.wy += aY * dt; b.wz += aZ * dt;
    b.pitch += b.wx * dt; b.yaw += b.wy * dt; b.roll += b.wz * dt;
    b.yaw = wrapAngle(b.yaw);
    b.pitch = clamp(b.pitch, -0.9, 1.1);
    b.roll = clamp(b.roll, -0.9, 0.9);
    b.abdV += (-55 * b.abd - 9 * b.abdV - 1.1 * aX) * dt;
    b.abd = clamp(b.abd + b.abdV * dt, -0.5, 0.5);

    var sane = isFinite(b.pos.x + b.pos.y + b.pos.z + b.vel.x + b.vel.y + b.vel.z + b.pitch + b.roll + b.yaw);
    if (!sane || Math.abs(b.pos.x) > b.boxX || Math.abs(b.pos.y) > b.boxY || Math.abs(b.pos.z) > b.boxZ) settle();
  }

  function settle() {
    b.pos.x = b.pos.y = b.pos.z = 0;
    b.vel.x = b.vel.y = b.vel.z = 0;
    b.wx = b.wy = b.wz = 0;
    b.pitch = BASE_PITCH; b.roll = 0; b.trim = 1; b.leanI = 0; b.iX = 0; b.iZ = 0;
  }

  function step(dt, frozen) {
    if (!frozen) control();
    b.glide += (b.glideTarget - b.glide) * Math.min(1, dt * 3);
    b.freq += (b.freqTarget * (1 + 0.35 * clamp(b.upNeed || 0, 0, 1)) - b.freq) * Math.min(1, dt * 3.5);
    b.omega = b.freq * TWO_PI;
    b.phase += b.omega * dt;
    b.center = 0.38 + 0.2 * b.glide;
    b.amp = lerp(b.ampCmd, 0.5, b.glide);
    for (var i = 0; i < WINGS.length; i++) {
      var w = WINGS[i];
      driveWing(w);
      updateWingDynamics(w, dt);
      w.phys.prev.set(w.phys.pos);
      fillGrid(w, w.phys, w.isFore ? PLAN.phys.fore : PLAN.phys.hind);
    }
    computeAero(dt);
    if (!frozen) integrate(dt);
  }

  function meanLift(periods) {
    b.vel.x = b.vel.y = b.vel.z = 0; b.wx = b.wy = b.wz = 0;
    var per = Math.ceil(1 / b.freq / PHYS_DT);
    var s;
    for (s = 0; s < per * 2; s++) step(PHYS_DT, true);
    var sum = 0, n = per * periods;
    for (s = 0; s < n; s++) { step(PHYS_DT, true); sum += -b.Floc.y; }
    return sum / n;
  }

  /** Density and stroke tilt are solved, not guessed: the wings must carry exactly this body. */
  function calibrate() {
    var save = { amp: b.ampCmd, glide: b.glide, pitch: b.pitch, yaw: b.yaw, roll: b.roll, freq: b.freq };
    b.rho = 1; b.ampCmd = 1; b.amp = 1; b.glide = 0; b.glideTarget = 0;
    b.pitch = BASE_PITCH; b.roll = 0; b.yaw = 0; b.asym = 0;
    b.freq = b.freqTarget = 4.2; b.sweepBias = 0.5; b.strokeTilt = -0.6; b.cgZ = 0;
    for (var it = 0; it < 14; it++) {
      var lift = Math.max(1e-9, meanLift(2));
      // Solved for a level hover: a residual forward force would read as a permanent dive
      // through the lens once the wander targets are scaled up to a whole hero.
      b.strokeTilt = clamp(b.strokeTilt - 0.35 * (b.Floc.z / -lift), -1.6, 0.2);
    }
    var mean = meanLift(3);
    b.rho = mean > 1e-6 ? (G * MASS) / mean : 1e-9;
    b.cgZ = clamp(-b.Tloc.x / mean, -70, 70);
    b.ampCmd = save.amp; b.glide = save.glide; b.pitch = save.pitch;
    b.yaw = save.yaw; b.roll = save.roll; b.freq = save.freq;
    settle();
  }

  /** The wings own a body-length of honest wander. The lens carries the insect across the hero. */
  function bounds() {
    b.roamX = 46; b.roamY = 27; b.roamZ = 30; b.vmax = 112;
    b.boxX = b.roamX * 3; b.boxY = b.roamY * 3.4; b.boxZ = b.roamZ * 3.4;
    b.travelX = Math.max(0, width * 0.5 - span * 0.52);
    b.travelY = Math.max(0, height * 0.52 - span * 0.62);
  }

  function behaviour(dt) {
    var t = born;
    b.target.x = Math.sin(t * 0.23) * b.roamX + Math.sin(t * 0.61) * b.roamX * 0.22;
    b.target.y = Math.sin(t * 0.37) * b.roamY - b.roamY * 0.15;
    b.target.z = Math.cos(t * 0.19) * b.roamZ;

    // The cursor is an offer, not a rail: the flight leans into it while it moves, then lets go.
    var near = fine && pointer.inside && t - pointer.lastMove < 3.4;
    b.follow = clamp(b.follow + (near ? dt * 1.05 : -dt * 0.4), 0, 1);
    var w = b.follow * b.follow * (3 - 2 * b.follow);
    // A closed racetrack around the words, not a Lissajous blob: the superellipse parks the insect
    // out at the sides of the hero and whips it past the headline, so it never settles on the copy.
    // The lap rate breathes so the loop reads as wandering, not patrolling.
    b.lap += dt * (0.052 + 0.028 * Math.sin(t * 0.041 + 1.3));
    var lc = Math.cos(b.lap), ls = Math.sin(b.lap);
    var idleX = arc(lc) + Math.sin(b.lap * 2.7 + 0.7) * 0.055;
    var idleY = -arc(ls) + Math.sin(b.lap * 1.9 + 1.9) * 0.055;
    var tx = lerp(idleX * b.travelX, (pointer.x - width * 0.5) * 0.9, w);
    var ty = lerp(idleY * b.travelY, (pointer.y - height * 0.45) * 0.9, w);
    var px = b.travel.x, py = b.travel.y;
    b.travel.x += (tx - b.travel.x) * Math.min(1, dt * 1.3);
    b.travel.y += (ty - b.travel.y) * Math.min(1, dt * 1.3);
    b.travel.vx = (b.travel.x - px) / dt;
    b.travel.vy = (b.travel.y - py) / dt;
    camera.yaw = 0.30 + clamp(b.travel.vx * 0.00035, -0.14, 0.14);
    camera.pitch = 0.20 - clamp(b.travel.vy * 0.00035, -0.11, 0.11);

    b.glideTimer -= dt;
    if (b.glideTimer <= 0) {
      if (b.glideTarget < 0.5) {
        if (b.pos.y <= b.target.y - 10 && b.vel.y < 20) { b.glideTarget = 1; b.glideTimer = 0.7 + Math.random() * 0.7; }
        else b.glideTimer = 0.5;
      } else { b.glideTarget = 0; b.glideTimer = 2.8 + Math.random() * 3.2; }
    }
    if (b.glideTarget > 0.5 && (b.vel.y > 55 || b.pos.y > b.target.y + 40)) {
      b.glideTarget = 0; b.glideTimer = 2.5 + Math.random() * 2.5;
    }
    b.freqTarget = b.glideTarget > 0.5 ? 2.4 : 4.2;
  }

  function worldToCamera(pt) {
    var cy = Math.cos(-camera.yaw), sy = Math.sin(-camera.yaw);
    var x1 = pt.x * cy + pt.z * sy;
    var z1 = -pt.x * sy + pt.z * cy;
    var cx = Math.cos(-camera.pitch), sx = Math.sin(-camera.pitch);
    var y2 = pt.y * cx - z1 * sx;
    var z2 = pt.y * sx + z1 * cx;
    return { x: x1, y: y2, z: z2 + DISTANCE };
  }

  function project(cam) {
    var scale = fov / Math.max(90, cam.z);
    return {
      x: width * 0.5 + b.travel.x + cam.x * scale,
      y: height * 0.5 + b.travel.y + cam.y * scale,
      z: cam.z, scale: scale
    };
  }

  function shade(uMid, vMid, isFore, n, pal) {
    var lx = -0.35, ly = -0.78, lz = -0.52;
    var front = Math.max(0, n.x * lx + n.y * ly + n.z * lz);
    var back = Math.max(0, -(n.x * lx + n.y * ly + n.z * lz)) * 0.58;
    var nDotV = Math.abs(n.z);
    var hx = lx, hy = ly, hz = lz - 1;
    var hl = Math.sqrt(hx * hx + hy * hy + hz * hz) || 1;
    var nDotH = Math.abs((n.x * hx + n.y * hy + n.z * hz) / hl);
    var spec = Math.pow(nDotH, 14) * 0.72;

    var radial = Math.min(1, uMid * 0.88 + Math.abs(vMid - 0.35) * 0.24);
    var rgb;
    if (radial < 0.35) rgb = mixRgb(pal.innerLight, pal.midPrimary, radial / 0.35);
    else if (radial < 0.80) rgb = mixRgb(pal.midPrimary, pal.midSecondary, (radial - 0.35) / 0.45);
    else rgb = mixRgb(pal.midSecondary, pal.outerMargin, (radial - 0.80) / 0.20);

    var irid = Math.pow(1 - nDotV, 1.35) * (1 - radial * 0.55);
    rgb[0] += irid * pal.iridescenceShift * 0.9;
    rgb[1] += irid * pal.iridescenceShift * 0.55;
    rgb[2] += irid * 48;

    var veins = isFore ? [0.04, 0.20, 0.36, 0.52, 0.68, 0.84, 0.96] : [0.06, 0.24, 0.44, 0.64, 0.82, 0.96];
    var mask = 0;
    for (var i = 0; i < veins.length; i++) {
      var dist = Math.abs(vMid - veins[i]);
      var w2 = 0.022 + (1 - uMid) * 0.012;
      if (dist < w2) mask = Math.max(mask, 1 - dist / w2);
    }
    if (Math.abs(uMid - 0.44) < 0.024 && vMid > 0.16 && vMid < 0.56) mask = Math.max(mask, 0.85);

    var spot = 0;
    if (uMid > 0.84 && uMid < 0.95) {
      var wave = Math.sin(vMid * Math.PI * 6);
      if (wave > 0.62) spot = (wave - 0.62) / 0.38;
    }

    var gain = 0.44 + front * 0.72 + back;
    rgb[0] *= gain; rgb[1] *= gain; rgb[2] *= gain;
    if (mask > 0) rgb = mixRgb(rgb, pal.veinRgb, mask * 0.82);
    if (spot > 0) rgb = mixRgb(rgb, pal.spotRgb, spot * 0.92);
    rgb[0] += spec * 210; rgb[1] += spec * 230; rgb[2] += spec * 255;
    return 'rgb(' + clampByte(rgb[0]) + ',' + clampByte(rgb[1]) + ',' + clampByte(rgb[2]) + ')';
  }

  function draw() {
    var pal = PAL_SET[document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'];
    var ex = rotateEuler({ x: 1, y: 0, z: 0 }, b.pitch, b.yaw, b.roll);
    var ey = rotateEuler({ x: 0, y: 1, z: 0 }, b.pitch, b.yaw, b.roll);
    var ez = rotateEuler({ x: 0, y: 0, z: 1 }, b.pitch, b.yaw, b.roll);

    function place(lx, ly, lz) {
      var world = {
        x: b.pos.x + ex.x * lx + ey.x * ly + ez.x * (lz - b.cgZ),
        y: b.pos.y + ex.y * lx + ey.y * ly + ez.y * (lz - b.cgZ),
        z: b.pos.z + ex.z * lx + ey.z * ly + ez.z * (lz - b.cgZ)
      };
      var cam = worldToCamera(world);
      return { cam: cam, screen: project(cam) };
    }

    var items = [];
    for (var wi = 0; wi < WINGS.length; wi++) {
      var w = WINGS[wi];
      var g = w.render;
      fillGrid(w, g, w.isFore ? PLAN.render.fore : PLAN.render.hind);
      var S = g.S, C = g.C, P = g.pos;
      var verts = [];
      for (var i = 0; i <= S; i++) {
        for (var j = 0; j <= C; j++) {
          var k = i * (C + 1) + j;
          var pt = place(P[k * 3], P[k * 3 + 1], P[k * 3 + 2]);
          pt.u = i / S; pt.v = j / C;
          verts[k] = pt;
        }
      }
      for (i = 0; i < S; i++) {
        for (j = 0; j < C; j++) {
          var p00 = verts[i * (C + 1) + j], p10 = verts[(i + 1) * (C + 1) + j];
          var p11 = verts[(i + 1) * (C + 1) + j + 1], p01 = verts[i * (C + 1) + j + 1];
          var ax = p11.cam.x - p00.cam.x, ay = p11.cam.y - p00.cam.y, az = p11.cam.z - p00.cam.z;
          var bx = p01.cam.x - p10.cam.x, by = p01.cam.y - p10.cam.y, bz = p01.cam.z - p10.cam.z;
          var nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
          var nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
          items.push({
            type: 'quad', depth: (p00.cam.z + p10.cam.z + p11.cam.z + p01.cam.z) * 0.25,
            p0: p00.screen, p1: p10.screen, p2: p11.screen, p3: p01.screen,
            fill: shade((p00.u + p10.u) * 0.5, (p00.v + p01.v) * 0.5, w.isFore, { x: nx / nl, y: ny / nl, z: nz / nl }, pal),
            outer: i === S - 1 || j === C - 1
          });
        }
      }
    }

    var abdY = function (lz) { return b.abd * (lz - 6) * 0.9; };
    var nodes = [
      { lx: 0, ly: -1.4, lz: -21, r: 4.5, kind: 'head' },
      { lx: 0, ly: -0.6, lz: -13, r: 5.8, kind: 'thorax' },
      { lx: 0, ly: 0.0, lz: -3, r: 6.4, kind: 'thorax' },
      { lx: 0, ly: 0.6, lz: 7, r: 5.4, kind: 'thorax' },
      { lx: 0, ly: 1.8 + abdY(18), lz: 18, r: 4.6, kind: 'abdomen' },
      { lx: 0, ly: 3.2 + abdY(29), lz: 29, r: 4.8, kind: 'abdomen' },
      { lx: 0, ly: 4.6 + abdY(40), lz: 40, r: 3.7, kind: 'abdomen' },
      { lx: 0, ly: 5.8 + abdY(49), lz: 49, r: 1.9, kind: 'abdomen' }
    ].map(function (n) { return { r: n.r, kind: n.kind, at: place(n.lx, n.ly, n.lz) }; });

    for (var s = 0; s < nodes.length - 1; s++) {
      items.push({
        type: 'body', depth: (nodes[s].at.cam.z + nodes[s + 1].at.cam.z) * 0.5,
        a: nodes[s].at.screen, c: nodes[s + 1].at.screen, index: s, kind: nodes[s + 1].kind
      });
    }
    var head = nodes[0];
    items.push({
      type: 'head', depth: head.at.cam.z, at: head.at.screen, r: 4.6 * head.at.screen.scale,
      eyeL: place(-3.6, -1.8, -22).screen, eyeR: place(3.6, -1.8, -22).screen
    });

    for (var sideI = 0; sideI < 2; sideI++) {
      var side = sideI ? 1 : -1;
      for (var leg = 0; leg < 3; leg++) {
        var zBase = -8 + leg * 6;
        var l0 = place(side * 2.5, 3.5, zBase), l1 = place(side * 5.2, 9.5, zBase + 3), l2 = place(side * 3.8, 13.5, zBase + 8);
        items.push({
          type: 'curve', depth: l1.cam.z, p0: l0.screen, p1: l1.screen, p2: l2.screen,
          width: Math.max(0.7, 1.1 * l1.screen.scale), color: 'rgba(190,205,235,.5)', tip: false
        });
      }
      var sway = clamp(b.wx * 0.9, -2.5, 2.5) + Math.sin(born * 1.7 + side) * 0.6;
      var a0 = place(side * 1.8, -2.5, -22), a1 = place(side * 9.5, -13.5 + sway, -35), a2 = place(side * 15.8, -21 + sway * 1.4, -45);
      items.push({
        type: 'curve', depth: a1.cam.z, p0: a0.screen, p1: a1.screen, p2: a2.screen,
        width: Math.max(0.85, 1.25 * a0.screen.scale), color: 'rgba(226,236,252,.72)', tip: true
      });
    }

    items.sort(function (m, n) { return n.depth - m.depth; });

    ctx.clearRect(0, 0, width, height);

    // The glow is the only thing that says "dreamy", so it stays behind every other stroke.
    var core = nodes[2].at.screen;
    var aura = ctx.createRadialGradient(core.x, core.y, 2, core.x, core.y, 74 * core.scale);
    aura.addColorStop(0, 'rgba(' + pal.rimRgb.join(',') + ',.22)');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = aura;
    ctx.beginPath(); ctx.arc(core.x, core.y, 74 * core.scale, 0, TWO_PI); ctx.fill();
    ctx.restore();

    var rim = 'rgba(' + pal.rimRgb.join(',') + ',.42)';
    var spot = 'rgb(' + pal.spotRgb.join(',') + ')';
    for (var q = 0; q < items.length; q++) {
      var it = items[q];
      if (it.type === 'quad') {
        ctx.fillStyle = it.fill; ctx.strokeStyle = it.fill; ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.moveTo(it.p0.x, it.p0.y); ctx.lineTo(it.p1.x, it.p1.y);
        ctx.lineTo(it.p2.x, it.p2.y); ctx.lineTo(it.p3.x, it.p3.y);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        if (it.outer) {
          ctx.strokeStyle = rim; ctx.lineWidth = 1.05;
          ctx.beginPath(); ctx.moveTo(it.p1.x, it.p1.y); ctx.lineTo(it.p2.x, it.p2.y); ctx.stroke();
        }
      } else if (it.type === 'body') {
        ctx.strokeStyle = it.kind === 'thorax' ? '#0A0E1A' : (it.index % 2 ? '#141A2E' : '#0B1020');
        ctx.lineCap = 'round';
        ctx.lineWidth = (it.a.scale + it.c.scale) * 3.2;
        ctx.beginPath(); ctx.moveTo(it.a.x, it.a.y); ctx.lineTo(it.c.x, it.c.y); ctx.stroke();
      } else if (it.type === 'head') {
        ctx.fillStyle = '#0A0E1A';
        ctx.beginPath(); ctx.arc(it.at.x, it.at.y, it.r, 0, TWO_PI); ctx.fill();
        ctx.fillStyle = spot;
        ctx.beginPath();
        ctx.arc(it.eyeL.x, it.eyeL.y, it.r * 0.42, 0, TWO_PI);
        ctx.arc(it.eyeR.x, it.eyeR.y, it.r * 0.42, 0, TWO_PI);
        ctx.fill();
      } else {
        ctx.strokeStyle = it.color; ctx.lineWidth = it.width; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(it.p0.x, it.p0.y);
        ctx.quadraticCurveTo(it.p1.x, it.p1.y, it.p2.x, it.p2.y); ctx.stroke();
        if (it.tip) {
          ctx.fillStyle = spot;
          ctx.beginPath(); ctx.arc(it.p2.x, it.p2.y, it.width * 1.45, 0, TWO_PI); ctx.fill();
        }
      }
    }
  }

  function resize() {
    var box = stage.getBoundingClientRect();
    width = Math.max(1, Math.round(box.width));
    height = Math.max(1, Math.round(box.height));
    dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    // fov is what makes the insect this big: 208 is the wingspan in world units.
    span = clamp(Math.min(width, height) * 0.30, 92, 178);
    fov = (span / 208) * DISTANCE;
    bounds();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  var acc = { t: 0 }, last = 0;

  function frame(ts) {
    if (!running) return;
    requestAnimationFrame(frame);
    if (!last) last = ts;
    var dt = Math.min(0.05, Math.max(0.001, (ts - last) / 1000));
    last = ts;
    born += dt;
    behaviour(dt);
    acc.t += dt;
    var n = 0;
    while (acc.t >= PHYS_DT && n < 12) { step(PHYS_DT, false); acc.t -= PHYS_DT; n++; }
    if (n === 12) acc.t = 0;
    draw();
  }

  function start() {
    if (reduce || running) return;
    running = true; last = 0;
    requestAnimationFrame(frame);
  }

  function stop() { running = false; }

  function oneFrame() {
    // Reduced motion still gets the creature, just held mid-glide instead of beating.
    for (var i = 0; i < 240; i++) step(PHYS_DT, false);
    draw();
  }

  /** Calibrating and warming the wings costs a frame or two, so it waits for the hero to matter. */
  var armed = false;
  function arm() {
    if (armed) return;
    armed = true;
    resize();
    calibrate();
    for (var warm = 0; warm < 240 * 2; warm++) step(PHYS_DT, false);
    settle();
  }

  function show() {
    arm();
    if (reduce) oneFrame(); else start();
  }

  var visible = true;

  document.addEventListener('visibilitychange', function () {
    (visible && !document.hidden) ? show() : stop();
  });

  if (window.IntersectionObserver) {
    new window.IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      (visible && !document.hidden) ? show() : stop();
    }, { rootMargin: '160px' }).observe(stage);
  } else {
    show();
  }

  window.addEventListener('resize', function () {
    if (!armed) return;
    resize();
    if (reduce) oneFrame();
  });

  if (fine) {
    stage.addEventListener('pointermove', function (e) {
      var box = stage.getBoundingClientRect();
      pointer.x = e.clientX - box.left;
      pointer.y = e.clientY - box.top;
      pointer.inside = true;
      pointer.lastMove = born;
    });
    stage.addEventListener('pointerleave', function () { pointer.inside = false; });
  }
})();
