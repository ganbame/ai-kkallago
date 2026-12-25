// 첫 화면의 짧은 연극. AI가 추천한 앱이 '깔래요' 단추 위에 떠 있고, 누르면 단추가 문처럼 열려 바닥으로 떨어진다
//   쓸 수 있는 앱은 그대로 선다. 끝난 앱은 멀쩡히 섰다가 불이 꺼지며 기운다
// 첫 앱만 3초 뒤 저절로 깔리고, 다음 앱부터는 눌러야 깔린다. 세 번이면 끝나고, 그 자리 그대로 lib/stage.ts의 고리로 넘어간다
// 움직임 줄이기 설정에서는 이 연극 없이 바로 결과 화면이 나온다(components/Stage.tsx)
import { TILT, floorSize, rise, type Pose } from './stage.ts';

export type Step = 'enter' | 'wait' | 'fall' | 'told' | 'end'; // 위에서 내려옴, 선반에서 기다림, 떨어짐, 드러남, 막이 내림
export type PlayOptions = { cast: { id: string; dead: boolean }[]; onStep: (act: number, step: Step) => void; onDark: (dark: boolean) => void; onOpen: (id: string, el: HTMLElement) => void };
type Actor = Pose & { id: string; dead: boolean; el: HTMLElement; tag: HTMLElement; shadow: HTMLElement; vy: number; down: boolean; side: number; tw: number; fit: number }; // side: 넘어지는 쪽, tw: 바닥에 적는 말의 폭, fit: 드러난 말 아래 남는 자리에 맞는 크기

const BEAT = 300, TIP = 260; // 멀쩡히 서 있는 시간, 기울기 시작해서 정체가 드러나기까지의 시간
const HOLD = { dead: 3600, live: 2300 }, READ = { dead: 2400, live: 1300 }; // 드러난 말을 읽는 시간, 다시 눌러 넘길 수 있게 되는 때. 두 번 누른 손에 말이 사라지지 않게 한다
const AUTO = 3000; // 아무도 손대지 않으면 첫 앱만 저절로 깔린다. 누르지 않는 사람도 첫 반전은 본다
const PULL = 52; // 이만큼 아래로 끌면 선반이 열린다
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), px = (v: number) => Math.round(v * 100) / 100;

export function runPlay(root: HTMLElement, o: PlayOptions) {
  const one = <T extends HTMLElement>(q: string) => root.querySelector<T>(q)!, seat = one('.seat'), shelf = one('.shelf'), pool = one('.pool'), dim = one('.dim');
  const lean = (b: Actor, ms: number) => { const t = ms / 1000; b.a = b.side * TILT * (1 - Math.exp(-4.6 * t) * Math.cos(12.5 * t)); b.y = floor - rise(b.s, b.a); }; // 휘청하고 넘어갔다가 비스듬히 멈춘다. 이름이 읽히게 다 눕히지는 않는다
  const cast: Actor[] = o.cast.map(({ id, dead }, i) => ({ id, dead, el: one(`[data-app="${id}"]`), tag: one(`[data-tag="${id}"]`), shadow: one(`[data-shadow="${id}"]`), x: 0, y: 0, s: 1, a: 0, vy: 0, down: false, side: i ? -1 : 1, tw: 0, fit: 0 }));
  let W = 0, H = 0, floor = 0, size = 1, small = 1, seatX = 0, seatY = 0, shelfY = 0; // 선반 위 앱의 크기와 자리, 바닥에서 비켜난 앱의 크기
  let act = 0, step: Step = 'wait', clock = 0, ground = 0, dark = false, touched = false, paused = false, raf = 0, last = 0;
  let dip = 0, dipV = 0, hop = 0, hopV = 0, pull = { x: 0, y: 0 }, hand: null | { id: number; x: number; y: number; moved: number } = null, ate = false;

  function layout() {
    const box = root.getBoundingClientRect(), r = seat.getBoundingClientRect(), old = floor;
    W = root.clientWidth; H = root.clientHeight; floor = H - parseFloat(getComputedStyle(root).getPropertyValue('--floor'));
    size = seat.offsetWidth; small = floorSize(W, H); seatX = r.left - box.left + r.width / 2; seatY = r.top - box.top + r.height / 2; shelfY = seatY + size / 2 + parseFloat(getComputedStyle(seat).marginBottom);
    root.style.setProperty('--s', `${size}px`); pool.style.transform = `translate3d(${W / 2 - 280}px,0,0)`; dim.style.transform = `translate3d(${-W / 2}px,0,0)`;
    cast.forEach((b, i) => { b.tw = b.tag.offsetWidth; if (b.down) { b.y += floor - old; if (i < act) b.x = slot(i); } else { b.x = seatX; b.s = size; if (step === 'wait' || i > act) b.y = seatY; } b.fit = fitOf(i, box.top); });
  }
  // 낮은 화면에서 긴 말이 드러나면 앱이 그 아래 남는 자리에 맞게 작아진다
  const fitOf = (i: number, top: number) => clamp((floor - (root.querySelectorAll('.told .big')[i].getBoundingClientRect().bottom - top) - 8) / (2 * rise(1, TILT)), 44, size);

  // 이야기가 끝난 앱은 가운데를 비우고 왼쪽, 오른쪽으로 비켜선다
  const slot = (i: number) => W / 2 + (i ? 1 : -1) * (W < 720 ? W / 3 : Math.min(W * 0.24, 330));

  function go(next: Step) { step = next; clock = 0; o.onStep(act, step); }
  function light(on: boolean) { if (dark !== on) { dark = on; o.onDark(on); } }
  function tell() { // 정체가 드러난다
    const b = cast[act]; b.down = true; b.x = W / 2;
    b.el.classList.add('down'); if (b.dead) b.el.classList.add('fell'); if (b.dead) { light(true); hopV = -190; }
    go('told');
  }
  function next() {
    light(false); if (act === cast.length - 1) return go('end');
    cast[act].el.classList.remove('hero'); cast[act].tag.classList.add('on'); act++; /* 비켜서면 이름이 바닥에 적힌다 */ const b = cast[act]; b.el.classList.add('hero'); Object.assign(b, { x: seatX, y: -size * 0.6, vy: 0, s: size }); go('enter');
  }
  // '깔래요'를 눌렀을 때. 드러난 말을 다 읽었으면 한 번 더 눌러 바로 넘어갈 수 있다
  function press() {
    if (step === 'told' && clock > READ[cast[act].dead ? 'dead' : 'live']) return next();
    if (step !== 'wait' && step !== 'enter') return; pull = { x: 0, y: 0 }; ground = 0; cast[act].vy = 0; go('fall');
  }

  function tick(dt: number) {
    clock += dt * 1000; const b = cast[act], g = clamp(H * 3.3, 1500, 3400);
    dipV += (-dip * 420 - dipV * 20) * dt; dip += dipV * dt; hopV += (-hop * 300 - hopV * 17) * dt; hop += hopV * dt; // 선반이 눌렸다 돌아오는 것, 쿵 할 때 옆 앱이 튀는 것
    if (step === 'enter') {
      b.vy += g * dt; b.y += b.vy * dt; if (b.y >= seatY && b.vy > 0) { b.y = seatY; if (b.vy > 320) b.vy *= -0.24; else { b.vy = 0; go('wait'); } }
    } else if (step === 'wait') {
      // 기다리는 동안 단추 위에서 콩콩 뛴다. 내려올 때마다 단추도 눌려서 무엇을 누를지 보인다
      const t = (clock - 600) % 1900, up = clock > 600 && t < 400 && !hand ? Math.sin((t / 400) * Math.PI) : 0, was = b.y, ty = seatY - up * size * 0.08 + pull.y; b.x += (seatX + pull.x - b.x) * Math.min(1, dt * 24); b.y = !hand ? ty : b.y + (ty - b.y) * Math.min(1, dt * 24); b.a = hand ? pull.x * 0.003 : 0;
      if (hand) { dip = Math.max(0, b.y + size / 2 - shelfY); dipV = 0; } else if (!up && was < seatY - 1) dipV = 90;
      if (act === 0 && !touched && !document.hidden && clock > AUTO) press();
    } else if (step === 'fall') {
      b.s += (b.fit - b.s) * (1 - Math.exp(-dt * 9));
      if (!ground) { b.vy += g * dt; b.y += b.vy * dt; b.a *= Math.exp(-dt * 8); b.x += (W / 2 - b.x) * Math.min(1, dt * 8); if (b.y >= floor - b.s / 2) { b.y = floor - b.s / 2; if (b.vy > 420) { hopV = -90; b.vy *= -0.2; } else { b.vy = 0; b.a = 0; ground = clock; } } }
      else if (!b.dead) { if (clock - ground > 140) tell(); }
      else { const t = clock - ground - BEAT; if (t > 0) { light(true); lean(b, t); } if (t > TIP) tell(); }
    } else if (step === 'told') {
      b.s += (b.fit - b.s) * (1 - Math.exp(-dt * 9)); if (b.dead) lean(b, TIP + clock); else { b.a = 0; b.y = floor - b.s / 2; }
      if (clock > (b.dead ? HOLD.dead : HOLD.live)) return next();
    }
    const e = 1 - Math.exp(-dt * 7); cast.forEach((c, i) => { if (i >= act) return; c.x += (slot(i) - c.x) * e; c.s += (small - c.s) * e; c.a = c.dead ? c.side * TILT : 0; c.y = floor - rise(c.s, c.a) + Math.min(0, hop); });
  }
  function draw() {
    shelf.style.translate = `0 ${px(clamp(dip, -4, 40))}px`;
    cast.forEach((b, i) => {
      const seen = i <= act; b.el.style.opacity = seen ? '1' : '0'; b.shadow.style.opacity = '0'; if (!seen) return;
      b.el.style.transform = `translate3d(${px(b.x - size / 2)}px,${px(b.y - size / 2)}px,0) rotate(${b.a.toFixed(4)}rad) scale(${(b.s / size).toFixed(4)})`;
      const up = clamp((floor - b.y - b.s / 2) / (H * 0.6), 0, 1); if (i < act || step === 'fall' || step === 'told') { b.shadow.style.opacity = String(px(1 - up * 0.85)); b.shadow.style.transform = `translate3d(${px(b.x)}px,${px(floor)}px,0) scale(${((b.s / 100) * (1 + up * 0.9)).toFixed(3)})`; }
      b.tag.style.transform = `translate3d(${px(clamp(b.x, b.tw / 2 + 5, W - b.tw / 2 - 5) - b.tw / 2)}px,${px(floor)}px,0)`;
    });
  }
  function frame(now: number) {
    raf = 0; if (last && now - last < 10) { raf = requestAnimationFrame(frame); return; }
    const dt = Math.min(0.034, (now - (last || now)) / 1000); last = now; tick(dt); if (step === 'end') return; draw(); if (!paused && !raf) raf = requestAnimationFrame(frame);
  }
  layout(); cast[0].el.classList.add('hero'); draw(); const still = seat.querySelector('img'); if (still) still.style.visibility = 'hidden'; // 코드가 오기 전에 서 있던 그림을 진짜 앱으로 바꾼다
  raf = requestAnimationFrame(frame);
  let gone = false; if (document.fonts?.status === 'loading') document.fonts.ready.then(() => { if (!gone) { layout(); draw(); } });
  const watch = new ResizeObserver(() => { if (root.clientWidth !== W || root.clientHeight !== H) { layout(); draw(); } }); watch.observe(root);

  // ── 손 ── 선반 위의 앱은 누르거나 아래로 끌면 깔린다. 바닥에 있는 앱을 누르면 그 앱의 이야기가 열린다
  const app = (e: Event) => (e.target as HTMLElement).closest<HTMLElement>('[data-app],[data-tag]'), ready = () => step === 'wait' || step === 'enter';
  const down = (e: PointerEvent) => { touched = true; ate = false; if (!e.button && ready() && app(e)?.dataset.app === cast[act].id) { hand = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 }; root.setPointerCapture(e.pointerId); } };
  const move = (e: PointerEvent) => { if (hand?.id !== e.pointerId) return; const dx = e.clientX - hand.x, dy = e.clientY - hand.y; hand.moved = Math.max(hand.moved, Math.hypot(dx, dy)); pull = { x: clamp(dx * 0.4, -34, 34), y: clamp(dy * 0.55, -30, 40) }; if (dy > PULL) { hand = null; ate = true; press(); } };
  const up = (e: PointerEvent) => { if (hand?.id !== e.pointerId) return; const tap = hand.moved < 7; hand = null; ate = true; pull = { x: 0, y: 0 }; if (tap && e.type === 'pointerup') press(); else dipV = -60; };
  const click = (e: MouseEvent) => {
    if ((e.target as HTMLElement).closest('.shelf')) return; const el = app(e); if (el && !e.metaKey && !e.ctrlKey && !e.shiftKey) e.preventDefault(); if (ate) { ate = false; return; }
    if (!el) { if (step === 'told' && !(e.target as HTMLElement).closest('a')) press(); return; } if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    const b = cast.find(c => c.id === (el.dataset.app ?? el.dataset.tag)); if (b?.down) o.onOpen(b.id, b.el); else if (b === cast[act]) press();
  };
  const scrolled = () => { if (step === 'wait') clock = Math.min(clock, 500); }; addEventListener('scroll', scrolled, { passive: true }); // 훑어보는 중이면 3초를 다시 센다
  const hold = (e: TouchEvent) => { if (hand && e.cancelable && scrollY <= 0 && e.touches[0].clientY > hand.y) e.preventDefault(); }; root.addEventListener('touchmove', hold, { passive: false }); // 위로 밀면 페이지가 내려가고, 맨 위에서 아래로 끌 때만 앱을 끈다
  const never = (e: Event) => e.preventDefault(), on = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, click, dragstart: never } as Record<string, (e: never) => void>;
  for (const [k, f] of Object.entries(on)) root.addEventListener(k, f as EventListener);
  return {
    press() { touched = true; press(); }, touch() { touched = true; }, skip() { if (act && ready()) { touched = true; go('end'); } }, // 남은 앱을 한 번에 본다
    // 바닥에 내려온 앱과 서 있던 멀쩡한 앱의 자리. 아직 깔지 않은 끝난 앱은 고리에서 떨어진다
    poses: () => Object.fromEntries(cast.flatMap(({ id, x, y, s, a, down, dead }, i) => (down || (i === act && !dead) ? [[id, { x, y, s, a }]] : []))) as Record<string, Pose>, floor: () => floor,
    pause(v: boolean) { if (v === paused) return; paused = v; last = 0; if (!v && !raf) raf = requestAnimationFrame(frame); },
    end() { gone = true; cancelAnimationFrame(raf); removeEventListener('scroll', scrolled); root.removeEventListener('touchmove', hold); watch.disconnect(); for (const [k, f] of Object.entries(on)) root.removeEventListener(k, f as EventListener); cast.forEach(b => { b.el.classList.remove('hero', 'down'); if (!b.dead) { b.tag.classList.remove('on'); b.shadow.style.opacity = '0'; } }); if (still) still.style.visibility = ''; },
  };
}
