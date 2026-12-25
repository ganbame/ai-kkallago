// 앱이 떨어지는 무대의 움직임. 두 곳에서 쓴다
//   첫 화면: 연극(lib/play.ts)이 끝나면 쓸 수 있는 앱은 일어나 제목 둘레를 돌고, 끝난 앱만 바닥에 남는다
//   받은 답: 글 속에 끼운 아이콘 가운데 끝난 앱만 글에서 빠져 떨어진다 (data-slot 자리에서 출발)
// 떨어진 앱은 바닥에 부딪혀 구르고, 손으로 집어 던질 수 있다
type Body = {
  id: string; el: HTMLElement; tag: HTMLElement; shadow: HTMLElement; u: number;
  on: boolean; hit: boolean; held: boolean; still: number; goal: number; tw: number; tilt: number; // tw: 바닥에 적는 말의 폭, tilt: 멈춘 뒤의 기울기
  x: number; y: number; a: number; vx: number; vy: number; w: number; s: number; // 자리, 기울기, 속도, 회전 속도, 크기
};
type Mover = { el: HTMLElement; id: string; dead: boolean; i: number; u: number; to: number; ox: number; oy: number; ovx: number; ovy: number; nm: HTMLElement | null; nw: number; nu: number; q: number; to2: number; named: boolean; here: boolean; grow: number }; // q: 적게 담았을 때 한 줄에서의 자리, here: 연극에서 이미 나온 앱, grow: 그때 더 컸던 만큼
export type Pose = { x: number; y: number; s: number; a: number };
// from: 연극이 끝났을 때 앱들이 있던 자리, floor: 그때의 바닥 높이, lie: 끝난 앱이 똑바로 서지 않고 비스듬히 기운다
export type StageOptions = { calm: boolean; wait: number; delay: number; from?: Record<string, Pose>; floor?: number; lie?: boolean; onDark: (dark: boolean) => void; onHit: () => void; onOpen: (id: string, el: HTMLElement) => void };

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const pop = (x: number) => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2; // 살짝 커졌다가 제 크기로
const SHAKE = 260, GAP = 460; // 떨어지기 전에 버티며 떠는 시간, 다음 앱이 떨어지기까지의 시간
export const TILT = (13 * Math.PI) / 180; // 기울어도 앱 이름이 읽히는 만큼
// 기울어진 네모가 바닥에 닿을 때 가운데의 높이. 모서리가 둥글어서 조금 낮다
export const rise = (s: number, a: number) => { const r = s * 0.225; return (s / 2 - r) * (Math.abs(Math.sin(a)) + Math.abs(Math.cos(a))) + r; };
// 바닥에 있는 앱의 크기. 연극과 고리가 같은 크기를 쓴다
export const floorSize = (W: number, H: number) => (W < 720 ? clamp(H * 0.09, 50, 74) : clamp(H * 0.112, 56, 122));

export function runStage(root: HTMLElement, o: StageOptions) {
  const all = <T extends HTMLElement>(q: string) => [...root.querySelectorAll<T>(q)], one = <T extends HTMLElement>(q: string) => root.querySelector<T>(q);
  const ring: Mover[] = all('[data-app]').map((el, i, L) => ({ el, id: el.dataset.app!, dead: 'dead' in el.dataset, i, u: i / L.length, to: 0, ox: 0, oy: 0, ovx: 0, ovy: 0, nm: el.querySelector<HTMLElement>('.nm'), nw: 0, nu: 0, q: 0, to2: 0, named: false, here: false, grow: 0 }));
  const bodies: Body[] = ring.filter(r => r.dead).map(r => ({ id: r.id, el: r.el, tag: one(`[data-tag="${r.id}"]`)!, shadow: one(`[data-shadow="${r.id}"]`)!, u: r.u, on: false, hit: false, held: false, still: 0, goal: 0, tw: 0, x: 0, y: 0, a: 0, vx: 0, vy: 0, w: 0, s: 1, tilt: 0 })); if (o.lie) bodies.forEach((b, i) => { b.tilt = i % 2 ? -TILT : TILT; });
  const bodyOf = new Map(bodies.map(b => [b.id, b])), slots = new Map(bodies.map(b => [b.id, one(`[data-slot="${b.id}"]`)])), text = [...slots.values()].some(Boolean);
  const title = one('.title'), ask = one('.ask'), pool = one('.pool'), dim = one('.dim'), N = ring.length;
  // 화면을 그리는 동안에는 크기를 재지 않고, 값이 바뀐 것만 다시 쓴다. 재고 쓰기를 번갈아 하면 한 장마다 계산을 두 번 하게 된다
  const was = new Map<HTMLElement, string>(), put = (el: HTMLElement, t: string, a: number) => { const v = `${t}|${a}`; if (was.get(el) === v) return; was.set(el, v); el.style.transform = t; el.style.opacity = String(a); }, px = (v: number) => Math.round(v * 100) / 100;
  const measure = () => { for (const b of bodies) b.tw = b.tag.offsetWidth; };
  // 끝난 앱이 빠지고 나면 남은 앱들이 고르게 다시 선다
  const left = ring.filter(r => !r.dead), shift = left.length ? left.reduce((n, r, j) => n + r.u - j / left.length, 0) / left.length : 0; left.forEach((r, j) => { r.to = j / left.length + shift; });

  // 앱을 몇 개만 담으면 고리가 휑하다. 그때는 질문 아래에 한 줄로 모아 크게 보여 준다. 처음에 여섯 개가 넘으면 고리로 시작해서, 끝난 앱이 떨어진 뒤에 모인다
  const few = !text && left.length > 0 && left.length <= 4, line = few && N <= 5, mover = new Map(ring.map(r => [r.id, r])); let rowS = 0, rowY = 0, mix = line ? 1 : 0;

  // ── 자리 잡기 ──
  let W = 0, H = 0, phone = false, bare = false, s = 0, big = 0, cx = 0, cy = 0, rx = 0, ry = 0, floor = 0, length = 1, shown = -1, gathered = false, table: number[] = [];
  const bend = 2 / 3.3, pow = (v: number) => Math.sign(v) * Math.abs(v) ** bend; // 타원보다 조금 네모난 고리
  const point = (t: number) => ({ x: pow(Math.cos(t)) * rx, y: pow(Math.sin(t)) * ry });
  const along = (u: number) => { const L = (((u % 1) + 1) % 1) * length; let a = 0, b = table.length - 1; while (b - a > 1) { const c = (a + b) >> 1; if (table[c] <= L) a = c; else b = c; } return ((a + (L - table[a]) / (table[b] - table[a] || 1)) / (table.length - 1)) * 2 * Math.PI; };
  function layout() {
    const oldW = W, oldFloor = floor; W = root.clientWidth; H = root.clientHeight; phone = W < 720; cx = W / 2;
    floor = H - parseFloat(getComputedStyle(root).getPropertyValue('--floor'));
    big = text ? (phone ? Math.min(60, (W - 32) / (bodies.length * 1.14)) : 88) : floorSize(W, H);
    if (text) s = [...slots.values()].find(Boolean)!.offsetWidth;
    else {
      const top = ask!.offsetTop + ask!.offsetHeight + (phone ? 10 : 18), bottom = floor - big * (phone ? 1.08 : 1) - (o.lie ? big * 0.14 : 0); // 기운 앱은 모서리만큼 더 높다
      bare = !few && (phone ? N > 16 || H < 540 : H < 560); const label = phone ? 12.5 : clamp(W / 108, 14, 17), name = bare ? 0 : label * 1.2 + 7; root.toggleAttribute('data-bare', bare);
      s = phone ? (bare ? 58 : 64) : bare ? clamp(H * 0.108, 46, 62) : clamp(H * 0.114, 60, 124);
      for (let k = 0; k < 6; k++) { // 고리 둘레에 앱이 모두 들어갈 때까지 크기를 맞춘다. 세로로 늘어선 자리는 이름 한 줄만큼 더 벌린다
        const tall = s / (s + (name && name + 4)); ry = Math.max(60, (bottom - top - s - name) / 2); rx = phone ? W / 2 - s / 2 - 8 : Math.min(W / 2 - s * 0.72, H * 0.9);
        table = [0]; let p = point(0); for (let i = 1; i <= 360; i++) { const q = point((i / 360) * 2 * Math.PI); table.push(table[i - 1] + Math.hypot(q.x - p.x, (q.y - p.y) * tall)); p = q; }
        length = table.at(-1)!; s = Math.min(s, length / ((N - bodies.length * 0.6) * (phone ? 1.2 : 1.3)));
      }
      cy = top + s / 2 + ry; root.style.setProperty('--name', `${label}px`); for (const r of ring) { r.nw = bare ? r.nm?.offsetWidth ?? 0 : 0; r.named = false; r.nm?.classList.remove('on'); }
      // 제목이 고리 안에 들어가게 글자 크기를 맞춘다
      if (few) {
        const n = line ? N : left.length, gap = phone ? 18 : 44; rowS = Math.min(line ? (phone ? 84 : clamp(H * 0.15, 84, 140)) : s, (W - 28) / n - gap); rowY = top + rowS / 2;
        const seat = (i: number, n: number) => (i - (n - 1) / 2) * (rowS + gap); left.forEach((r, j) => { r.to2 = seat(j, left.length); }); if (line) ring.forEach(r => { r.q = o.calm || gathered ? r.to2 : seat(r.i, N); }); else left.forEach(r => { r.q = r.to2; });
      }
      const low = line ? top + rowS + name : 0, room = line ? bottom - low - 14 : 2 * ry - s - name - (phone ? (bare ? 40 : W < 375 ? 34 : 14) : 30); let fit = 1; title!.style.setProperty('--fit', '1');
      for (let k = 0; k < 3 && title!.offsetHeight > room; k++) { fit = Math.max(0.6, fit * (room / title!.offsetHeight) * 0.99); title!.style.setProperty('--fit', String(fit)); }
      title!.style.top = `${line ? (low + bottom) / 2 : cy + name / 2 + (bare ? 9 : 0)}px`;
    }
    root.style.setProperty('--s', `${s}px`); measure(); shown = -1;
    const n = bodies.length, tight = !!text && phone && W / n < 112, gap = tight ? (W - 40 - big) / (n - 1) : phone ? Math.min(W / n, 150) : Math.min(W / (n + 1), 340); root.toggleAttribute('data-tight', tight);
    bodies.forEach((b, k) => { b.goal = cx + (k - (n - 1) / 2) * gap; if (oldW && b.on) { b.x = b.held ? (b.x * W) / oldW : b.goal; b.y += floor - oldFloor; b.still = 0; } });
  }
  layout(); const falls = bodies.filter(b => !o.from?.[b.id]); // 아직 떨어지지 않은 끝난 앱
  let gone = false; if (document.fonts?.status === 'loading') document.fonts.ready.then(() => { if (gone) return; layout(); if (o.calm) frame(performance.now()); }); // 글꼴이 늦게 오면 글자 폭이 달라진다
  const watch = new ResizeObserver(() => { if (root.clientWidth !== W || root.clientHeight !== H) { layout(); if (o.calm) frame(performance.now()); } }); watch.observe(root);

  // ── 움직임 ──
  let turn = 0.75 - (bodies[0]?.u ?? 0) - (bodies.length > 1 ? 0.5 * (bodies[1].u - bodies[0].u) : -0.04); // 끝난 앱이 위쪽 잘 보이는 자리에서 떨어지게
  let spin = 0, jolt = 0, joltV = 0, light = W / 2, lit: Body | undefined = bodies[0], t0 = 0, last = 0, raf = 0, paused = false; const later: number[] = [];
  let drag: null | { pointer: number; moved: number; body?: Body; el?: HTMLElement; x: number; y: number } = null;
  function start(r: { id: string; u: number }) { // 떨어지기 전의 자리
    const slot = slots.get(r.id);
    if (text) { const a = slot!.getBoundingClientRect(), b = root.getBoundingClientRect(); return { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2, k: 1 }; }
    const th = along(r.u + turn), p = point(th), at = { x: cx + p.x * (1 + jolt), y: cy + p.y * (1 + jolt), k: 0.92 - 0.08 * Math.cos(th - 0.7) }; if (!mix) return at;
    const m = mover.get(r.id)!, bob = o.calm ? 0 : Math.sin(last / 900 + m.i * 1.4) * 4; return { x: at.x + (cx + m.q - at.x) * mix, y: at.y + (rowY + bob - jolt * 60 - at.y) * mix, k: at.k + (rowS / s - at.k) * mix };
  }
  let sink = 0; // 아래 띠가 커지면 바닥이 올라온다. 그만큼을 한 번에 뛰지 않고 따라 올라오게 한다
  if (o.floor) sink = o.floor - floor;
  // 연극에서 넘어진 앱은 그 자리에서 이어 받고, 서 있던 앱은 고리의 제자리로 날아오른다
  for (const [id, p] of Object.entries(o.from ?? {})) {
    const b = bodyOf.get(id), r = mover.get(id); if (b) { Object.assign(b, { ...p, on: true, hit: true, still: 99, tilt: p.a }); b.el.classList.add('fell'); b.tag.classList.add('on'); }
    else if (r) { const at = start(r); Object.assign(r, { here: true }, o.calm ? {} : { ox: p.x - at.x, oy: p.y - at.y, grow: p.s / s - at.k }); }
  }
  if (o.from && !falls.length) later.push(window.setTimeout(o.onHit, o.calm ? 0 : 900)); // 더 떨어질 앱이 없으면 바로 제목을 마저 적는다
  const gravity = () => clamp(H * 3.3, 1500, 3400);
  function drop(b: Body, k: number) {
    const p = start(b), g = gravity(), hop = 0.13 * Math.sqrt(g * 900), air = (hop + Math.sqrt(hop * hop + 2 * g * Math.max(40, floor - big * 0.62 - p.y))) / g, side = b.goal >= p.x ? 1 : -1;
    Object.assign(b, { on: true, x: p.x, y: p.y, s: s * p.k, vx: ((b.goal - p.x) / air) * 0.88, vy: -hop, a: side * 0.08, w: (side * (0.4 + 0.1 * (k % 2))) / air }); // 닿을 때 30도쯤 기울어 모서리부터 부딪힌다
    b.el.classList.add('fell'); lit = b; if (k === 0) o.onDark(true);
  }
  function landed(b: Body) {
    b.hit = true; b.tag.classList.add('on'); later.push(window.setTimeout(() => { joltV = -0.6; }, 45)); o.onHit();
    if (bodies.every(x => x.hit)) later.push(window.setTimeout(() => o.onDark(false), 260));
  }
  function step(b: Body, dt: number) {
    const h = b.s / 2;
    if (drag?.body === b) { b.vx = clamp((drag.x - b.x) * 26, -3200, 3200); b.vy = clamp((drag.y - b.y) * 26, -3200, 3200); b.w += (-Math.sin(b.a) * 30 - b.w * 8) * dt; b.still = 0; }
    else { b.vy += gravity() * dt; if (b.hit && !b.held) { b.vx += ((b.goal - b.x) * 60 - b.vx * 15) * dt; b.w = clamp(b.w + (-b.a * 70 - b.w * 5) * dt, -4.2, 4.2); } } // 스스로 떨어진 앱만 제자리로 미끄러진다. 손으로 던진 앱은 멈춘 곳에 둔다
    b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt;
    if (b.x < h) { b.x = h; b.vx = Math.abs(b.vx) * 0.15; } if (b.x > W - h) { b.x = W - h; b.vx = -Math.abs(b.vx) * 0.15; } if (b.y < h) { b.y = h; b.vy = Math.abs(b.vy) * 0.3; }
    // 네 모서리가 바닥을 치는 힘과 마찰
    const c = Math.cos(b.a), q = Math.sin(b.a), r = h * 0.84, I = (b.s * b.s) / 6; let deep = 0;
    for (const [i, j] of [[-r, -r], [r, -r], [r, r], [-r, r]]) {
      const X = i * c - j * q, Y = i * q + j * c + (h - r), pen = b.y + Y - floor; if (pen <= 0) continue; deep = Math.max(deep, pen);
      const vy = b.vy + b.w * X, vx = b.vx - b.w * Y; if (vy <= 0) continue;
      if (!b.hit && vy > 200) landed(b);
      const grip = b.held ? 0.55 : 0.08, J = ((1 + (vy > 150 ? 0.52 : 0)) * vy) / (1 + (X * X) / I), F = clamp(vx / (1 + (Y * Y) / I), -grip * J, grip * J);
      b.vy -= J; b.w -= ((J * X) / I) * (b.held ? 1 : 0.62); b.vx -= F; b.w += (F * Y) / I;
    }
    if (deep) { b.y -= deep * 0.9; b.vx *= b.held ? 0.95 : 1; b.w *= 0.965; } // 던진 앱은 벽에 부딪혀도 멀리 가지 않고 던진 쪽에 남는다
    const flat = Math.round(b.a / (Math.PI / 2)) * (Math.PI / 2), slow = Math.abs(b.vx) + Math.abs(b.vy) < 60 && Math.abs(b.a - flat) < 0.12; // 거의 멈추면 가까운 면으로 눕힌다
    if (deep && slow) { b.a += (flat - b.a) * 0.2; b.w *= 0.7; if (b.held) b.vx *= 0.8; const lean = o.lie && !b.held; if ((b.held || lean || Math.abs(b.goal - b.x) < 0.6) && ++b.still > (lean ? 8 : 60)) Object.assign(b, { a: flat, vx: 0, vy: 0, w: 0, y: floor - h, still: 61 }); } else b.still = 0;
  }
  function apart() { // 떨어진 앱끼리, 던진 앱과 도는 앱이 부딪힌다
    for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
      const a = bodies[i], b = bodies[j]; if (!a.on || !b.on) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, min = (a.s + b.s) * 0.52; if (d >= min) continue;
      const nx = dx / d, ny = dy / d, p = (min - d) / 2, v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (drag?.body !== a) { a.x -= nx * p; a.y -= ny * p; } if (drag?.body !== b) { b.x += nx * p; b.y += ny * p; }
      if (v < 0) { a.vx += v * nx * 0.7; a.vy += v * ny * 0.7; b.vx -= v * nx * 0.7; b.vy -= v * ny * 0.7; } a.still = b.still = 0;
    }
    if (!text) for (const b of bodies) if (b.held && b.still < 61) for (const r of left) { const p = start(r), dx = p.x + r.ox - b.x, dy = p.y + r.oy - b.y, d = Math.hypot(dx, dy) || 1, min = (s + b.s) * 0.5; if (d < min) { const f = (min - d) * 9; r.ovx += (dx / d) * f; r.ovy += (dy / d) * f; } }
  }
  function frame(now: number) {
    raf = 0; if (!o.calm && last && !drag && now - last < 10) { raf = requestAnimationFrame(frame); return; } // 1초에 120번 그리는 화면에서도 60번만 계산한다
    t0 ||= now; const T = o.calm ? 1e6 : now - t0, dt = Math.min(0.034, (now - (last || now)) / 1000); last = now;
    if (!o.calm && !(drag && !drag.body)) turn += dt * 0.0125 + spin * dt; spin *= Math.exp(-dt * 2.2);
    joltV += (-jolt * 260 - joltV * 13) * dt; jolt += joltV * dt;
    falls.forEach((b, k) => {
      if (b.on || T < o.delay + k * GAP) return; if (!o.calm) return drop(b, k);
      Object.assign(b, { on: true, hit: true, s: big, x: b.goal, y: floor - big / 2, a: b.tilt, still: 99 }); b.el.classList.add('fell'); b.tag.classList.add('on');
    });
    sink *= o.calm ? 0 : Math.exp(-dt * 7);
    if (o.lie) for (const b of bodies) if (b.on && b.still > 60 && drag?.body !== b) { // 멈춘 앱은 제자리로 비켜서서 비스듬히 기운다
      const e = o.calm ? 1 : 1 - Math.exp(-dt * 6), flat = Math.round(b.a / (Math.PI / 2)) * (Math.PI / 2); if (!b.held) b.x += (b.goal - b.x) * e;
      b.a += (flat + b.tilt - b.a) * e; b.y = floor + sink - rise(o.calm ? big : b.s, b.a);
    }
    if (!o.calm) for (let i = 0; i < 4; i++) { for (const b of bodies) if (b.on && (b.still < 61 || drag?.body === b)) step(b, dt / 4); apart(); }
    if (o.calm || (bodies.length && bodies.every(b => b.on) && T > o.delay + 900)) { const e = o.calm ? 1 : 1 - Math.exp(-dt * 1.5); gathered = true; for (const r of left) { r.u += (r.to - r.u) * e; r.q += (r.to2 - r.q) * e; } if (few) mix += (1 - mix) * e; }
    for (const r of ring) {
      const b = bodyOf.get(r.id);
      if (b?.on) { b.s += (big - b.s) * (o.calm ? 1 : Math.min(1, dt * 6)); put(r.el, `translate3d(${px(b.x - s / 2)}px,${px(b.y - s / 2)}px,0) rotate(${b.a.toFixed(4)}rad) scale(${(b.s / s).toFixed(4)})`, 1); continue; }
      r.ovx += (-r.ox * 120 - r.ovx * 11) * dt; r.ovy += (-r.oy * 120 - r.ovy * 11) * dt; r.ox += r.ovx * dt; r.oy += r.ovy * dt;
      const p = start(r), g = o.calm || text || r.here ? 1 : clamp((T - o.wait - r.i * 34) / 620, 0, 1), k = p.k * (g ? pop(g) : 0) + (r.grow *= o.calm ? 0 : Math.exp(-dt * 6)), wait = b ? clamp(1 - (o.delay + falls.indexOf(b) * GAP - T) / SHAKE, 0, 1) : 0, sway = Math.sin(T * 0.055) * wait;
      put(r.el, `translate3d(${px(p.x + r.ox - s / 2 + sway * 3)}px,${px(p.y + r.oy - s / 2)}px,0) rotate(${(sway * 0.075 + wait * 0.05).toFixed(4)}rad) scale(${k.toFixed(4)})`, g ? 1 : 0);
      const u = Math.round(50 / p.k) / 50; if (r.nm && u !== r.nu) { r.nu = u; r.nm.style.transform = `scale(${u})`; } // 아이콘이 작아져도 이름은 같은 크기로 보인다
    }
    // 앱이 많아 이름을 다 못 적을 때는 고리 맨 위를 지나는 앱만 이름을 켠다. 이미 켜진 이름과 겹치면 기다린다
    if (bare && !phone && !text) { // 휴대폰에서는 몇 개만 이름이 보이면 빠진 것처럼 보여서 모두 감춘다
      const L = left.map(r => ({ r, p: point(along(r.u + turn)) })), high = (y: number, k: number) => y < -ry * k;
      for (const { r, p } of L) if (r.named && !(high(p.y, 0.95) && Math.abs(p.x) + r.nw / 2 < W / 2 - 4)) { r.named = false; r.nm!.classList.remove('on'); }
      for (const { r, p } of [...L].sort((a, b) => Math.abs(a.p.x) - Math.abs(b.p.x))) if (!r.named && r.nm && high(p.y, 0.965) && Math.abs(p.x) + r.nw / 2 < W / 2 - 10 && (o.calm || T > o.wait + r.i * 34 + 620) && !L.some(x => x.r.named && Math.abs(x.p.x - p.x) < (x.r.nw + r.nw) / 2 + 8)) { r.named = true; r.nm.classList.add('on'); }
    }
    // 끝난 때는 바로 앞 바닥에 적힌다. 서로 겹치면 옆으로 비킨다
    const L = bodies.filter(b => b.on).sort((a, b) => a.x - b.x).map(b => ({ b, x: b.x, w: b.tw / 2 + (phone ? 5 : 10) }));
    for (let k = 0; k < 6; k++) { for (let i = 1; i < L.length; i++) { const over = L[i - 1].x + L[i - 1].w + L[i].w - L[i].x; if (over > 0) { L[i - 1].x -= over / 2; L[i].x += over / 2; } } for (const l of L) l.x = clamp(l.x, l.w, W - l.w); }
    for (const { b, x } of L) { const up = clamp((floor - b.y - b.s / 2) / (H * 0.6), 0, 1); const at = `translate3d(${px(x - b.tw / 2)}px,${px(floor + sink)}px,0)`; if (was.get(b.tag) !== at) { was.set(b.tag, at); b.tag.style.transform = at; } put(b.shadow, `translate3d(${px(b.x)}px,${px(floor + sink)}px,0) scale(${((b.s / 100) * (1 + up * 0.9)).toFixed(3)})`, px(1 - up * 0.85)); }
    if (lit || shown < 0) { if (!lit) light = W / 2; light += ((lit?.on ? lit.x : light) - light) * (o.calm ? 1 : 1 - Math.exp(-dt * 7)); if (Math.abs(light - shown) > 0.4) { shown = light; if (pool) pool.style.transform = `translate3d(${px(light - 280)}px,0,0)`; if (dim) dim.style.transform = `translate3d(${px(light - W)}px,0,0)`; } }
    if (!o.calm && !paused) raf = requestAnimationFrame(frame);
  }
  if (o.from) frame(performance.now()); else raf = requestAnimationFrame(frame); // 연극에서 이어질 때는 한 장도 비지 않게 바로 그린다

  // ── 손 ── 떨어진 앱은 집어 던지고, 빈 곳이나 도는 앱을 밀면 고리가 돈다. 거의 안 움직였으면 누른 것이다
  let movedAt = 0, ate = false;
  const local = (e: PointerEvent) => { const r = root.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const down = (e: PointerEvent) => {
    ate = false; movedAt = 0; if (e.button || drag) return; const t = e.target as HTMLElement; if (t.closest('.ask,.go,.quick,[data-tag]')) return;
    const el = t.closest<HTMLElement>('[data-app]') ?? undefined, b = el && bodyOf.get(el.dataset.app!), body = b?.on ? b : undefined; if (text && !body) return;
    drag = { pointer: e.pointerId, moved: 0, body, el, ...local(e) }; if (body) { root.setAttribute('data-grab', ''); body.still = 0; }
  };
  const move = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.pointer) return; const p = local(e), dx = p.x - drag.x, dy = p.y - drag.y; drag.moved += Math.hypot(dx, dy); drag.x = p.x; drag.y = p.y;
    if (drag.moved < 7) return; if (!root.hasPointerCapture(e.pointerId)) root.setPointerCapture(e.pointerId); if (drag.body) { drag.body.held = drag.body.hit = true; return; }
    const X = p.x - cx, Y = p.y - cy, du = (X * dy - Y * dx) / Math.max(90, Math.hypot(X, Y)) / length, dt = Math.max(0.008, (e.timeStamp - (movedAt || e.timeStamp - 16)) / 1000); turn += du; spin = clamp(spin * 0.7 + (du / dt) * 0.3, -1.2, 1.2); movedAt = e.timeStamp;
  };
  const up = (e: PointerEvent) => { if (!drag || e.pointerId !== drag.pointer) return; ate = drag.moved >= 7; drag = null; root.removeAttribute('data-grab'); };
  const over = (e: PointerEvent) => { const id = (e.target as HTMLElement).closest<HTMLElement>('.fell,[data-tag]'), b = id && bodyOf.get(id.dataset.app ?? id.dataset.tag!); if (b?.on) lit = b; };
  const click = (e: MouseEvent) => { const el = (e.target as HTMLElement).closest<HTMLElement>('[data-app],[data-tag]'); if (!el) return; if (ate) { e.preventDefault(); ate = false; return; } if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); const id = el.dataset.app ?? el.dataset.tag!; o.onOpen(id, ring.find(r => r.id === id)!.el); };
  const never = (e: Event) => e.preventDefault(), on = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, pointerover: over, click, dragstart: never } as Record<string, (e: never) => void>;
  for (const [k, f] of Object.entries(on)) root.addEventListener(k, f as EventListener);
  return {
    pause(v: boolean) { if (v === paused) return; paused = v; last = 0; if (!v && !raf && !o.calm) raf = requestAnimationFrame(frame); },
    end() { gone = true; cancelAnimationFrame(raf); later.forEach(clearTimeout); watch.disconnect(); for (const [k, f] of Object.entries(on)) root.removeEventListener(k, f as EventListener); },
  };
}
