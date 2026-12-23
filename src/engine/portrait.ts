// @ts-nocheck
import rig from './couple-rig.json'
import walk from './couple-walk.json'

// The Painted Garden · the couple · 23 December 2026
//
// One WebGL drawing of the approved artwork (couple-rig.webp).
// Bodies are fine meshes over whole, armless garment layers. Each arm is a
// single continuous surface from shoulder to fingertips, so it cannot come
// apart: it was unrolled from the paintings and is wrapped back around a
// shoulder, elbow, wrist, knuckle and fingertip that move in three dimensions.
// Several painted views of the same arm share that surface, which lets the
// forearm and palm turn over instead of fading from one picture to the next.
// The faces are never bent: they are moved and evenly scaled, nothing else.
//
// Units: a 459-unit square. +x right, +y down, +z towards the guest.
// createPortrait(canvas, atlas, still) returns render(action, progress, seconds).
export function createPortrait(canvas, atlas, still) {
  'use strict';
  const RIG = rig, DUR = durations;
  const SIZE = 459, FOCAL = 1320, HORIZON = 145, CX = 229, ROWS = 28;
  const {sin, cos, PI, hypot, atan2, sqrt, min, max, abs, exp, floor, ceil, round, pow, acos} = Math;
  const RAD = PI / 180;
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const scaleAt = z => FOCAL / (FOCAL - z);

  // ---------------------------------------------------------------- timing
  // Minimum-jerk travel: velocity and acceleration both start and end at zero.
  const jerk = (t, t0, d) => { const u = clamp((t - t0) / d, 0, 1); return u * u * u * (10 + u * (6 * u - 15)); };
  const pulse = (t, at, w) => exp(-((t - at) / w) * ((t - at) / w));
  // A damped spring that follows a movement a moment late and settles. It is
  // evaluated from the movement itself, so any instant can be drawn directly.
  const kernels = new Map();
  function follow(fn, t, hz, zeta) {
    const id = hz + '/' + zeta;
    let k = kernels.get(id);
    if (!k) {
      const w = 2 * PI * hz, d = w * sqrt(1 - zeta * zeta), n = 26, step = 4.4 / (zeta * w) / n;
      k = {at: [], w: []};
      let sum = 0;
      for (let i = 0; i < n; i++) { const s = (i + .5) * step, h = exp(-zeta * w * s) * sin(d * s); k.at.push(s); k.w.push(h); sum += h; }
      k.w = k.w.map(v => v / sum); kernels.set(id, k);
    }
    let y = 0;
    for (let i = 0; i < k.at.length; i++) y += k.w[i] * fn(t - k.at[i]);
    return y;
  }
  // The same, arranged to be exactly home when the action ends.
  const settled = (fn, t, end, hz, zeta) => { const y = follow(fn, t, hz, zeta); return y - (follow(fn, end, hz, zeta) - fn(end)) * smooth(end - .5, end, t); };

  // ---------------------------------------------------------------- walk
  // Two recordings of a person walking slowly to a stop (CMU motion capture,
  // clips 16_34 for him and 16_33 for her), scaled to the painted legs. Hips,
  // neck, head, arms, heel, ball and toe all come from the recording. A foot
  // holds one place on the terrace from heel strike until its toe leaves.
  const GAIT = walk, WALK = DUR.walk / 1000, SOFT = .30;
  const into = t => t < SOFT ? t * t / (2 * SOFT) : t - SOFT / 2; // eases into the first step
  function gait(who, k, T) {
    const a = GAIT[who][k], f = into(T) * GAIT.fps, n = a.length - 1;
    // The source recording ends five samples before the transition to
    // idle. Ease its last hundredths of a unit into the neutral pose.
    if (f >= n) return a[n] * (1-smooth(n,into(WALK)*GAIT.fps,f)) / 100;
    const i = floor(f), u = f - i, p1 = a[i], p2 = a[i + 1], p0 = i ? a[i - 1] : 2 * p1 - p2, p3 = i + 2 <= n ? a[i + 2] : p2;
    return (p1 + .5 * u * (p2 - p0 + u * (2 * p0 - 5 * p1 + 4 * p2 - p3 + u * (3 * (p1 - p2) + p3 - p0)))) / 100;
  }
  const STAND = {x: 0, y: 0, z: 0, pitch: 0, held: true};
  function foot(who, side, T) {
    const k = c => gait(who, 'f' + side + c, T), i = min(GAIT[who]['f' + side + 'c'].length - 1, round(into(T) * GAIT.fps));
    return {x: k('x'), y: max(0, k('y')), z: k('z'), pitch: (p => p > 0 ? .88 * p : p)(k('p')) * RAD, held: !!GAIT[who]['f' + side + 'c'][i]};
  }

  // ---------------------------------------------------------------- idle
  // Breathing with a shorter inhale and a drifting period; slow shifts of
  // weight that never line up between the two of them.
  function breath(sec, who) {
    let p = sec / (who === 'b' ? 3.9 : 4.6) + (who === 'b' ? .37 : 0) + .24 * sin(2 * PI * sec / 23 + (who === 'b' ? 2 : 0));
    p -= floor(p);
    return .5 - .5 * cos(2 * PI * (p < .42 ? p / .84 : .5 + (p - .42) / 1.16));
  }
  // Standing people sway from the ankles, all of a piece: least at the hips, most at the head.
  const drift = (sec, who) => who === 'b' ? .75 * sin(2 * PI * sec / 8.3 + 2.1) + .40 * sin(2 * PI * sec / 4.7 + 3.6) : .85 * sin(2 * PI * sec / 9.7) + .42 * sin(2 * PI * sec / 5.3 + .6);

  // ---------------------------------------------------------------- gestures
  const BLESS = DUR.bless / 1000, FLOWERS = DUR.flowers / 1000;
  const LATE = .19; // she opens her hand first; he answers a moment later
  // Spread the arc across a longer portion of the lift. That limits the
  // peak angular speed as the bent forearm swings through front view.
  function unfurl(t) {
    const x=2*clamp((t-.11)/1.08,0,1)-1;
    return jerk(.5+.5*x*(.853+.147*x*x),0,1);
  }
  const act = {
    // She casts first. The elbow softens through the follow-through, well
    // before the upper arm comes back. He takes a little longer to unfold.
    open: (t, d) => unfurl(t-d) - .115 * jerk(t-d, 1.40, 1.14) - .885 * jerk(t-d, 2.02, 1.63),
    toss: (t, d) => pulse(t-d, 1.325, .225) - .33*pulse(t-d, .965, .17) - .085*pulse(t-d, 1.86, .37),
    gather: t => jerk(t, .17, .93) - jerk(t, 2.42, 1.13),
    grip: t => jerk(t, .75, .63) - jerk(t, 2.14, .94),
    // Namaste: rise, meet, press, part, lower.
    rise: (t, d) => jerk(t - d, .07, 1.11) - jerk(t - d, 2.34, 1.16),
    meet: (t, d) => jerk(t - d, .86, .36) - jerk(t - d, 2.12, .40),
    press: (t, d) => jerk(t - d, 1.03, .54) - jerk(t - d, 1.63, .69)
  };

  // ---------------------------------------------------------------- body
  // Hips and neck are placed; the back is the line between them and the head
  // rides on the neck. Nothing trails behind on a spring.
  const TORSO = {g: {x: 164.5, hip: 258, neck: 158, half: 42, deep: 25, crown: 62}, b: {x: 250.5, hip: 262, neck: 170, half: 34, deep: 22, crown: 56}};
  function bodyState(who, action, T, sec, still) {
    const walking = action === 'walk', bride = who === 'b';
    const s = {who, x: 0, y: 0, z: 0, nx: 0, ny: 0, bow: 0, nod: 0, roll: 0, yaw: 0, breath: 0, calm: 0};
    if (walking) {
      const k = c => gait(who, c, T);
      s.x = k('px'); s.y = k('py'); s.z = k('pz'); s.nx = k('nx'); s.ny = k('ny');
      s.nod = .8 * (k('hx') - s.nx) / TORSO[who].crown; s.roll = .55 * k('roll') * RAD; s.yaw = .6 * k('yaw') * RAD;
    }
    if (!still) {
      const c = s.calm = walking ? smooth(WALK - .9, WALK, T) : smooth(0, .8, sec), d = drift(sec, who) * c;
      s.x += .62 * d; s.nx += .92 * d; s.nod += .0016 * d; s.breath = breath(sec, who) * c;
    }
    if (action === 'flowers') {
      // The weight goes over first, a tenth of a second before the arm.
      const side = bride ? 1 : -1, w = act.open(T, (bride ? 0 : LATE) - .11), up = act.toss(T, (bride ? 0 : LATE) - .02);
      s.x += side * (1.75*w - .40*up); s.nx += side * (3.25*w + .23*up); s.nod += side * .013 * w; s.yaw += side * 3.2 * RAD * w; s.roll += -side * .5 * RAD * w; s.ny -= .62 * up;
    }
    if (action === 'bless') {
      // A small bow from the hips as the palms settle.
      const d = bride ? .13 : 0, p = act.press(T, d); s.bow = (bride ? 15 : 13) * p; s.ny += (bride ? 2.5 : 2.2) * p; s.y += .3 * p;
    }
    return s;
  }
  function torso(s) {
    const B = TORSO[s.who], ty = sin(s.yaw), cr = sin(s.roll);
    return (x, y, flat) => {
      const k = clamp((B.hip - y) / (B.hip - B.neck), -.3, 1.15), m = k < 0 ? 0 : k > 1 ? 1 : k, dx = x - B.x, w = clamp(dx / B.half, -1, 1), up = m * m;
      const swell = 1 + .006 * s.breath * exp(-pow((y - B.neck - 42) / 24, 2));
      return [B.x + dx * swell + mix(s.x, s.nx, k) + (flat ? 0 : ty * B.deep * sqrt(1 - w * w) * m * (1 - .7 * smooth(B.neck + 8, B.neck - 8, y))), y + mix(s.y, s.ny, k) + dx * cr * up - .45 * s.breath * m, ty * w * m, s.bow * m];
    };
  }
  // The head turns about the base of the neck; it is moved, never reshaped.
  function skull(s) {
    const B = TORSO[s.who], c = cos(s.nod), n = sin(s.nod);
    return (x, y) => { const dx = x - B.x, dy = y - B.neck; return [B.x + s.nx + c * dx - n * dy, B.neck + s.ny - .45 * s.breath + n * dx + c * dy]; };
  }
  const project = (x, y, z) => { const s = scaleAt(z); return [CX + (x - CX) * s, HORIZON + (y - HORIZON) * s, s]; };

  // ---------------------------------------------------------------- meshes
  const meshes = [];
  function grid(name, step) {
    const {r, b} = RIG.parts[name], nx = ceil((b[2] - b[0]) / step), ny = ceil((b[3] - b[1]) / step), n = (nx + 1) * (ny + 1);
    const rest = new Float32Array(n * 2), uv = new Float32Array(n * 2), idx = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const k = j * (nx + 1) + i, u = i / nx, v = j / ny;
      rest[k * 2] = mix(b[0], b[2], u); rest[k * 2 + 1] = mix(b[1], b[3], v);
      uv[k * 2] = (r[0] + u * r[2]) / RIG.atlas[0]; uv[k * 2 + 1] = (r[1] + v * r[3]) / RIG.atlas[1];
      if (i < nx && j < ny) idx.push(k, k + 1, k + nx + 2, k, k + nx + 2, k + nx + 1);
    }
    const m = {name, n, rest, uv, idx, pos: new Float32Array(n * 2), shade: new Float32Array(n).fill(1)};
    meshes.push(m); return m;
  }
  const M = {};
  for (const [n, s] of [['g_legA', 7], ['g_legB', 7], ['g_shoeA', 1.6], ['g_shoeB', 1.6], ['g_jacket', 6], ['g_head', 3], ['b_body', 5.2], ['b_head', 5.2]]) M[n] = grid(n, s);
  // Complete painted hand views. Local coordinates pivot at the wrist
  // with a small secondary rotation beyond the knuckles when casting.
  const hands = {};
  for (const [n, d] of Object.entries(RIG.hands)) {
    const [rx, ry, w, h] = d.r, nx = max(2, ceil(w * d.u / 3)), ny = max(2, ceil(h * d.u / 3)), c = (nx + 1) * (ny + 1);
    const m = {n: c, rest: new Float32Array(c * 2), along: new Float32Array(c), across: new Float32Array(c), uv: new Float32Array(c * 2), idx: [], pos: new Float32Array(c * 2), shade: new Float32Array(c).fill(1), ax: d.ax};
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const k = j * (nx + 1) + i, x = (i / nx * w - d.w[0]) * d.u, y = (j / ny * h - d.w[1]) * d.u;
      m.rest[k * 2] = x; m.rest[k * 2 + 1] = y; m.along[k] = x * cos(d.ax) + y * sin(d.ax); m.across[k] = y * cos(d.ax) - x * sin(d.ax);
      m.uv[k * 2] = (rx + i / nx * w) / RIG.atlas[0]; m.uv[k * 2 + 1] = (ry + j / ny * h) / RIG.atlas[1];
      if (i < nx && j < ny) m.idx.push(k, k + 1, k + nx + 2, k, k + nx + 2, k + nx + 1);
    }
    hands[n] = m; meshes.push(m);
  }
  // Arms: rows down the limb, columns across it.
  const COLS = [-1.12, -.8, -.4, 0, .4, .8, 1.12], NR = RIG.arms.ga.rest.a.length, SUB = (NR - 1) / 21;
  const armIdx = [];
  for (let i = 0; i < NR - 1; i++) for (let j = 0; j < COLS.length - 1; j++) { const k = i * COLS.length + j; armIdx.push(k, k + 1, k + COLS.length + 1, k, k + COLS.length + 1, k + COLS.length); }

  // ---------------------------------------------------------------- arms
  // Depth of elbow and wrist in each painted pose, inferred from how much
  // shorter the limb is drawn than its real length.
  const DEPTH = {
    ga: {rest: [1, 17, 22, 25], join: [40, 78, 80, 80], open: [47, 95, 103, 105]},
    gb: {rest: [1, 17, 22, 25], join: [39, 78, 80, 80]},
    bi: {rest: [8, 32, 36, 37], join: [29, 51, 53, 53], open: [11, 41, 46, 48]},
    bo: {rest: [6, 34, 39, 40], join: [32, 51, 53, 53], open: [26, 46, 52, 56]}
  };
  // Directions the forearm and hand pass through between two painted poses.
  const VIA = {
    ga: {join: [null, [.16,.31,.93]], open: [null, [-.64,.67,.46]]},
    gb: {join: [null, [-.16,.31,.93]]},
    bi: {join: [null, [.25,.21,.95]]},
    bo: {join: [null, [-.25,.21,.95]], open: [null, [.22,.76,.62]]}
  };
  // The open jacket sleeve points towards the viewer. Reconstruct the
  // elbow on the circle allowed by the two bone lengths, with the painted
  // elbow as the pole. The two hands in prayer have equal depth.
  function fittedElbow([S,E,W], lengths) {
    const v=W.map((x,i)=>x-S[i]), r=hypot(...v), u=v.map(x=>x/r);
    const [a,b]=lengths, t=(a*a-b*b+r*r)/(2*r), h=sqrt(max(0,a*a-t*t));
    const e=E.map((x,i)=>x-S[i]), d=e.reduce((z,x,i)=>z+x*u[i],0);
    const n=e.map((x,i)=>x-d*u[i]), l=hypot(...n);
    return S.map((x,i)=>x+t*u[i]+h*n[i]/l);
  }
  const arms = {};
  for (const id of ['ga', 'gb', 'bi', 'bo']) {
    const keys = {};
    const views=RIG.arms[id];
    for (const k of ['rest', ...Object.keys(views).filter(key => key!=='rest')]) {
      const v=views[k];
      const z = [0, ...DEPTH[id][k]];
      const J = v.J.map(([x, y], i) => { const s = scaleAt(z[i]); return [CX + (x - CX) / s, HORIZON + (y - HORIZON) / s, z[i]]; });
      if (k!=='rest') J[1]=fittedElbow(J,keys.rest.v.slice(0,2).map(v=>hypot(...v)));
      // The painted angle of the forearm and of the hand, and the depth scale of the wrist.
      const [, E, W, , F] = v.J, turn = a => a - 2 * PI * round(a / (2 * PI)), fore = atan2(W[1] - E[1], W[0] - E[0]), hand = atan2(F[1] - W[1], F[0] - W[0]);
      const drawn = {fore, bend: turn(hand - fore), hand, len: hypot(F[0] - W[0], F[1] - W[1]), scale: scaleAt(z[2])};
      keys[k] = {...v, drawn, S: J[0], v: [0, 1, 2, 3].map(i => J[i + 1].map((c, a) => c - J[i][a]))};
    }
    const n=NR*COLS.length, arg=new Float32Array(n*4);
    for(let i=0;i<NR;i++) for(let j=0;j<COLS.length;j++){
      const k=4*(i*COLS.length+j);
      arg[k]=i/SUB; arg[k+1]=COLS[j];
    }
    arms[id] = {id, who: id[0], keys, n, idx: armIdx, pos: new Float32Array(n * 2), arg, row: Array.from({length: NR}, () => [0, 0, 0, 0])};
  }
  function between(a, b, t) {
    const la = hypot(...a), lb = hypot(...b), d = clamp((a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / la / lb, -1, 1), th = acos(d), L = mix(la, lb, t);
    if (th < 1e-3) return a.map((v, i) => mix(v, b[i], t));
    const p = sin((1 - t) * th) / sin(th) / la, q = sin(t * th) / sin(th) / lb;
    return a.map((v, i) => (v * p + b[i] * q) * L);
  }
  // A smooth path of directions through an optional middle one.
  function passing(a, via, b, t) {
    if (!via) return between(a, b, t);
    // Spherical quadratic. Preserve bone length even while passing
    // through an oblique control direction, without snapping to a key.
    const u=clamp(t,0,1), len=mix(hypot(...a),hypot(...b),u);
    const m=via.map(x=>x*len/hypot(...via));
    const p=between(a,m,u), q=between(m,b,u);
    return between(p,q,u);
  }
  const spinXY = (v, a) => { const c = cos(a), s = sin(a); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]]; };
  const spinYZ = (v, a) => { const c = cos(a), s = sin(a); return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c]; };

  // What each arm is doing: q[] progress of upper arm, forearm, hand and
  // fingers towards the target pose, roll of the palm, and small additions.
  function armMotion(id, action, T, sec) {
    const o = {to: null, q: [0, 0, 0, 0], half: 0, turns: [], add: [0, 0, 0, 0], swing: 0, fore: 0, gap: 0}, bride = id[0] === 'b';
    if (action === 'walk' && !bride) {
      const side = id === 'ga' ? 'A' : 'B', near = id === 'ga' ? 1 : .6; // the arm beside her swings less
      o.swing = near * gait('g', 'a' + side + 'u', T) * RAD; o.fore = near * gait('g', 'a' + side + 'f', T) * RAD;
    }
    if (action === 'flowers' && (id === 'bo' || id === 'ga')) {
      const d=bride?0:LATE, side=bride?-1:1, t=T-d;
      // A smoothed delay through the elbow, carpal joint and fingers.
      const f=v=>act.open(v,d), h=v=>act.toss(v,d);
      o.to='open';
      o.q=[act.open(T,d-.045),act.open(T,d+.012),settled(f,T,FLOWERS,3.4,.95),settled(f,T,FLOWERS,2.55,.95)];
      o.turns=[change(t,.655,2.937,.154),change(t,.769,2.814,.154)];
      const edge=smooth(.39,.685,t)-smooth(2.94,3.26,t);
      o.wide=[1-.30*edge,.96,.67+.33*(smooth(.74,1.08,t)-smooth(2.52,2.86,t))];
      o.half=(o.turns[0]+o.turns[1])*.5;
      const up=h(T+.028), hand=settled(h,T,FLOWERS,3.4,.94), tip=settled(h,T,FLOWERS,2.6,.95);
      o.add=[side*.098*up,side*(bride?.32:.37)*up,side*(bride?.43:.39)*hand,side*.48*tip];
      o.curl=side*(.095*edge-.69*(hand-tip)-.44*(o.q[2]-o.q[3]));
    }
    if (action === 'flowers' && id === 'bi') {
      const f = act.gather;
      o.to = 'open'; o.q = [f(T + .04), f(T), settled(f, T, FLOWERS, 3, .97), settled(f, T, FLOWERS, 2.2, .97)];
      o.turns = [change(T, .32, 3.47, .185)];
      const g=act.grip(T), tug=act.toss(T,.092); o.add = [.015*g+.009*tug, .055*g-.015*tug, .10*g-.017*tug, .12*g];
    }
    if (action === 'flowers' && id === 'gb') { const f = v => act.open(v, LATE), k = settled(f, T, FLOWERS, 1.3, .97); o.swing = .03 * k; o.fore = .08 * k; }
    if (action === 'bless') {
      const left = id === 'ga' || id === 'bi', own = {ga: -.01, gb: .018, bi: .015, bo: -.01}[id] * (1 - smooth(.7, 1.05, T) + smooth(2.5, 2.9, T)), d = (bride ? .13 : 0) + own;
      const f=v=>act.rise(v,d);
      o.to='join'; o.q=[act.rise(T,d-.045),act.rise(T,d+.01),settled(f,T,BLESS,4.4,.94),settled(f,T,BLESS,3,.94)];
      const u=T-d, up=jerk(u,.14,.99)-jerk(u,2.378,1.046);
      const roll=change(u,.603,2.90,.19);
      o.turns=id==='bi'?[change(T,.29,3.45,.16),roll]:[roll];
      // Each hand describes an arc on its own side. The wrists separate
      // before the fingers turn and meet only as the elbows decelerate.
      const sweep=jerk(u,.105,.56)-jerk(u,.66,.57) - jerk(u,2.89,.58)+jerk(u,2.24,.64);
      const clear=3.35*pulse(u,.805,.121)+3.88*pulse(u,2.735,.126);
      o.gap=(left?-1:1)*(bride?10.2:8.4+clear)*sweep;
      const wide=1-.25*(smooth(.32,.65,u)-smooth(2.84,3.19,u));
      o.wide=id==='bi'?[1,wide,1]:[wide,1];
      o.upright=up;
      // Ease the two surfaces together, following the same contact plane
      // while the couple bows. Separate before the wrists descend.
      o.offset=(left?1:-1)*(.76*act.meet(T,d)+(id==='gb'?4.2*sweep:0));
      const p = act.press(T, d); o.lift = -.7 * p;
    }
    return o;
  }
  // Texture pairs: [resting view, other view, how far round the other view is]
  // Textures of sleeve and arm: [resting, target]. Then the hand drawings each
  // movement passes through, as [pose, drawing].
  const VIEWS = {
    ga: {join: ['E0_ga', 'E2_ga'], open: ['E0_ga', 'E6_ga'], rest: ['E0_ga', 'E0_ga']},
    gb: {join: ['E0_gb', 'E2_gb'], rest: ['E0_gb', 'E0_gb']},
    bi: {join: ['ST_bi', 'NM_bi'], open: ['ST_bi', 'PT_bi'], rest: ['ST_bi', 'ST_bi']},
    bo: {join: ['ST_bo', 'NM_bo'], open: ['ST_bo', 'PT_bo'], rest: ['ST_bo', 'ST_bo']}
  };
  const SHOWN = {
    ga: {join: [['rest', 'ST_gaH'], ['join', 'NM_gaH']], open: [['rest', 'ST_gaH'], ['join', 'NM_gaH'], ['open', 'PT_gaH']], rest: [['rest', 'ST_gaH']]},
    gb: {join: [['rest', 'ST_gbH'], ['join', 'NM_gbH']], rest: [['rest', 'ST_gbH']]},
    bi: {join: [['rest', 'ST_bi'], ['open', 'PT_bi'], ['join', 'NM_bi']], open: [['rest', 'ST_bi'], ['open', 'PT_bi']], rest: [['rest', 'ST_bi']]},
    bo: {join: [['rest', 'ST_bo'], ['join', 'NM_bo']], open: [['rest', 'ST_bo'], ['join', 'NM_boE'], ['open', 'PT_bo']], rest: [['rest', 'ST_bo']]}
  };
  // One drawing takes over from the last within a few frames, at the quickest part of the turn.
  const change = (t, on, off, d) => smooth(on - d*.5, on + d*.5,t) - smooth(off - d*.5, off + d*.5,t);
  function poseArm(A, action, T, sec, body, bodyZ) {
    const {id, keys} = A, m = armMotion(id, action, T, sec), rest = keys.rest, goal = keys[m.to] || rest, via = m.to && VIA[id][m.to] || [];
    let v = rest.v.map((d, i) => m.to ? passing(d, via[i], goal.v[i], m.q[i]) : d.slice());
    v = v.map((d, i) => { let r = d; if (m.add[i]) r = spinXY(r, m.add[i]); if (m.swing || m.fore) r = spinYZ(r, i ? m.fore : m.swing); return r; });
    // Abduct from the shoulder first. The elbow and wrist both open
    // outwards while the hand turns through its narrowest view.
    if (m.gap) {
      // In the narrow space between them the inner elbows stay nearer
      // the ribs. Compensate at the elbow with natural foreshortening.
      const tuck=id==='bi'?1.08:id==='gb'?.86:.28;
      v[0]=spinXY(v[0],-m.gap*(1-tuck)/abs(v[0][1]));
      m.offset+=m.gap*tuck;
    }
    const at = body(rest.S[0], rest.S[1], true), J = [[at[0], at[1], at[3]]];
    for (let i = 0; i < 4; i++) J.push([J[i][0] + v[i][0], J[i][1] + v[i][1], J[i][2] + v[i][2]]);
    // Sweep about the elbow, keeping the forearm length fixed.
    if (m.lift || m.offset) {
      const [x,y,z]=v[1], dx=x+(m.offset||0), dy=y+(m.lift||0);
      const dz=sqrt(max(0,x*x+y*y+z*z-dx*dx-dy*dy))-z;
      for (let i=2;i<5;i++) {J[i][0]+=m.offset||0; J[i][1]+=m.lift||0; J[i][2]+=dz;}
    }
    A.joints = J;
    const P = J.map(p => project(p[0], p[1], bodyZ + p[2]));
    const w = m.to ? clamp(m.q[1], 0, 1) : 0, wh = w;
    // The hand follows its forearm, with the bend of the wrist between the painted ones.
    let fore = atan2(P[2][1] - P[1][1], P[2][0] - P[1][0]); if ((id === 'gb' || id === 'bo') && fore < -PI / 2) fore += 2 * PI;
    const size = P[2][2]; let aim = fore + mix(rest.drawn.bend, goal.drawn.bend, m.q[2]) + (m.add[2] - m.add[1]), tilt = 1;
    if (m.upright !== undefined) {
      // Couple wrist pitch to the actual forearm. The edge of the palm
      // comes towards the lens mid-turn, then extends into the greeting.
      const u=m.upright, bend=mix(rest.drawn.bend,goal.drawn.bend,u);
      const elbow=J[0].map((x,i)=>x+rest.v[0][i]), wrist=elbow.map((x,i)=>x+rest.v[1][i]);
      const e0=project(...elbow),w0=project(...wrist);
      const start=atan2(w0[1]-e0[1],w0[0]-e0[0])+rest.drawn.bend;
      const end=goal.drawn.hand+(id==='gb'||id==='bo'?2*PI:0);
      const target=mix(start,end,u), expected=fore+bend;
      aim=mix(target,expected,.13*sin(PI*u));
      const foreshorten=sin(PI*u);
      tilt=1-(id[0]==='g'?.34:.38)*foreshorten*foreshorten;
    }
    const reach = tilt * mix(rest.drawn.len / rest.drawn.scale, goal.drawn.len / goal.drawn.scale, clamp(m.q[2], 0, 1)) * size;
    P[3] = [P[2][0] + cos(aim) * reach * .5, P[2][1] + sin(aim) * reach * .5, size]; P[4] = [P[2][0] + cos(aim) * reach, P[2][1] + sin(aim) * reach, size];
    const C = A.row;
    for (let i = 0; i < NR; i++) {
      const s = i / SUB, b = s < 9 ? 0 : s < 15 ? 1 : s < 18 ? 2 : 3, p = P[b], q = P[b + 1];
      const k = mix(w, wh, smooth(12.5, 16, s));
      const dx = q[0] - p[0], dy = q[1] - p[1], L = max(hypot(dx, dy), 1e-3), ux = dx / L, uy = dy / L, rx = uy, ry = -ux;
      const f = mix(rest.a[i], goal.a[i], k), sc = mix(p[2], q[2], clamp(f, 0, 1));
      const off = mix(rest.o[i], goal.o[i], k) * sc, tl = mix(rest.t[i], goal.t[i], k);
      let h = mix(rest.h[i], goal.h[i], k) * sc;
      const ct = cos(tl) * h, st = sin(tl) * h;
      const c = C[i]; c[0] = p[0] + ux * f * L + rx * off; c[1] = p[1] + uy * f * L + ry * off; c[2] = rx * ct + ux * st; c[3] = ry * ct + uy * st;
    }
    // Ease the outline through elbow, wrist and knuckles while in between.
    const ease = m.to ? 4*w*(1-w) : .5*smooth(0,.20,hypot(m.swing,m.fore));
    if (ease>0) for (let pass=0;pass<3;pass++) for (let j=0;j<4;j++) {
      let l=C[0][j];
      for(let i=1;i<NR-1;i++){const x=C[i][j];C[i][j]=x+ease*.25*(l-2*x+C[i+1][j]);l=x;}
    }
    const pos = A.pos; A.view = VIEWS[id][m.to || 'rest'];
    for (let i = 0, k = 0; i < NR; i++) { const c = C[i]; for (let j = 0; j < COLS.length; j++, k++) { pos[k * 2] = c[0] + c[2] * COLS[j]; pos[k * 2 + 1] = c[1] + c[3] * COLS[j]; } }
    if (id[0] === 'g') { // the sleeve runs straight on to its cuff
      const q = 41, e = C[q], g = C[q - 3], n = COLS.length;
      for (let i = q + 1; i < q + 3; i++) for (let j = 0, k = i * n; j < n; j++, k++) { const f = (i - q) / 3; pos[k * 2] = e[0] + (e[0] - g[0]) * f + e[2] * COLS[j]; pos[k * 2 + 1] = e[1] + (e[1] - g[1]) * f + e[3] * COLS[j]; }
    }
    const list = SHOWN[id][m.to || 'rest']; A.shown = [];
    list.forEach(([pose, name], i) => {
      const s = i ? m.turns[i - 1] : 1, next = i < list.length - 1 ? m.turns[i] : 0, alpha = (i ? smooth(0,.54,s) : 1)*(1-smooth(.5,1,next));
      if (alpha <= .004) return;
      const H = hands[name], d = keys[pose].drawn, k = size / d.scale, a = H.ax + aim - d.hand, b = fore - d.fore, ca = cos(a) * k, sa = sin(a) * k, cb = cos(b) * k, sb = sin(b) * k, W = P[2];
      // All views share the same projected knuckle and finger reach,
      // including the narrow edge visible as the palm rolls over.
      const axial=reach/(d.len*k);
      const knuckle=d.len*.53, curl=m.curl||0, c=cos(curl), r=sin(curl);
      for (let j = 0; j < H.n; j++) {
        const x=H.rest[j*2], y=H.rest[j*2+1], f=smooth(-6,3.5,H.along[j]);
        let l=H.along[j]*axial, n=H.across[j]*(m.wide ? m.wide[i] : 1);
        if(curl) {
          const w=smooth(knuckle-5,knuckle+6,l), u=l-knuckle;
          l+=w*((c-1)*u-r*n); n+=w*(r*u+(c-1)*n);
        }
        H.pos[j * 2] = W[0] + mix(cb * x - sb * y, ca * l - sa * n, f); H.pos[j * 2 + 1] = W[1] + mix(sb * x + cb * y, sa * l + ca * n, f);
      }
      A.shown.push([H, alpha]);
    });
    A.w = w; A.half = m.half; A.m = m; A.P = P;
    return A;
  }

  // ---------------------------------------------------------------- legs
  const LEGS = {A: {hip: [146.5, 257], ankle: [136.2, 430]}, B: {hip: [180.5, 257], ankle: [167.2, 430]}}, THIGH = 86, SHIN = 90.5;
  // The shoes are solid: each painted row knows how far forward and how high it
  // sits, so a heel can lift and a toe can rise. Seen from 6 degrees above.
  const TOE = 449.5, LOOK = .10, UP = .995, BALL = 27, TIP = 45;
  function shoeRow(y) { const v = TOE - y, z = v < 6.07 ? TIP - max(0, v) / 6.07 : mix(44, 6, min(1, (v - 6.07) / 16.4)); return [z - BALL, (v - (TIP - z) * LOOK) / UP]; }
  function roll(dz, h, f) {
    // Heel up: turn about the ball, toes flat until the foot leaves. Toe up: turn about the heel.
    const a = f.pitch > 0 ? f.pitch * mix(smooth(5, -7, dz), 1, .75 * smooth(0, 7, f.y)) : f.pitch, c = cos(a), n = sin(a);
    const d2 = dz * c + h * n, h2 = h * c - dz * n + f.y;
    return [d2, h2, TOE - (h2 * UP + (TIP - BALL - d2) * LOOK)];
  }
  function bendKnee(H, A) {
    let d = [A[0] - H[0], A[1] - H[1], A[2] - H[2]], L = hypot(...d); const u = d.map(v => v / L), reach = THIGH + SHIN - .2, slack = reach - L;
    L = reach - .5 * (slack + sqrt(slack * slack + 1.6)); // straightens gently, never snaps
    const a = (THIGH * THIGH - SHIN * SHIN + L * L) / (2 * L), h = sqrt(max(0, THIGH * THIGH - a * a));
    let n = [-u[2] * u[0], -u[2] * u[1], 1 - u[2] * u[2]]; const nl = hypot(...n); n = n.map(v => v / nl);
    return {knee: [0, 1, 2].map(i => H[i] + u[i] * a + n[i] * h), flex: h};
  }
  function boneMap(a, b, p, q, width) {
    let ux = b[0] - a[0], uy = b[1] - a[1]; const L = hypot(ux, uy); ux /= L; uy /= L;
    let tx = q[0] - p[0], ty = q[1] - p[1]; const T = hypot(tx, ty); tx /= T; ty /= T; const k = T / L;
    const A = k * tx * ux + width * ty * uy, B = k * ty * ux - width * tx * uy, C = k * tx * uy - width * ty * ux, D = k * ty * uy + width * tx * ux;
    return (x, y) => [p[0] + A * (x - a[0]) + C * (y - a[1]), p[1] + B * (x - a[0]) + D * (y - a[1])];
  }
  function poseLegs(action, T, s, body) {
    const out = {}, [az, ah] = shoeRow(430);
    for (const side of ['A', 'B']) {
      const {hip, ankle} = LEGS[side], f = action === 'walk' ? foot('g', side, T) : STAND;
      const H3 = [hip[0] + s.x, hip[1] + s.y, s.z], [ad, , ay] = roll(az, ah, f), A3 = [ankle[0] + f.x, ay, f.z + BALL + ad];
      const k = bendKnee(H3, A3), r = bendKnee([...hip, 0], [...ankle, BALL + az]);
      const H = project(...H3), K = project(...k.knee), A = project(A3[0], ay, f.z), rH = project(...hip, 0), rK = project(...r.knee), rA = project(...ankle, 0);
      const up = boneMap(rH, rK, H, K, (H[2] + K[2]) / (rH[2] + rK[2])), lo = boneMap(rK, rA, K, A, (K[2] + A[2]) / (rK[2] + rA[2]));
      const m = M['g_leg' + side], fx = clamp((k.flex - r.flex) / 34, 0, 1), back = clamp((k.knee[2] - A3[2]) / 70, 0, 1);
      for (let i = 0; i < m.n; i++) {
        const x = m.rest[i * 2], y = m.rest[i * 2 + 1], p = body(x, y, true), q = project(p[0], p[1], s.z), a = up(x, y), b = lo(x, y);
        const w0 = 1 - smooth(274, 304, y), w1 = smooth(322, 362, y);
        m.pos[i * 2] = mix(mix(a[0], b[0], w1), q[0], w0); m.pos[i * 2 + 1] = mix(mix(a[1], b[1], w1), q[1], w0);
        m.shade[i] = 1 + fx * (.05 * exp(-pow((y - 330) / 14, 2)) - .07 * exp(-pow((y - 356) / 12, 2))) - back * .13 * smooth(345, 410, y);
      }
      const S=M['g_shoe'+side], tip=smooth(0,.086,-f.pitch);
      for (let i = 0; i < S.n; i++) {
        const x = S.rest[i * 2], y = S.rest[i * 2 + 1]; let [dz, h] = shoeRow(y);
        // Toe up: the painted welt runs back under the foot as the sole comes into view.
        if(tip && y>446.6) dz=mix(dz,-33,tip*smooth(446.6,449.6,y));
        const v = roll(dz, h, f), q = project(x + f.x, v[2], f.z); S.pos[i * 2] = q[0]; S.pos[i * 2 + 1] = q[1]; S.shade[i] = 1 - .10 * clamp(f.pitch, 0, 1);
      }
      // When the toes lift at contact the small, dense shadow stays
      // under the heel. The wider shadow remains on the terrace.
      const c=project(ankle[0]+f.x,448.8-4.95*tip,f.z);
      out[side] = {z: f.z, y: f.y, pitch: f.pitch, contact: c, held: f.held, sole: project(ankle[0] + f.x, TOE, f.z), hip: H, knee: K, ankle: A, thigh: (k.knee[2] - s.z) / THIGH};
    }
    out.rest = STANDTHIGH; return out;
  }
  const STANDTHIGH = (() => { const [z] = shoeRow(430), k = bendKnee([...LEGS.A.hip, 0], [...LEGS.A.ankle, BALL + z]); return k.knee[2] / THIGH; })();

  // ---------------------------------------------------------------- lehenga
  // The waistband goes with the hips; the hem follows a moment later, pushed
  // forward by whichever foot is ahead. Heavy cloth: it lags, it does not swing.
  function poseBride(action, T, sec, s, body, still) {
    const g = GAIT.b, walking = action === 'walk', z = s.z, head = skull(s);
    let hem = 0, hemY = 0, swish = s.yaw * .5, feet = null;
    if (walking) {
      const lag = (k, hz) => settled(v => gait('b', k, max(0, v)), T, WALK, hz, .97);
      hem = lag('px', 1.5) - gait('b', 'px', T); hemY = .5 * (lag('py', 2.4) - s.y); swish = lag('yaw', 1.6) * .6 * RAD;
      feet = [['A', 236], ['B', 266]].map(([side, x]) => { const z0 = v => { const f = foot('b', side, max(0, v)); return f.z - gait('b', 'pz', max(0, v)); }; return {x, ahead: settled(z0, T, WALK, 2.2, .97)}; });
    } else if (action === 'flowers') { const f = v => act.open(v, -.11); hem = 2.0 * (settled(f, T, FLOWERS, 1.0, .97) - f(T)) * .6; }
    // The hand on the dupatta draws a little of it up and in.
    const pull = action === 'flowers' ? act.grip(T) : 0, soft = action === 'flowers' ? settled(act.grip, T, FLOWERS, 1.6, .6) : 0;
    const tp = sin(s.yaw) * .6;
    for (const m of [M.b_body, M.b_head]) for (let i = 0; i < m.n; i++) {
      const x = m.rest[i * 2], y = m.rest[i * 2 + 1]; let X, Y, sh = 1, dz = 0, lean = 0;
      if (y < 233) {
        const p = body(x, y), h = 1 - smooth(163, 184, y + .10 * abs(x - 248)), q = head(x, y);
        X = mix(p[0], q[0], h); Y = mix(p[1], q[1], h); sh += .06 * p[2] * (1 - h); lean = p[3];
      } else {
        const v = clamp((y - 233) / 217, 0, 1), top = body(x, y), q = pow(1 - v, 1.5), fall = pow(v, 1.4), mid = 250.5 + 11 * v, half = mix(32, 84, v), w = clamp((x - mid) / half, -1, 1);
        X = mix(x + s.x, top[0], q) + hem * fall; Y = mix(y + s.y * (1 - .55 * v), top[1], q) + hemY * fall * .6;
        const round = sqrt(1 - w * w); X += (swish - tp) * half * round * .55 * v;
        sh += .05 * mix(tp, swish, v) * w;
        if (feet) for (const k of feet) {
          const a = (x - k.x) / 30, f = .5 * (k.ahead + sqrt(k.ahead * k.ahead + 160)) - sqrt(40), e = exp(-a * a) * smooth(290, 440, y);
          dz += f * e * .55; sh += .0011 * f * e * (1 - 1.6 * a * a);
        }
      }
      if (pull || soft) {
        // Distance along and across the painted dupatta from the fingers.
        const u = (x - 254) * -.40 + (y - 254) * .917, d = (x - 254) * .917 + (y - 254) * .40, e = exp(-d * d / 190), near = exp(-(u > 0 ? u * u / 3000 : u * u / 900));
        const f = e * near; X += f * (-2.6 * pull - .16 * d * soft); Y += f * (-4.4 * pull);
        const rel = d + u * .06; sh += .10 * soft * e * exp(-pow((u - 13) / 26, 2)) * cos(rel * 1.05) * smooth(1, 9, abs(u));
        const tail = e * smooth(8, 70, u) * exp(-pow((u - 95) / 60, 2)); X += tail * 1.8 * (soft - pull * .3);
      }
      const p = project(X, Y, z + dz + lean);
      m.pos[i * 2] = p[0]; m.pos[i * 2 + 1] = p[1]; m.shade[i] = sh;
    }
  }

  // ---------------------------------------------------------------- petals
  // A few rose petals lie in each opening palm. They leave with the speed of
  // the hand, then gravity and air resistance take over: a short rise, a
  // fluttering fall at a steady speed, and rest on the terrace.
  const petals = [];
  // Sampling for the ballistic tracks runs once during setup. Never pose
  // a second arm over the live hand while drawing the petals it carries.
  function samplePalm(id,T) {
    const s=bodyState(id[0],'flowers',T,0,true);
    return palm(poseArm(arms[id],'flowers',T,0,torso(s),0));
  }
  function palm(A) {
    const id=A.id, W=A.P[2], F=A.P[4];
    const L = hypot(F[0] - W[0], F[1] - W[1]), side = id === 'bo' ? 1 : -1;
    return {W, F, ux: (F[0] - W[0]) / L, uy: (F[1] - W[1]) / L, side, face: -cos(PI * A.m.half), wide: A.m.wide[2]};
  }
  // Where a petal rests: along the palm, across it, and how far the pile stands up.
  function perch(p, h) {
    const l = p.along, c = p.across * h.face * h.side * h.wide;
    return [mix(h.W[0], h.F[0], l) + h.uy * c, mix(h.W[1], h.F[1], l) - h.ux * c - p.pile * max(0, h.face) * h.wide];
  }
  function scatter() {
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (const id of ['bo', 'ga']) {
      const side = id === 'bo' ? 1 : -1, d = id === 'bo' ? 0 : LATE, N = 14;
      for (let j = 0; j < N; j++) {
        const p = {id, art: j % 3, size: 3.5 + 1.9 * rnd(), along: .26 + .42 * ((j * .618) % 1), across: (rnd() - .5) * 9, pile: .2 + 3.0 * (j / N), spin: 6.28 * rnd(), rate: (2.2 + 3.2 * rnd()) * (rnd() < .5 ? -1 : 1), roll: 4.5 + 4 * rnd(), ph: 6.28 * rnd(), lie: .62 + .34 * rnd(), track: []};
        // Release while the hand is still rising and beginning to brake.
        // Petals nearest the fingertips roll out first. The second person
        // casts with a slightly longer motion.
        p.go=d+1.122+.096*(1-j/N)+.035*rnd()+(id==='ga'?.018:0);
        const h=samplePalm(id,p.go), b=perch(p,h), a=perch(p,samplePalm(id,p.go-1/120));
        p.anchor=torso(bodyState(id[0],'flowers',p.go,0,true))(...arms[id].keys.rest.S.slice(0,2),true);
        p.zoom=mix(h.W[2],h.F[2],p.along);
        const GR=1900, VT=122+82*rnd(), DT=1/240;
        let x=b[0],y=b[1];
        let vx=(b[0]-a[0])*120 + side*(27+123*rnd()), vy=(b[1]-a[1])*120 - 118 - 187*rnd();
        const floor=446+8*rnd(),wob=1.25+1.2*rnd(),amp=32+32*rnd();
        let land = null;
        for (let i = 0, t = 0; t < FLOWERS - p.go + .02; i++, t = i * DT) {
          if (i % 4 === 0) p.track.push(x, y);
          if (land !== null) continue;
          // A petal offers less drag edge-on in the initial flick, then
          // presents its broad face to the air as it tumbles.
          const wind=amp*sin(2*PI*wob*t+p.ph)*smooth(.08,.36,t)-side*8;
          const rx=vx-wind, sp=hypot(rx,vy), k=GR/(VT*VT)*(.10+.90*smooth(.035,.18,t));
          vx -= k * sp * rx * DT * .60; vy += (GR - k * sp * vy) * DT; x += vx * DT; y += vy * DT;
          if (y >= floor) { y = floor; land = t; }
        }
        p.land=land===null?9:land;
        const angle=p.spin+p.rate*p.land*(1-.12*p.land);
        p.finalTilt=round(angle/PI)*PI+.30*sin(p.ph);
        petals.push(p);
      }
    }
  }
  function drawPetals(T, list, start) {
    const held = {};
    for (const p of petals) {
      const age = T - p.go; let x, y, tilt, flip, a = 1, grow = 1, pressed = null;
      if (age < 0) {
        // Held: seen only once the palm faces the guest, widening as it turns.
        const h=held[p.id] || (held[p.id]=palm(arms[p.id]));
        const local=T-(p.id==='ga'?LATE:0);
        if(h.face<=0 || local<.759)continue;
        [x, y] = perch(p, h); tilt = p.spin; flip = p.lie; pressed = h; a=smooth(.76,.931,local)*smooth(0,.65,h.face); grow=mix(.72,1,a);
      } else {
        const f = age * 60, i = floor(f), u = f - i, k = p.track, n = k.length / 2 - 1, c = min(i, n) * 2, e = min(i + 1, n) * 2;
        x = mix(k[c], k[e], u); y = mix(k[c + 1], k[e + 1], u);
        // At release match the same breath and weight shift as the live
        // shoulder. Carry that displacement with the ballistic path.
        if (p.start!==start) {
          p.start=start;
          const s=bodyState(p.id[0],'flowers',p.go,start+p.go,start===null);
          const [sx,sy]=arms[p.id].keys.rest.S, anchor=torso(s)(sx,sy,true);
          p.dx=(anchor[0]-p.anchor[0])*p.zoom;
          p.dy=(anchor[1]-p.anchor[1])*p.zoom;
        }
        x+=p.dx; y+=p.dy;
        const fly = min(age, p.land), rest = smooth(p.land - .12, p.land + .05, age);
        tilt = p.spin + p.rate * fly * (1 - .12 * fly) * smooth(0, .15, age); flip = mix(mix(p.lie, sin(p.roll * fly + p.ph), smooth(0, .26, age)), .34, rest); if(rest)tilt=mix(tilt,p.finalTilt,rest);
        a = 1 - smooth(FLOWERS - .55, FLOWERS - .06, T + .05 * p.art); if (age > p.land + 1) a *= 1 - smooth(p.land + 1, p.land + 1.6, age);
        a*=smooth(1,14,min(x,SIZE-x));
        if(a<=0)continue;
      }
      list.push([p.art, x, y, p.size * grow, tilt, flip, a, pressed]);
    }
  }

  // ---------------------------------------------------------------- picture
  function scene(action, t, seconds) {
    const still = seconds === undefined, sec = still ? 0 : seconds, T = action === 'rest' ? 0 : t * DUR[action] / 1000;
    const g = bodyState('g', action, T, sec, still), b = bodyState('b', action, T, sec, still), gb = torso(g), bb = torso(b);
    const feet = poseLegs(action, T, g, gb), J = M.g_jacket, H = M.g_head;
    for (let i = 0; i < J.n; i++) {
      const x = J.rest[i * 2], y = J.rest[i * 2 + 1], p = gb(x, y), side = smooth(150, 176, x), swing = mix(feet.A.thigh, feet.B.thigh, side) - feet.rest, dz = swing * max(0, y - 258) * .55, q = project(p[0], p[1], g.z + p[3] + dz);
      J.pos[i * 2] = q[0]; J.pos[i * 2 + 1] = q[1]; J.shade[i] = 1 + .07 * p[2];
    }
    const gh = skull(g); for (let i = 0; i < H.n; i++) { const x = H.rest[i * 2], y = H.rest[i * 2 + 1], n = smooth(143.5, 149.5, y), a = gh(x, y), b = gb(x, y), p = [mix(a[0], b[0], n), mix(a[1], b[1], n)], q = project(p[0], p[1], g.z + g.bow * 1.1); H.pos[i * 2] = q[0]; H.pos[i * 2 + 1] = q[1]; }
    poseBride(action, T, sec, b, bb, still);
    poseArm(arms.ga, action, T, sec, gb, g.z); poseArm(arms.gb, action, T, sec, gb, g.z);
    poseArm(arms.bi, action, T, sec, bb, b.z); poseArm(arms.bo, action, T, sec, bb, b.z);
    const fall = []; 
    if(action==='flowers') drawPetals(T,fall,still?null:Math.round((sec-T)*1e5)/1e5);
    const gf = project(152, 449.2, g.z), bf = project(262, 450, b.z);
    const shades = [[gf[0], gf[1] - .5, 50 * gf[2], 7.5 * gf[2], .24], [bf[0], bf[1] - 1, 92 * bf[2], 9 * bf[2], .30]];
    for(const k of ['A','B']){
      const f=feet[k], c=f.contact, air=max(0,f.y+min(f.pitch,0)*39);
      shades.push([c[0],c[1]+.12,16*c[2]*(1+.02*air),4.7*c[2],.45*(1-.085*min(air,10))]);
    }
    return {g, b, feet, fall, shades};
  }

  // ---------------------------------------------------------------- WebGL
  const live = canvas.id === 'couple-canvas';
  let gl, G, lost = false, last;
  function compile(vs, fs) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
    gl.linkProgram(p);
    if (!gl.isContextLost()&&!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    const o = {p}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
    for (let i = 0; i < n; i++) { const u = gl.getActiveUniform(p, i).name; o[u] = gl.getUniformLocation(p, u); }
    for (const a of ['pos', 'uv', 'shade', 'arg']) o['_' + a] = gl.getAttribLocation(p, a);
    return o;
  }
  const HEAD = 'precision highp float;';
  const VIEW = 'vec4 place(vec2 p){return vec4(p.x/229.5-1.,1.-p.y/229.5,0.,1.);}';
  function setup() {
    const opts={alpha:true, premultipliedAlpha:true, antialias:false, depth:false, preserveDrawingBuffer:!live};
    gl=canvas.getContext('webgl2',opts)||canvas.getContext('webgl',opts);
    if (!gl) return false;
    G = {};
    G.cloth = compile(HEAD + 'attribute vec2 pos,uv;attribute float shade;varying vec2 v;varying float s;' + VIEW + 'void main(){v=uv;s=shade;gl_Position=place(pos);}',
      HEAD + 'varying vec2 v;varying float s;uniform sampler2D tex;uniform float alpha;void main(){vec4 c=texture2D(tex,v,-.38)*alpha;gl_FragColor=vec4(min(c.rgb*s,vec3(c.a)),c.a);}');
    // Sleeve and arm: two paintings of the same limb share one surface.
    G.limb = compile(HEAD + 'attribute vec2 pos;attribute vec4 arg;varying vec2 a;' + VIEW + 'void main(){a=arg.xy;gl_Position=place(pos);}',
      HEAD + `varying vec2 a;uniform sampler2D tex;uniform vec4 ra,rb;uniform vec2 span;uniform float how;
      vec4 look(vec4 r){return texture2D(tex,vec2(r.x+r.z*(a.y/1.12*.5+.5),r.y+r.w*a.x));}
      void main(){
        if(a.x<span.x||a.x>span.y||abs(a.y)>1.08)discard;
        vec4 t=how<1.?look(ra):vec4(0.);if(how>0.)t=mix(t,look(rb),how);
        gl_FragColor=t*smoothstep(span.x,span.x+1.3,a.x);}`);
    // Soft shadow an arm casts on whatever has already been drawn.
    G.cast = compile(HEAD + 'attribute vec2 pos;attribute vec4 arg;varying vec2 v;uniform vec2 by;' + VIEW + 'void main(){v=arg.xy;gl_Position=place(pos+by);}',
      HEAD + 'varying vec2 v;uniform float alpha;uniform vec2 span;void main(){float c=abs(v.y)/1.12;float f=(1.-smoothstep(.35,1.,c))*smoothstep(span.x,span.x+2.5,v.x)*(1.-smoothstep(span.y-3.,span.y,v.x));gl_FragColor=vec4(vec3(.23,.10,.07)*f*alpha,f*alpha);}');
    G.pool = compile(HEAD + 'attribute vec2 pos,uv;varying vec2 v;' + VIEW + 'void main(){v=uv;gl_Position=place(pos);}',
      HEAD + 'varying vec2 v;uniform float alpha;void main(){float a=1.-smoothstep(0.,1.,length(v));a*=a*alpha;gl_FragColor=vec4(vec3(.27,.105,.047)*a,a);}');
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    // A filtered pyramid removes subpixel sparkle in the embroidery,
    // eyes and jacket buttons. Stop before adjacent atlas regions bleed.
    if(gl.TEXTURE_MAX_LEVEL!==undefined){
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,2);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    }
    const buf = (data, how, kind = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, data, how); return b; };
    for (const m of meshes) { m.bp = buf(m.pos, gl.DYNAMIC_DRAW); m.bs = buf(m.shade, gl.DYNAMIC_DRAW); m.bu = buf(m.uv, gl.STATIC_DRAW); m.bi = buf(new Uint16Array(m.idx), gl.STATIC_DRAW, gl.ELEMENT_ARRAY_BUFFER); }
    for (const A of Object.values(arms)) { A.bp = buf(A.pos, gl.DYNAMIC_DRAW); A.ba = buf(A.arg, gl.STATIC_DRAW); A.bi = buf(new Uint16Array(A.idx), gl.STATIC_DRAW, gl.ELEMENT_ARRAY_BUFFER); }
    G.quad=buf(new Float32Array(8),gl.DYNAMIC_DRAW);
    G.quadUV=buf(new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    G.rose=compile(HEAD+'attribute vec2 pos,uv,shade;varying vec2 v,s;'+VIEW+'void main(){v=uv;s=shade;gl_Position=place(pos);}',
      HEAD+'varying vec2 v,s;uniform sampler2D tex;void main(){vec4 c=texture2D(tex,v)*s.y;gl_FragColor=vec4(min(c.rgb*s.x,vec3(c.a)),c.a);}');
    G.roseBuf=buf(roseData,gl.DYNAMIC_DRAW);
    G.roseIndex=buf(roseIndex,gl.STATIC_DRAW,gl.ELEMENT_ARRAY_BUFFER);
    gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    // A phone can report a picture as loaded and still upload nothing, so look for his jacket.
    const [jx, jy, jw, jh] = RIG.parts.g_jacket.r, fb = gl.createFramebuffer(), dot = new Uint8Array(4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.readPixels(jx + (jw >> 1), jy + (jh >> 1), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb);
    if (!dot[3] && !gl.isContextLost()) throw Error('the artwork did not arrive');
    return gl.getError() === gl.NO_ERROR || gl.isContextLost();
  }
  const attr = (loc, b, n) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0); };
  const send = (b, data) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data); };
  function begin(p) { for (let i = 0; i < 3; i++) gl.disableVertexAttribArray(i); gl.useProgram(p.p); return p; }
  const rectOf = n => { const r = RIG.strips[n], [w, h] = RIG.atlas; return [r[0] / w, (r[1] + .5) / h, r[2] / w, ROWS / h]; };
  function limb(A, view, to) {
    const p = begin(G.limb);
    gl.uniform4fv(p.ra, rectOf(view[0])); gl.uniform4fv(p.rb, rectOf(view[1])); gl.uniform2f(p.span, 0, to); gl.uniform1f(p.how, smooth(0, 1, A.w));
    attr(p._pos, A.bp, 2); attr(p._arg, A.ba, 4); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, A.bi); gl.drawElements(gl.TRIANGLES, A.idx.length, gl.UNSIGNED_SHORT, 0);
  }
  function cast(A, from, to, x, y, alpha) {
    const p = begin(G.cast); gl.blendFuncSeparate(gl.DST_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    gl.uniform2f(p.by, x, y); gl.uniform1f(p.alpha, alpha); gl.uniform2f(p.span, from, to);
    attr(p._pos, A.wide, 2); attr(p._arg, A.ba, 4); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, A.bi); gl.drawElements(gl.TRIANGLES, A.idx.length, gl.UNSIGNED_SHORT, 0);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  function cloth(m, alpha = 1) {
    const p = begin(G.cloth); gl.uniform1f(p.alpha, alpha); send(m.bp, m.pos); if(m.name && m.name!=='g_head')send(m.bs, m.shade);
    attr(p._pos, m.bp, 2); attr(p._uv, m.bu, 2); attr(p._shade, m.bs, 1); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.bi); gl.drawElements(gl.TRIANGLES, m.idx.length, gl.UNSIGNED_SHORT, 0);
  }
  function upload(A) {
    send(A.bp, A.pos);
    // A softer, wider copy of the arm, smoothed along its length, casts the shadow.
    const n = COLS.length, q = A.q || (A.q = new Float32Array(NR * 4)); A.soft = A.soft || new Float32Array(A.n * 2);
    for (let i = 0; i < NR; i++) for (let j = 0; j < 4; j++) q[i * 4 + j] = A.row[i][j] * (j > 1 ? 1.45 : 1);
    for (let pass = 0; pass < 10; pass++) for (let j = 0; j < 4; j++) { let l = q[j]; for (let i = 1; i < NR - 1; i++) { const k = i * 4 + j, o = q[k]; q[k] = (l + 2 * o + q[k + 4]) / 4; l = o; } }
    for (let i = 0; i < NR; i++) for (let j = 0; j < n; j++) { const k = (i * n + j) * 2; A.soft[k] = q[i * 4] + q[i * 4 + 2] * COLS[j]; A.soft[k + 1] = q[i * 4 + 1] + q[i * 4 + 3] * COLS[j]; }
    if (!A.wide) { A.wide = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, A.wide); gl.bufferData(gl.ARRAY_BUFFER, A.soft, gl.DYNAMIC_DRAW); } else send(A.wide, A.soft);
  }
  function drawArm(A) {
    const near = A.joints[2][2], bride = A.who === 'b';
    upload(A);
    cast(A, bride ? 3 : 2, 21, bride ? 1.0 : 1.4, 1.6 + near * .03, bride ? .30 : .26);
    // His hands slide under the cuff; hers carry the bracelet over the wrist.
    if (!bride) for (const [h, a] of A.shown) cloth(h, a);
    const edge=sin(PI*A.m.half);
    limb(A,A.view,!bride ? 13.96 : A.id==='bi' ? 15.3 : 13.7+1.6*smooth(.0,.86,edge));
    if (bride) for (const [h, a] of A.shown) cloth(h, a);
  }
  // The complete shower is one indexed draw and one buffer update.
  const roseData=new Float32Array(32*4*6), roseIndex=new Uint16Array(32*6);
  for(let i=0;i<32;i++){const a=i*4;roseIndex.set([a,a+1,a+2,a+2,a+1,a+3],i*6);}
  function paintRoses(list) {
    const p=begin(G.rose), [W,H]=RIG.atlas;
    let n=0;
    for(const [art,x,y,r,tilt,flip,a,palm] of list) {
      const [u,v,w,h]=RIG.petals[art], c=cos(tilt), s=sin(tilt);
      // Seen edge-on a petal still has a little thickness, or it breaks up into dots.
      const f=(flip<0?-1:1)*max(.7,abs(r*.77*flip)), light=.81+.23*smooth(-.20,.20,flip);
      for(let k=0;k<4;k++){
        const i=k&1,j=k>>1;
        let dx=c*(2*i-1)*r-s*(2*j-1)*f, dy=s*(2*i-1)*r+c*(2*j-1)*f;
        if(palm){
          const l=dx*palm.ux+dy*palm.uy, m=(dy*palm.ux-dx*palm.uy)*palm.face;
          dx=palm.ux*l-palm.uy*m; dy=palm.uy*l+palm.ux*m;
        }
        roseData[n++]=x+dx;roseData[n++]=y+dy;
        roseData[n++]=(u+i*w)/W;roseData[n++]=(v+j*h)/H;
        roseData[n++]=light;roseData[n++]=a;
      }
    }
    send(G.roseBuf,roseData);
    for(const attr of [p._pos,p._uv,p._shade]) gl.enableVertexAttribArray(attr);
    gl.vertexAttribPointer(p._pos,2,gl.FLOAT,false,24,0);
    gl.vertexAttribPointer(p._uv,2,gl.FLOAT,false,24,8);
    gl.vertexAttribPointer(p._shade,2,gl.FLOAT,false,24,16);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,G.roseIndex);
    gl.drawElements(gl.TRIANGLES,list.length*6,gl.UNSIGNED_SHORT,0);
  }
  function paint(S) {
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    let p = begin(G.pool);
    attr(p._uv, G.quadUV, 2);
    for (const [x, y, w, h, a] of S.shades) { send(G.quad, new Float32Array([x - w, y - h, x + w, y - h, x - w, y + h, x + w, y + h])); attr(p._pos, G.quad, 2); gl.uniform1f(p.alpha, a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    const front = S.feet.A.z > S.feet.B.z ? 'A' : 'B', back = front === 'A' ? 'B' : 'A';
    for (const k of [back, front]) { cloth(M['g_shoe' + k]); cloth(M['g_leg' + k]); }
    cloth(M.g_jacket); cloth(M.g_head); drawArm(arms.gb); drawArm(arms.ga);
    cloth(M.b_body); cloth(M.b_head); drawArm(arms.bi); drawArm(arms.bo);
    if(S.fall.length) paintRoses(S.fall);
  }
  // Drawn at the screen's own resolution. If a device cannot keep up, the
  // drawing gets a little coarser rather than the movement less smooth.
  let detail = 1, before = 0, slow = 0, seen = 0;
  function pace() {
    const now = performance.now(), dt = now - before; before = now;
    if (dt > 150 || dt <= 0) return;
    seen++; slow = slow * .88 + (dt > 25 ? .12 : 0);
    if (seen > 14 && slow > .6 && detail > .4 && canvas.width > 460) { detail *= .75; slow = 0; seen = 0; fit(); }
  }
  function fit() {
    if (!live) return false;
    const r = canvas.getBoundingClientRect(), d = max(1, clamp(window.devicePixelRatio || 1,1.65,2.6) * detail), w = max(1, round(r.width * d)), h = max(1, round(r.height * d));
    if (canvas.width === w && canvas.height === h) return false;
    canvas.width = w; canvas.height = h; return true;
  }
  fit();
  let ok = false;
  try { ok = setup(); } catch (e) { if (window.console) console.warn('The couple is shown as a still portrait: ' + e.message); }
  if (!ok) return portraitOnly();
  scatter();
  function fallback(){if(live) canvas.parentElement.classList.add('flat-portrait')}
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();lost=true;fallback();
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    for(const A of Object.values(arms)) A.wide=null;
    try {
      if(!setup()) return;
      lost=false;
      if(last)render(...last);
      if(live)canvas.parentElement.classList.remove('flat-portrait');
    } catch(e){lost=true;fallback();}
  });
  if(live && window.ResizeObserver) new ResizeObserver(()=>{
    if(fit() && last)render(...last);
  }).observe(canvas);
  // When 3D is unavailable, use a still of the actual gesture for each
  // control. These frames are exported from this rig and loaded on demand.
  function portraitOnly(){
    fallback();
    const normal=still?.getAttribute('src');
    function show(action) {
      if(!still || !live)return;
      const target=still.dataset[action]||normal;
      if(still.getAttribute('src')!==target)still.src=target;
    }
    show.staticOnly=true;
    return show;
  }
  function render(action, t, seconds) {
    last = [action, t, seconds];
    if(lost)return;
    if (live && seconds !== undefined) pace();
    const S = scene(action, clamp(t === undefined ? 1 : t, 0, 1), seconds);
    if (!lost && !gl.isContextLost()) paint(S);
    render.state = S;
  }
  Object.assign(render, {arms, meshes: M, petals, pose: scene});
  return render;
}
export const durations = {walk: 3150, bless: 3700, flowers: 4500};
// The moment shown for each gesture when motion is paused or reduced.
export const heldAt = {bless: .48, flowers: .318};
