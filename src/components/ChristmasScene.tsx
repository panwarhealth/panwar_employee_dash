import { useEffect, useRef } from 'react';
import {
  drawDuckling,
  drawFront,
  drawPresent,
  drawSide,
  drawTree,
  PEOPLE,
  PRESENT_COLOURS,
  type Grid,
  type Hold,
} from '@/components/christmas/sprites';

const SCALE = 2;
const TREE_CENTRE_PX = 184;
const HEIGHT = 104;
const TREE_HALF = 31;
const TREE_FLOOR = 82;
const FIRST_VISIT_MS = 3000;
const GAP_MIN_MS = 15000;
const GAP_MAX_MS = 30000;
const WALK_SPEED = 22;
const STEP_MS = 160;
const LIGHT_MS = 500;
const SPRITE_WIDTH = 30;
const PRESENT_WIDTH = 12;
const MOUND_ROWS = [4, 3, 2, 1];
const MOUND_GAP = 4;
const MOUND_STEP = 11;
const MOUND_RISE = 8;
const WATCH_OFFSET = 53;
const WATCH_SPREAD = 20;
const BUCKET_OFFSET = 30;
const COUPLE_GAP = 22;
const HUG_SHIFT = 10;
const HUG_AT_MS = 5200;
const SHOULDER_UP = 20;
const DUCKLINGS = 4;
const DUCKLING_LEAD = 26;
const DUCKLING_STEP = 10;
const MARIA = PEOPLE.findIndex((person) => person.name === 'Maria');
const GABRIEL = PEOPLE.findIndex((person) => person.name === 'Gabriel');
const CLAIRE = PEOPLE.findIndex((person) => person.name === 'Claire');
const POUR_START_MS = 500;
const POUR_END_MS = 2300;
const MAGIC_AT_MS = 1400;
const SHIMMY_MS = 1200;
const GLOW_MS = 7000;
const DUST_COLOURS = ['#fff3a8', '#ffffff', '#f6d44b'];
const SPARKLE_COLOURS = ['#fff3a8', '#ffffff', '#f6d44b', '#8fe3ff', '#ffb3de'];
const SPARKLE_BURST = 70;
const SPARKLE_RATE = 60;
const TREE_TOP = 8;
const TREE_BODY = 68;
const TREE_SPREAD = 27;
const FLAKE_COUNT = 45;
const FLAKE_COLOUR = '#b9c9de';
const FLAKE_FADE = 12;

type Kind = 'present' | 'mug' | 'phone' | 'cane' | 'hat' | 'bucket' | 'cake' | 'couple';

const ACTIVITIES: Kind[] = ['mug', 'phone', 'cane', 'hat', 'bucket'];

interface Pose {
  view: 'front' | 'side';
  wave: number | null;
  hold: Hold | null;
  lift: number;
  flip: boolean;
  shift: number;
}

type Segment = [number, (elapsed: number) => Pose];

const POSE: Pose = { view: 'front', wave: null, hold: null, lift: 0, flip: false, shift: 0 };
const frontIdle = (): Pose => POSE;
const waving = (elapsed: number): Pose => ({ ...POSE, wave: Math.floor(elapsed / 250) % 2 });
const WAVE: Segment = [1800, waving];

function holding(item: Hold['item'], raised: boolean, flash = false): Segment[1] {
  return (elapsed) => ({
    ...POSE,
    view: 'side',
    hold: { item, raised, flash, steam: Math.floor(elapsed / 300) % 2 === 1 },
  });
}

function heldItem(kind: Kind, entering: boolean): Hold['item'] | null {
  if (kind === 'present' || kind === 'hat') return null;
  if (kind === 'couple') return entering ? 'cake' : null;
  return kind;
}

const FACING_HER: Pose = { ...POSE, view: 'side', flip: true };

const GABRIEL_SCRIPT: Segment[] = [
  [600, () => FACING_HER],
  [1800, (elapsed) => ({ ...FACING_HER, lift: Math.floor(elapsed / 180) % 2 })],
  [400, () => FACING_HER],
  [
    2400,
    (elapsed) => {
      const beat = Math.floor(elapsed / 150);
      return {
        ...POSE,
        wave: beat % 2,
        lift: beat % 2 === 0 ? 3 : 0,
        flip: Math.floor(beat / 2) % 2 === 1,
      };
    },
  ],
  [300, () => ({ ...POSE, flip: true, shift: HUG_SHIFT })],
  [
    2000,
    (elapsed) => ({ ...POSE, flip: true, shift: HUG_SHIFT, wave: Math.floor(elapsed / 250) % 2 }),
  ],
];

function poseAt(script: Segment[], elapsed: number): Pose {
  let left = elapsed;
  for (const [duration, at] of script) {
    if (left < duration) return at(left);
    left -= duration;
  }
  return POSE;
}

const SCRIPTS: Record<Kind, Segment[]> = {
  present: [[500, frontIdle], WAVE],
  mug: [
    [900, holding('mug', false)],
    [900, holding('mug', true)],
    [800, holding('mug', false)],
    [900, holding('mug', true)],
    [600, holding('mug', false)],
    [300, frontIdle],
    WAVE,
  ],
  cane: [
    [800, holding('cane', false)],
    [900, holding('cane', true)],
    [700, holding('cane', false)],
    [900, holding('cane', true)],
    [500, holding('cane', false)],
    [300, frontIdle],
    WAVE,
  ],
  phone: [
    [500, holding('phone', false)],
    [700, holding('phone', true)],
    [150, holding('phone', true, true)],
    [450, holding('phone', true)],
    [150, holding('phone', true, true)],
    [350, holding('phone', true)],
    [500, holding('phone', false)],
    [300, frontIdle],
    WAVE,
  ],
  bucket: [
    [POUR_START_MS, holding('bucket', false)],
    [POUR_END_MS - POUR_START_MS, holding('bucket', true)],
    [400, holding('bucket', false)],
    [300, frontIdle],
    WAVE,
  ],
  hat: [
    [
      2400,
      (elapsed) => ({
        ...POSE,
        wave: Math.floor(elapsed / 250) % 2,
        lift: Math.floor(elapsed / 200) % 2 === 0 ? 2 : 0,
      }),
    ],
  ],
  cake: [
    [800, holding('cake', false)],
    [900, holding('cake', true)],
    [700, holding('cake', false)],
    [900, holding('cake', true)],
    [500, holding('cake', false)],
    [300, frontIdle],
    WAVE,
  ],
  couple: [
    [600, holding('cake', false)],
    [1800, holding('cake', true)],
    [400, () => ({ ...POSE, view: 'side' })],
    [2700, frontIdle],
    [2000, waving],
  ],
};

interface Slot {
  x: number;
  row: number;
}

function buildSlots(): Slot[] {
  const slots: Slot[] = [];
  MOUND_ROWS.forEach((count, row) => {
    for (let col = 0; col < count; col += 1) {
      const offset = MOUND_GAP + col * MOUND_STEP + Math.round((row * MOUND_STEP) / 2);
      slots.push({ x: offset, row });
      slots.push({ x: -offset - PRESENT_WIDTH, row });
    }
  });
  return slots;
}

const SLOTS = buildSlots();

function presentColours(index: number) {
  return PRESENT_COLOURS[(index * 7 + 3) % PRESENT_COLOURS.length];
}

function toCanvas(grid: Grid): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = grid.w;
  canvas.height = grid.h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  grid.cells.forEach((row, y) => {
    row.forEach((colour, x) => {
      if (!colour) return;
      ctx.fillStyle = colour;
      ctx.fillRect(x, y, 1, 1);
    });
  });
  return canvas;
}

interface Flake {
  x: number;
  y: number;
  speed: number;
  sway: number;
  phase: number;
  size: number;
  alpha: number;
  front: boolean;
}

interface Dust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

interface Sparkle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  span: number;
  size: number;
  seed: number;
}

interface Visit {
  person: number;
  kind: Kind;
  phase: 'in' | 'act' | 'out';
  phaseStart: number;
  x: number;
  targetX: number;
}

interface Actor {
  person: number;
  image: HTMLCanvasElement;
  x: number;
  lift: number;
  flip: boolean;
}

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export function ChristmasScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const partnerLabelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    const label = labelRef.current;
    const partnerLabel = partnerLabelRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !parent || !ctx || !label || !partnerLabel) return;
    const labels = [label, partnerLabel];

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cache = new Map<string, HTMLCanvasElement>();
    const sprite = (key: string, build: () => Grid) => {
      let found = cache.get(key);
      if (!found) {
        found = toCanvas(build());
        cache.set(key, found);
      }
      return found;
    };

    const treeCx = Math.round(TREE_CENTRE_PX / SCALE);
    let width = 0;
    let frame = 0;
    let last = performance.now();
    const pile = SLOTS.map((slot) => ({
      x: slot.x + Math.round(randomBetween(-3, 3)),
      lift: Math.max(0, slot.row * MOUND_RISE + Math.round(randomBetween(-2, 1))),
      shape: Math.floor(Math.random() * 3),
    }));
    const flakes: Flake[] = Array.from({ length: still ? 0 : FLAKE_COUNT }, (_, index) => ({
      x: Math.random(),
      y: Math.random() * HEIGHT,
      speed: randomBetween(4, 10),
      sway: randomBetween(1, 3),
      phase: Math.random() * Math.PI * 2,
      size: Math.random() < 0.3 ? 2 : 1,
      alpha: randomBetween(0.45, 0.95),
      front: index % 2 === 0,
    }));
    const drawFlakes = (now: number, front: boolean) => {
      ctx.fillStyle = FLAKE_COLOUR;
      for (const flake of flakes) {
        if (flake.front !== front) continue;
        const x = flake.x * width + Math.sin(now / 1400 + flake.phase) * flake.sway;
        ctx.globalAlpha = flake.alpha * Math.min(1, flake.y / FLAKE_FADE);
        ctx.fillRect(Math.round(x), Math.round(flake.y), flake.size, flake.size);
      }
      ctx.globalAlpha = 1;
    };
    let placed = 0;
    let magicDone = false;
    let magicStart = -Infinity;
    let dust: Dust[] = [];
    let sparkles: Sparkle[] = [];
    const emitSparkle = () => {
      const depth = Math.random();
      const reach = 2 + depth * TREE_SPREAD;
      const offset = randomBetween(-reach, reach);
      const span = randomBetween(0.7, 1.7);
      sparkles.push({
        x: treeCx + offset,
        y: HEIGHT - TREE_FLOOR + TREE_TOP + depth * TREE_BODY,
        vx: offset * 0.5 + randomBetween(-6, 6),
        vy: randomBetween(-20, -4),
        life: span,
        span,
        size: Math.floor(Math.random() * 3),
        seed: Math.random() * 10,
      });
    };
    let visit: Visit | null = null;
    let nextAt = performance.now() + FIRST_VISIT_MS;
    let previous = -1;

    const walking = (index: number, step: number, current: Visit | null): HTMLCanvasElement => {
      const entering = current?.phase === 'in';
      const carrying = current?.kind === 'present' && entering ? presentColours(placed) : null;
      const item = current ? heldItem(current.kind, entering) : null;
      const hold: Hold | null = item ? { item, raised: false, steam: step % 2 === 1 } : null;
      const hat = current?.kind === 'hat';
      const key = `${index}|s|${step}|${carrying ? placed : '-'}|${item}|${hat}`;
      return sprite(key, () => drawSide(PEOPLE[index], step, carrying, hold, hat));
    };

    const posed = (index: number, pose: Pose, hat: boolean, x: number): Actor => {
      const person = PEOPLE[index];
      const { hold, wave } = pose;
      const image =
        pose.view === 'front'
          ? sprite(`${index}|f|${wave}|${hat}`, () => drawFront(person, wave, hat))
          : sprite(
              `${index}|h|${hold?.item}|${hold?.raised}|${hold?.steam}|${hold?.flash}`,
              () => drawSide(person, 1, null, hold, hat),
            );
      return { person: index, image, x: x + pose.shift, lift: pose.lift, flip: pose.flip };
    };

    const cast = (current: Visit, now: number): Actor[] => {
      const couple = current.kind === 'couple';
      if (current.phase !== 'act') {
        const step = Math.floor(now / STEP_MS) % 4;
        const lead = { person: current.person, x: current.x, lift: 0, flip: false };
        const actors: Actor[] = [{ ...lead, image: walking(current.person, step, current) }];
        if (couple) {
          actors.unshift({
            ...lead,
            person: GABRIEL,
            image: walking(GABRIEL, step, null),
            x: current.x - COUPLE_GAP,
          });
        }
        return actors;
      }
      const elapsed = now - current.phaseStart;
      const hat = current.kind === 'hat';
      const actors = [posed(current.person, poseAt(SCRIPTS[current.kind], elapsed), hat, current.x)];
      if (couple) {
        actors.unshift(posed(GABRIEL, poseAt(GABRIEL_SCRIPT, elapsed), false, current.x - COUPLE_GAP));
      }
      return actors;
    };

    const draw = (now: number) => {
      ctx.clearRect(0, 0, width, HEIGHT);
      drawFlakes(now, false);
      const tick = still ? 0 : Math.floor(now / LIGHT_MS) % 2;
      const magic = now - magicStart;
      const glow =
        magic < GLOW_MS ? Math.min(1, magic / 400) * Math.min(1, (GLOW_MS - magic) / 2000) : 0;
      const shimmy = magic < SHIMMY_MS ? Math.round(Math.sin(magic / 55) * 1.5) : 0;
      const lights = glow > 0 ? Math.floor(now / 120) % 2 : tick;
      const tree = sprite(`tree|${lights}`, () => drawTree(lights));
      const treeX = treeCx - TREE_HALF + shimmy;
      const treeY = HEIGHT - TREE_FLOOR;
      if (glow > 0) {
        const halo = ctx.createRadialGradient(treeCx, treeY + 44, 4, treeCx, treeY + 44, 52);
        halo.addColorStop(0, `rgba(255, 236, 150, ${0.55 * glow})`);
        halo.addColorStop(1, 'rgba(255, 236, 150, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(treeCx - 56, treeY - 12, 112, 112);
      }
      ctx.drawImage(tree, treeX, treeY);
      if (glow > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = glow * (0.45 + 0.2 * Math.sin(now / 140));
        ctx.drawImage(tree, treeX, treeY);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = glow;
        ctx.fillStyle = '#fff3a8';
        const ray = 4 + Math.round(3 * Math.sin(now / 110));
        const starX = treeCx + shimmy;
        const starY = treeY + 5;
        ctx.fillRect(starX - ray, starY, ray * 2 + 1, 1);
        ctx.fillRect(starX, starY - ray, 1, ray * 2 + 1);
        for (let step = 1; step <= Math.floor(ray / 2); step += 1) {
          ctx.fillRect(starX - step, starY - step, 1, 1);
          ctx.fillRect(starX + step, starY - step, 1, 1);
          ctx.fillRect(starX - step, starY + step, 1, 1);
          ctx.fillRect(starX + step, starY + step, 1, 1);
        }
        ctx.globalAlpha = 1;
      }
      for (let index = 0; index < placed; index += 1) {
        const slot = pile[index];
        const image = sprite(`present|${index}`, () => drawPresent(presentColours(index), slot.shape));
        ctx.drawImage(image, treeCx + slot.x, HEIGHT - image.height - slot.lift);
      }
      const actors = visit ? cast(visit, now) : [];
      actors.forEach((actor, index) => {
        const x = Math.round(actor.x);
        const y = HEIGHT - actor.image.height - actor.lift;
        if (actor.flip) {
          ctx.save();
          ctx.translate(x + actor.image.width, y);
          ctx.scale(-1, 1);
          ctx.drawImage(actor.image, 0, 0);
          ctx.restore();
        } else {
          ctx.drawImage(actor.image, x, y);
        }
        const raised = actors.length - 1 - index;
        const name = PEOPLE[actor.person].name;
        const tag = labels[raised];
        if (tag.textContent !== name) tag.textContent = name;
        tag.style.visibility = 'visible';
        tag.style.left = `${(x + SPRITE_WIDTH / 2) * SCALE}px`;
        tag.style.bottom = `${actor.image.height * SCALE + raised * 12}px`;
      });
      for (let index = actors.length; index < labels.length; index += 1) {
        labels[index].style.visibility = 'hidden';
      }
      if (visit && visit.kind === 'couple' && visit.phase === 'act') {
        if (now - visit.phaseStart >= HUG_AT_MS) {
          const x = Math.round(visit.x);
          ctx.fillStyle = PEOPLE[MARIA].skin[1];
          ctx.fillRect(x - COUPLE_GAP + HUG_SHIFT + 10, HEIGHT - SHOULDER_UP, 2, 2);
          ctx.fillStyle = PEOPLE[GABRIEL].skin[1];
          ctx.fillRect(x + 18, HEIGHT - SHOULDER_UP, 2, 2);
        }
      }
      if (visit && visit.person === CLAIRE) {
        const moving = visit.phase !== 'act';
        for (let index = 0; index < DUCKLINGS; index += 1) {
          const step = moving ? (Math.floor(now / 140) + index) % 2 : 0;
          const image = sprite(`duckling|${step}`, () => drawDuckling(step));
          const x = Math.round(visit.x) + DUCKLING_LEAD + index * DUCKLING_STEP;
          ctx.drawImage(image, x, HEIGHT - image.height - (moving ? step : 0));
        }
      }
      sparkles.forEach((sparkle, index) => {
        const bright = Math.sin(now / 70 + sparkle.seed) > -0.2;
        if (!bright) return;
        const x = Math.round(sparkle.x);
        const y = Math.round(sparkle.y);
        ctx.globalAlpha = Math.min(1, (sparkle.life / sparkle.span) * 1.6);
        ctx.fillStyle = SPARKLE_COLOURS[index % SPARKLE_COLOURS.length];
        ctx.fillRect(x, y, 1, 1);
        if (sparkle.size > 0) {
          ctx.fillRect(x - sparkle.size, y, sparkle.size * 2 + 1, 1);
          ctx.fillRect(x, y - sparkle.size, 1, sparkle.size * 2 + 1);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(x, y, 1, 1);
        }
      });
      ctx.globalAlpha = 1;
      dust.forEach((speck, index) => {
        ctx.fillStyle = DUST_COLOURS[index % DUST_COLOURS.length];
        ctx.fillRect(Math.round(speck.x), Math.round(speck.y), 1, 1);
      });
      drawFlakes(now, true);
    };

    const update = (now: number, dt: number) => {
      for (const flake of flakes) {
        flake.y += flake.speed * dt;
        if (flake.y > HEIGHT) {
          flake.y = 0;
          flake.x = Math.random();
        }
      }
      for (const speck of dust) {
        speck.x += speck.vx * dt;
        speck.y += speck.vy * dt;
        speck.vy += 40 * dt;
        speck.life -= dt;
      }
      dust = dust.filter((speck) => speck.life > 0);
      for (const sparkle of sparkles) {
        sparkle.x += sparkle.vx * dt;
        sparkle.y += sparkle.vy * dt;
        sparkle.vy += 6 * dt;
        sparkle.life -= dt;
      }
      sparkles = sparkles.filter((sparkle) => sparkle.life > 0);
      const sinceMagic = now - magicStart;
      if (sinceMagic < GLOW_MS - 1500) {
        const strength = 1 - sinceMagic / GLOW_MS;
        if (Math.random() < SPARKLE_RATE * strength * dt) emitSparkle();
        if (Math.random() < SPARKLE_RATE * strength * dt) emitSparkle();
      }
      if (!visit) {
        if (now < nextAt) return;
        let person = Math.floor(Math.random() * PEOPLE.length);
        if (person === previous) person = (person + 1) % PEOPLE.length;
        const full = placed >= SLOTS.length;
        let kind: Kind = 'present';
        if (full) {
          const pair = person === MARIA || person === GABRIEL;
          if (!magicDone) kind = 'bucket';
          else if (pair && Math.random() < 0.5) kind = 'couple';
          else if (person === MARIA) kind = 'cake';
          else kind = ACTIVITIES[Math.floor(Math.random() * ACTIVITIES.length)];
          magicDone = true;
        }
        if (kind === 'couple') person = MARIA;
        previous = person;
        const watchX = Math.min(
          treeCx + WATCH_OFFSET + Math.random() * WATCH_SPREAD,
          width - SPRITE_WIDTH,
        );
        const targetX =
          kind === 'present'
            ? treeCx + pile[placed].x - 1
            : kind === 'bucket'
              ? treeCx + BUCKET_OFFSET
              : kind === 'couple'
                ? treeCx + WATCH_OFFSET + COUPLE_GAP
                : watchX;
        const x = width + (kind === 'couple' ? COUPLE_GAP : 0);
        visit = { person, kind, phase: 'in', phaseStart: now, x, targetX };
        return;
      }
      if (visit.phase === 'in') {
        visit.x = Math.max(visit.x - WALK_SPEED * dt, visit.targetX);
        if (visit.x <= visit.targetX) {
          if (visit.kind === 'present') placed += 1;
          visit.phase = 'act';
          visit.phaseStart = now;
        }
        return;
      }
      if (visit.phase === 'act') {
        if (visit.kind === 'bucket') {
          const elapsed = now - visit.phaseStart;
          if (elapsed > POUR_START_MS && elapsed < POUR_END_MS) {
            for (let count = 0; count < 2; count += 1) {
              dust.push({
                x: visit.x + 2,
                y: HEIGHT - 30,
                vx: randomBetween(-34, -8),
                vy: randomBetween(-30, -6),
                life: randomBetween(0.9, 1.6),
              });
            }
          }
          if (elapsed > MAGIC_AT_MS && magicStart < visit.phaseStart) {
            magicStart = now;
            for (let count = 0; count < SPARKLE_BURST; count += 1) emitSparkle();
          }
        }
        const total = SCRIPTS[visit.kind].reduce((sum, [duration]) => sum + duration, 0);
        if (now - visit.phaseStart >= total) visit.phase = 'out';
        return;
      }
      visit.x -= WALK_SPEED * dt;
      const tail = visit.person === CLAIRE ? DUCKLING_LEAD + DUCKLINGS * DUCKLING_STEP : 0;
      if (visit.x < -SPRITE_WIDTH - tail) {
        visit = null;
        nextAt = now + randomBetween(GAP_MIN_MS, GAP_MAX_MS);
      }
    };

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      update(now, dt);
      draw(now);
      frame = requestAnimationFrame(loop);
    };

    const resize = () => {
      width = Math.floor(parent.clientWidth / SCALE);
      canvas.width = width;
      canvas.height = HEIGHT;
      canvas.style.width = `${width * SCALE}px`;
      canvas.style.height = `${HEIGHT * SCALE}px`;
      draw(performance.now());
    };

    const observer = new ResizeObserver(resize);
    observer.observe(parent);
    resize();
    if (!still) frame = requestAnimationFrame(loop);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="relative overflow-hidden">
      <canvas ref={canvasRef} className="block" style={{ imageRendering: 'pixelated' }} />
      <span
        ref={labelRef}
        className="absolute -translate-x-1/2 whitespace-nowrap text-[11px] font-medium text-ph-charcoal/70"
        style={{ visibility: 'hidden' }}
      />
      <span
        ref={partnerLabelRef}
        className="absolute -translate-x-1/2 whitespace-nowrap text-[11px] font-medium text-ph-charcoal/70"
        style={{ visibility: 'hidden' }}
      />
    </div>
  );
}
