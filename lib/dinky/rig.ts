/**
 * Dinky's moving parts. He's one drawing (components/dinky/DinkyFigure) and
 * every pose is just a set of targets for his parts: head tilt, flippers,
 * eyelids, where he's looking, beak, brows, blush, tears, props in his
 * flippers, sitting or lying down. Each frame the parts ease toward the
 * targets, so changing mood always glides, never swaps pictures.
 *
 * Small loops ride on top while a pose lasts (waving, flapping, nodding off,
 * blinking, glancing around). Moving the whole body (hops, breathing, the
 * sigh) stays in CSS on the element around him (globals.css, "Dinky").
 */
import type { Pose } from './poses'

export interface RigParams {
  lean: number
  sit: number
  lie: number
  headTilt: number
  headX: number
  headY: number
  flipL: number
  flipR: number
  open: number
  happy: number
  lookX: number
  lookY: number
  brows: number
  raise: number
  mouth: number
  cheeks: number
  tears: number
  paddle: number
  cup: number
  pad: number
}

const BASE: RigParams = {
  lean: 0, sit: 0, lie: 0,
  headTilt: 0, headX: 0, headY: 0,
  flipL: 8, flipR: -8,
  open: 1, happy: 0, lookX: 0, lookY: 0,
  brows: 0, raise: 0, mouth: 0, cheeks: 0.55, tears: 0,
  paddle: 0, cup: 0, pad: 0,
}

/** What each pose asks of his parts (anything not listed stays as in BASE). */
const POSES: Partial<Record<Pose, Partial<RigParams>>> = {
  idle: {},
  paddle: { paddle: 1, flipL: 40, headTilt: -3, lookX: -4, lookY: -2, mouth: 0.15 },
  wave: { flipR: -125, headTilt: 7, mouth: 0.35, cheeks: 0.8 },
  excited: { flipL: 125, flipR: -125, happy: 1, mouth: 0.9, cheeks: 1 },
  party: { flipL: 135, flipR: -135, happy: 1, mouth: 1, cheeks: 1 },
  amazed: { flipL: 70, flipR: -70, open: 1.15, raise: 1, mouth: 1, headY: -4, lookY: -2 },
  sad: { flipL: -6, flipR: 6, headTilt: -5, headY: 7, open: 0.8, lookY: 5, brows: 1, cheeks: 0.25, tears: 1 },
  sleepy: { open: 0.04, headTilt: 11, headY: 10, flipL: 2, flipR: -2, cheeks: 0.7 },
  waiter: { pad: 1, flipL: -40, flipR: 52, headTilt: 4, mouth: 0.2, cheeks: 0.7 },
  sip: { cup: 1, flipL: -60, flipR: 60, open: 0.6, lookY: 4, cheeks: 0.9 },
  lookleft: { lookX: -8, headX: -8, headTilt: -6, lean: -2 },
  lookright: { lookX: 8, headX: 8, headTilt: 6, lean: 2 },
  sit: { sit: 1, flipL: 20, flipR: -20 },
  rest: { sit: 1, flipL: 14, flipR: -14, open: 0.55, headTilt: 8, headY: 6, cheeks: 0.7 },
  sleep: { lie: 1, open: 0, flipL: 4, flipR: 34, cheeks: 0.75 },
  wake: { sit: 0.5, flipL: 150, flipR: -150, happy: 1, mouth: 1, headY: -4 },
}

export function poseParams(pose: Pose): RigParams {
  return { ...BASE, ...(POSES[pose] ?? {}) }
}

type Parts = {
  root: SVGGElement
  feet: SVGGElement
  body: SVGGElement
  head: SVGGElement
  flipL: SVGGElement
  flipR: SVGGElement
  eyes: SVGGElement[]
  pupils: SVGGElement[]
  lids: SVGRectElement[]
  lidLines: SVGLineElement[]
  openEyes: SVGGElement[]
  shut: SVGPathElement[]
  happy: SVGPathElement[]
  browL: SVGPathElement
  browR: SVGPathElement
  brows: SVGGElement
  mouth: SVGEllipseElement
  cheeks: SVGGElement
  tears: SVGGElement
  tearDrops: SVGPathElement[]
  paddle: SVGGElement
  cup: SVGGElement
  pad: SVGGElement
}

function findParts(svg: SVGSVGElement): Parts {
  const one = <T extends Element>(name: string) => svg.querySelector(`[data-part="${name}"]`) as T
  const all = <T extends Element>(name: string) => [...svg.querySelectorAll(`[data-part="${name}"]`)] as T[]
  return {
    root: one('root'), feet: one('feet'), body: one('body'), head: one('head'),
    flipL: one('flip-l'), flipR: one('flip-r'),
    eyes: all('eye'), pupils: all('pupil'), lids: all('lid'), lidLines: all('lid-line'),
    openEyes: all('eye-open'), shut: all('eye-shut'), happy: all('eye-happy'),
    browL: one('brow-l'), browR: one('brow-r'), brows: one('brows'),
    mouth: one('mouth'), cheeks: one('cheeks'), tears: one('tears'), tearDrops: all('tear'),
    paddle: one('paddle'), cup: one('cup'), pad: one('pad'),
  }
}

const EYE_X = [160, 240]

export interface Rig {
  setPose(pose: Pose): void
  /** Where to look (-4..4, as the controller's look), e.g. at Book Now. */
  setLook(look: { x: number; y: number }): void
  setRunning(on: boolean): void
  destroy(): void
}

/** Brings one drawing to life. `still` (reduced motion): poses change instantly and nothing loops. */
export function createRig(svg: SVGSVGElement, pose: Pose, still = false): Rig {
  const el = findParts(svg)
  let current = pose
  let target = poseParams(pose)
  const cur: RigParams = { ...target }
  let look = { x: 0, y: 0 }
  let poseAt = performance.now()
  let nextBlink = poseAt + 1500 + Math.random() * 2500
  let blinkAt = -1e9
  let glanceAt = poseAt + 2500
  let glance = [0, 0]
  let running = false
  let last = 0

  function draw(now: number) {
    const t = (now - poseAt) / 1000
    let { flipL, flipR, headTilt, lookX, lookY } = cur
    let open = cur.open

    if (!still) {
      // little loops for the pose he's in
      if (current === 'wave') flipR += Math.sin(t * Math.PI * 2 * 2.2) * 22
      if (current === 'excited' || current === 'party') {
        const f = Math.sin(t * Math.PI * 2 * 2.2) * 14
        flipL += f
        flipR -= f
        if (current === 'party') headTilt += Math.sin(t * Math.PI * 2 * 0.9) * 8
      }
      if (current === 'sad') headTilt += Math.sin(t * 1.2) * 1.5
      if (current === 'sleepy' || current === 'rest') headTilt += Math.sin(t * 1.6) * 2.5
      if (current === 'wake') { flipL += Math.sin(t * 3) * 8; flipR -= Math.sin(t * 3) * 8 }
      if (current === 'waiter') flipL += Math.sin(t * Math.PI * 2 * 1.4) * 5
      // standing about: glance around now and then
      if (current === 'idle' && now > glanceAt) {
        glance = Math.random() < 0.45 ? [0, 0] : [(Math.random() * 2 - 1) * 6, (Math.random() * 2 - 1) * 3]
        glanceAt = now + 1500 + Math.random() * 2500
      }
      if (current === 'idle') { lookX += glance[0]; lookY += glance[1]; headTilt += glance[0] * 0.5 }
      // blinking, unless his eyes are already closed
      if (now > nextBlink) { blinkAt = now; nextBlink = now + 2500 + Math.random() * 3500 }
      const b = (now - blinkAt) / 140
      if (b >= 0 && b < 2 && cur.open > 0.4) open *= Math.abs(b - 1)
    }
    lookX += look.x * 1.6
    lookY += look.y * 1.2

    // whole figure: sitting drops him onto his bottom, lying tips him over onto his side
    el.root.setAttribute('transform', `translate(${cur.lie * 50} ${-cur.lie * 12}) rotate(${-84 * cur.lie} 200 300)`)
    el.feet.setAttribute('transform', `translate(200 404) scale(${1 + cur.sit * 0.12}) translate(-200 ${-404 - cur.sit * 4})`)
    el.body.setAttribute('transform', `translate(200 408) rotate(${cur.lean}) translate(0 ${cur.sit * 26}) scale(${1 + cur.sit * 0.04} ${1 - cur.sit * 0.1}) translate(-200 -408)`)
    el.head.setAttribute('transform', `translate(${cur.headX} ${cur.headY}) rotate(${headTilt} 200 250)`)
    el.flipL.setAttribute('transform', `translate(124 262) rotate(${flipL})`)
    el.flipR.setAttribute('transform', `translate(276 262) rotate(${flipR})`)

    // eyes: oval, a lid comes down as they close, a shut eye is a curved lash line
    const size = Math.max(1, open)
    const lidH = Math.max(0, 1 - Math.min(1, open)) * 52
    const shut = Math.min(1, Math.max(0, (0.4 - open) / 0.3))
    const showOpen = (1 - cur.happy) * (1 - shut)
    el.eyes.forEach((e, i) => e.setAttribute('transform', `translate(${EYE_X[i]} 180) scale(${0.86 * size} ${1.02 * size})`))
    el.lids.forEach((l) => l.setAttribute('height', String(lidH)))
    el.lidLines.forEach((l) => {
      l.setAttribute('y1', String(-26 + lidH))
      l.setAttribute('y2', String(-26 + lidH))
      l.setAttribute('opacity', lidH > 2 ? '1' : '0')
    })
    el.pupils.forEach((p) => p.setAttribute('transform', `translate(${lookX} ${lookY})`))
    el.openEyes.forEach((e) => e.setAttribute('opacity', String(showOpen)))
    el.shut.forEach((e) => e.setAttribute('opacity', String((1 - cur.happy) * shut)))
    el.happy.forEach((e) => e.setAttribute('opacity', String(cur.happy)))

    // thin brows: the inner ends lift when he's worried, both lift when amazed
    const bw = cur.brows
    const br = cur.raise
    el.browL.setAttribute('d', `M148 ${150 + bw * 2 - br * 8} Q160 ${143 - bw * 2 - br * 11} 172 ${148 - bw * 8 - br * 8}`)
    el.browR.setAttribute('d', `M228 ${148 - bw * 8 - br * 8} Q240 ${143 - bw * 2 - br * 11} 252 ${150 + bw * 2 - br * 8}`)

    el.mouth.setAttribute('ry', String(cur.mouth * 13))
    el.mouth.setAttribute('cy', String(8 + cur.mouth * 6))
    el.cheeks.setAttribute('opacity', String(cur.cheeks))

    const drop = still ? 0.3 : (t * 0.9) % 1
    el.tears.setAttribute('opacity', String(cur.tears * (drop < 0.8 ? 1 : (1 - drop) * 5)))
    el.tearDrops.forEach((d) => d.setAttribute('transform', `translate(0 ${drop * 30})`))

    el.paddle.setAttribute('opacity', String(cur.paddle))
    el.cup.setAttribute('opacity', String(cur.cup))
    el.pad.setAttribute('opacity', String(cur.pad))
  }

  function step(now: number, dt: number) {
    // ease every part toward its target, about 0.3 s to get most of the way
    const k = still ? 1 : 1 - Math.exp(-dt * 9)
    for (const key in cur) {
      const p = key as keyof RigParams
      cur[p] += (target[p] - cur[p]) * k
    }
    draw(now)
  }

  function tick(now: number) {
    if (!running) return
    step(now, Math.min(0.05, (now - last) / 1000))
    last = now
    requestAnimationFrame(tick)
  }

  draw(performance.now())

  return {
    setPose(p) {
      if (p === current) return
      current = p
      target = poseParams(p)
      poseAt = performance.now()
      if (still || !running) {
        Object.assign(cur, target)
        draw(poseAt)
      }
    },
    setLook(l) {
      look = l
      if (still || !running) draw(performance.now())
    },
    setRunning(on) {
      if (still || on === running) return
      running = on
      if (on) {
        last = performance.now()
        requestAnimationFrame(tick)
      }
    },
    destroy() {
      running = false
    },
  }
}
