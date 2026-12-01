import Matter from 'matter-js';
import decomp from 'poly-decomp';

import type { BoardItem } from '@/types/game';

import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  DEAD_LINE_Y,
  DROP_Y,
  OVERFLOW_GRACE_MS,
  SPAWN_GRACE_MS,
  WALL_THICKNESS,
  clampDropX,
} from './board';
import { merge } from './rules';
import { getOutline, getStage } from './stages';

const { Bodies, Body, Common, Composite, Engine, Events, Resolver, Vector } = Matter;

// 별·하트처럼 오목한 외곽선을 볼록 조각 여러 개로 나눠 충돌체로 만들 수 있게 한다.
Common.setDecomp(decomp);

/**
 * 시뮬레이션 한 번의 간격(ms). matter-js는 직전과 간격이 다르면 그 비율만큼 속도를 키우므로,
 * 창을 복원할 때처럼 프레임 간격이 들쭉날쭉해도 항상 같은 간격으로 진행한다.
 */
const STEP_MS = 1000 / 60;

/**
 * 합체로 생긴 재료가 처음 생길 때의 크기 비율. 원래 크기로 바로 만들면 옆 재료를 깊이 품는데,
 * 품은 재료가 볼록 조각 사이 이음매에 걸리면 양쪽 조각이 반대로 밀어 겹친 채 끼어 버린다.
 */
const MERGE_START_SCALE = 0.5;

/** 합체로 생긴 재료가 원래 크기까지 커지는 시간(ms). 그동안 옆 재료가 조금씩 밀려난다. */
const MERGE_GROW_MS = 150;

/**
 * 한 간격 안에서 겹침을 밀어 푸는 횟수(기본 6). 디저트 외곽선은 볼록 조각 여러 개라 재료 하나가
 * 접촉을 여러 개 만들고, 보드가 찰수록 기본값으로는 다 풀기 전에 간격이 끝나 겹친 채 남는다.
 */
const POSITION_ITERATIONS = 14;

/** 한 간격 안에서 충돌 속도를 푸는 횟수(기본 4). 겹침을 더 밀어내는 만큼 튕김도 같이 안정시킨다. */
const VELOCITY_ITERATIONS = 8;

/** 조각들이 이보다 깊이(px) 겹친 채 서로 반대로 밀면 끼인 것으로 본다. 얕게 맞물린 정상 접촉은 건드리지 않는다. */
const STUCK_DEPTH = 2;

/** 두 조각의 밀어내는 방향 내적이 이보다 작으면 서로 반대로 미는 것으로 본다. */
const OPPOSING_DOT = -0.3;

/** 재료 한 쌍의 조각 접촉 중 깊이 겹친 채 서로 반대로 미는 것이 있는지 */
function isStuck(pairs: Matter.Pair[]): boolean {
  const deepNormals = pairs
    .filter(({ collision }) => collision.depth > STUCK_DEPTH)
    .map(({ collision: { normal, parentA, parentB } }) =>
      // 접촉마다 A와 B가 뒤바뀔 수 있어, id가 작은 재료 기준으로 방향을 맞춘다.
      parentA.id < parentB.id ? normal : Vector.neg(normal),
    );
  return deepNormals.some((normal) =>
    deepNormals.some((other) => Vector.dot(normal, other) < OPPOSING_DOT),
  );
}

/** 끼인 재료 쌍에서 두 재료의 중심을 더 가깝게 미는 접촉을 이번 간격 동안 끈다. */
function releaseStuckPairs(pairs: Matter.Pair[]) {
  const pairsByItems = new Map<string, Matter.Pair[]>();
  for (const pair of pairs) {
    const { parentA, parentB } = pair.collision;
    if (!pair.isActive || parentA.isStatic || parentB.isStatic) continue;
    const key = `${Math.min(parentA.id, parentB.id)}-${Math.max(parentA.id, parentB.id)}`;
    const itemPairs = pairsByItems.get(key);
    if (itemPairs) itemPairs.push(pair);
    else pairsByItems.set(key, [pair]);
  }

  for (const itemPairs of pairsByItems.values()) {
    if (!isStuck(itemPairs)) continue;
    // normal은 A가 밀려나는 방향이다. 그 방향이 B에서 A로 가는 쪽이 아니면 두 재료를 더 겹치게 민다.
    const inwardPairs = itemPairs.filter(
      ({ collision: { normal, parentA, parentB } }) =>
        Vector.dot(normal, Vector.sub(parentA.position, parentB.position)) <= 0,
    );
    // 모두 끄면 밀어낼 힘이 없어지므로, 바깥으로 미는 접촉이 남을 때만 끈다.
    if (inwardPairs.length === itemPairs.length) continue;
    for (const pair of inwardPairs) pair.isActive = false;
  }
}

/**
 * matter-js는 볼록 조각마다 따로 미는 방향을 정해, 깊이 겹치면 조각끼리 반대로 밀며 낀 채 멈춘다.
 * 이벤트로는 충돌을 찾은 뒤 겹침을 풀기 전에 매번 끼어들 수 없어, 겹침을 풀기 직전에 부르는 함수를 감싼다.
 */
const preSolvePosition = Resolver.preSolvePosition.bind(Resolver);
Resolver.preSolvePosition = (pairs) => {
  releaseStuckPairs(pairs);
  preSolvePosition(pairs);
};

/**
 * 처음 생긴 재료가 흐트러지는 각도(rad)의 최소·최대. 모두 똑바로 생기면 하트·딸기가 늘 같은 쪽으로 넘어지고,
 * 0에 너무 가까우면 끝으로 균형을 잡고 선다. 넘어뜨리는 힘이 아니라 넘어질 방향만 정할 만큼 작게 둔다.
 */
const MIN_START_TILT = Math.PI / 180;
const MAX_START_TILT = Math.PI / 90;

/** 왼쪽이나 오른쪽으로 살짝 흐트러진 각도 */
function randomTilt(): number {
  const tilt = MIN_START_TILT + Math.random() * (MAX_START_TILT - MIN_START_TILT);
  return Math.random() < 0.5 ? -tilt : tilt;
}

/** 보드 위 재료 하나 */
interface Item {
  body: Matter.Body;
  level: number;
  /** 원래 크기 대비 현재 크기 비율. 합체로 막 생긴 재료는 1보다 작게 시작해 1까지 커진다. */
  scale: number;
  /** 원래 크기일 때의 회전 관성 */
  inertia: number;
  /** 떨어뜨린(또는 합체로 생긴) 시뮬레이션 시각. 막 떨어진 재료는 게임오버 판정에서 잠시 제외한다. */
  createdAt: number;
  /** 게임오버 선을 넘기 시작한 시각 */
  overSince: number | null;
}

interface PhysicsCallbacks {
  /** 합체가 일어났을 때. createdLevel이 null이면 마지막 단계(11)끼리 합쳐져 사라진 것 */
  onMerge: (score: number, createdLevel: number | null) => void;
  onGameOver: () => void;
}

/** matter-js가 회전 관성에 곱하는 배율 (비공개 상수 Body._inertiaScale) */
const INERTIA_SCALE = 4;

/**
 * 원래 크기로 막 만든 재료의 회전 관성. matter-js는 볼록 조각들의 관성을 그냥 더하기만 해서
 * 실제보다 작고, 그러면 바닥 마찰에도 쉽게 돌아 멈추지 못하고 흔들린다.
 * 그래서 조각이 중심에서 떨어진 만큼(질량 × 거리²)을 더한다.
 */
function calculateInertia(body: Matter.Body): number {
  // 볼록한 재료는 조각이 없고 parts에 자기 자신만 있다.
  if (body.parts.length === 1) return body.inertia;
  return body.parts.slice(1).reduce((total, part) => {
    const offsetX = part.position.x - body.position.x;
    const offsetY = part.position.y - body.position.y;
    return total + part.inertia + INERTIA_SCALE * part.mass * (offsetX ** 2 + offsetY ** 2);
  }, 0);
}

/** 재료 크기를 바꾼다. Body.scale이 회전 관성을 다시 작게 계산하므로 크기에 맞는 값(배율의 4제곱)을 넣는다. */
function setItemScale(item: Item, scale: number) {
  if (scale !== item.scale) Body.scale(item.body, scale / item.scale, scale / item.scale);
  Body.setInertia(item.body, item.inertia * scale ** 4);
  item.scale = scale;
}

/**
 * matter-js 월드를 감싼 게임 물리. React와 무관하게 동작하며,
 * 화면 그리기와 대전 전송은 snapshot()으로 현재 보드를 읽어서 한다.
 */
export class GamePhysics {
  private readonly engine = Engine.create({
    gravity: { x: 0, y: 1, scale: 0.0015 },
    positionIterations: POSITION_ITERATIONS,
    velocityIterations: VELOCITY_ITERATIONS,
  });
  private readonly items = new Map<number, Item>();
  private pendingMerges: [Item, Item][] = [];
  private over = false;
  /** 시뮬레이션 누적 시간(ms). 탭이 백그라운드라 프레임이 멈춰도 판정이 어긋나지 않게 실제 시각 대신 쓴다. */
  private time = 0;
  /** 지났지만 아직 시뮬레이션하지 않은 시간(ms) */
  private pendingTime = 0;

  constructor(private readonly callbacks: PhysicsCallbacks) {
    const half = WALL_THICKNESS / 2;
    const wallOptions = { isStatic: true, friction: 0.3, label: 'wall' };
    Composite.add(this.engine.world, [
      Bodies.rectangle(
        BOARD_WIDTH / 2,
        BOARD_HEIGHT + half,
        BOARD_WIDTH + WALL_THICKNESS * 2,
        WALL_THICKNESS,
        wallOptions,
      ),
      Bodies.rectangle(-half, BOARD_HEIGHT / 2, WALL_THICKNESS, BOARD_HEIGHT * 3, wallOptions),
      Bodies.rectangle(
        BOARD_WIDTH + half,
        BOARD_HEIGHT / 2,
        WALL_THICKNESS,
        BOARD_HEIGHT * 3,
        wallOptions,
      ),
    ]);

    Events.on(this.engine, 'collisionStart', this.handleCollision);
    Events.on(this.engine, 'collisionActive', this.handleCollision);
  }

  get isOver() {
    return this.over;
  }

  /** 재료를 떨어뜨린다. */
  drop(level: number, x: number) {
    if (this.over) return;
    this.addItem(level, clampDropX(x, level), DROP_Y, 1);
  }

  /** 현재 보드 위 재료들 */
  snapshot(): BoardItem[] {
    return [...this.items.values()].map(({ body, level }) => [
      level,
      body.position.x,
      body.position.y,
      body.angle,
    ]);
  }

  /** 지난 시간만큼 시뮬레이션을 고정 간격으로 진행한다. 오래 멈췄다 돌아오면 밀린 시간은 버린다. */
  step(deltaMs: number) {
    this.pendingTime += Math.min(Math.max(deltaMs, 0), STEP_MS * 2);
    while (!this.over && this.pendingTime >= STEP_MS) {
      this.pendingTime -= STEP_MS;
      Engine.update(this.engine, STEP_MS);
      this.time += STEP_MS;
      this.growItems();
      this.resolveMerges();
      this.checkOverflow();
    }
  }

  destroy() {
    Events.off(this.engine, 'collisionStart', this.handleCollision);
    Events.off(this.engine, 'collisionActive', this.handleCollision);
    Composite.clear(this.engine.world, false);
    Engine.clear(this.engine);
    this.items.clear();
  }

  private addItem(level: number, x: number, y: number, scale: number) {
    // 원 대신 디저트 외곽선(테두리에서 아주 약간 바깥)을 충돌체로 쓴다. 위치(x, y)는 외곽선 무게중심이다.
    const { radius } = getStage(level);
    const vertices = getOutline(level).vertices.map(([vertexX, vertexY]) => ({
      x: vertexX * radius,
      y: vertexY * radius,
    }));
    const body = Bodies.fromVertices(x, y, [vertices], {
      label: 'item',
      restitution: 0.15,
      friction: 0.2,
      density: 0.001,
    });
    // 작은 외곽선으로 바로 만들면 볼록 조각이 너무 작아 버려지고, 조각이 하나도 안 남으면 위치가 (0, 0)이 된다.
    // 그래서 원래 크기로 만든 뒤 줄인다.
    const item: Item = {
      body,
      level,
      scale: 1,
      inertia: calculateInertia(body),
      createdAt: this.time,
      overSince: null,
    };
    setItemScale(item, scale);
    Body.setAngle(body, randomTilt());
    this.items.set(body.id, item);
    Composite.add(this.engine.world, body);
  }

  /** 합체로 막 생긴 재료를 한 간격만큼 원래 크기 쪽으로 키운다. */
  private growItems() {
    const growth = ((1 - MERGE_START_SCALE) * STEP_MS) / MERGE_GROW_MS;
    for (const item of this.items.values()) {
      if (item.scale >= 1) continue;
      setItemScale(item, Math.min(item.scale + growth, 1));
    }
  }

  private removeItem(item: Item) {
    this.items.delete(item.body.id);
    Composite.remove(this.engine.world, item.body);
  }

  /** 충돌 이벤트 안에서는 월드를 바꾸지 않고, 합칠 쌍만 모아 둔다. */
  private handleCollision = (event: Matter.IEventCollision<Matter.Engine>) => {
    for (const { bodyA, bodyB } of event.pairs) {
      // 오목한 디저트는 볼록 조각 여러 개로 이뤄져 있어, 충돌은 조각 단위로 온다. 조각의 부모가 재료다.
      const itemA = this.items.get(bodyA.parent.id);
      const itemB = this.items.get(bodyB.parent.id);
      if (itemA && itemB && itemA.level === itemB.level) this.pendingMerges.push([itemA, itemB]);
    }
  };

  private resolveMerges() {
    const merged = new Set<number>();
    for (const [itemA, itemB] of this.pendingMerges) {
      if (merged.has(itemA.body.id) || merged.has(itemB.body.id)) continue;
      if (!this.items.has(itemA.body.id) || !this.items.has(itemB.body.id)) continue;
      merged.add(itemA.body.id).add(itemB.body.id);

      const result = merge(itemA.level);
      const x = (itemA.body.position.x + itemB.body.position.x) / 2;
      const y = (itemA.body.position.y + itemB.body.position.y) / 2;
      this.removeItem(itemA);
      this.removeItem(itemB);
      if (result.nextLevel !== null) this.addItem(result.nextLevel, x, y, MERGE_START_SCALE);
      this.callbacks.onMerge(result.score, result.nextLevel);
    }
    this.pendingMerges = [];
  }

  private checkOverflow() {
    const now = this.time;
    for (const item of this.items.values()) {
      const top = item.body.bounds.min.y;
      const settled = now - item.createdAt > SPAWN_GRACE_MS;
      if (!settled || top > DEAD_LINE_Y) {
        item.overSince = null;
        continue;
      }
      item.overSince ??= now;
      if (now - item.overSince > OVERFLOW_GRACE_MS) {
        this.over = true;
        this.callbacks.onGameOver();
        return;
      }
    }
  }
}
