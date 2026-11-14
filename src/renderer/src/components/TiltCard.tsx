import {
  useCallback,
  useEffect,
  useRef,
  type CSSProperties,
  type KeyboardEventHandler,
  type MouseEventHandler,
  type PointerEvent as ReactPointerEvent,
  type ReactNode
} from 'react'

const MAX_TILT = 10
const SPRING_STIFFNESS = 200
const SPRING_DAMPING = 20
const SPRING_EPSILON = 0.01
const MAX_FRAME_SECONDS = 1 / 30

interface TiltCardProps {
  className: string
  onClick: MouseEventHandler<HTMLButtonElement>
  onKeyDown: KeyboardEventHandler<HTMLButtonElement>
  children: ReactNode
}

interface RotationTarget {
  x: number
  y: number
}

interface RotationState extends RotationTarget {
  velocityX: number
  velocityY: number
}

const initialStyle = {
  '--tilt-x': '0deg',
  '--tilt-y': '0deg',
  '--shine-x': '50%',
  '--shine-y': '50%',
  '--shine-opacity': 0
} as CSSProperties

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/**
 * 卡片 3D 倾斜与流光跟随。
 *
 * 旋转值通过 stiffness=200、damping=20 的弹簧模型逐帧收敛，
 * 高光位置直接写入 CSS 变量，避免鼠标移动触发 React 高频渲染。
 */
export function TiltCard({ className, onClick, onKeyDown, children }: TiltCardProps): JSX.Element {
  const cardRef = useRef<HTMLButtonElement>(null)
  const targetRef = useRef<RotationTarget>({ x: 0, y: 0 })
  const stateRef = useRef<RotationState>({ x: 0, y: 0, velocityX: 0, velocityY: 0 })
  const frameRef = useRef<number | null>(null)
  const lastFrameRef = useRef(0)
  const reducedMotionRef = useRef(false)

  const paintRotation = useCallback(() => {
    const card = cardRef.current
    if (!card) return

    const state = stateRef.current
    card.style.setProperty('--tilt-x', `${state.x.toFixed(3)}deg`)
    card.style.setProperty('--tilt-y', `${state.y.toFixed(3)}deg`)
  }, [])

  const animateSpring = useCallback(
    (time: number) => {
      frameRef.current = null
      const card = cardRef.current
      if (!card || reducedMotionRef.current) return

      const previousTime = lastFrameRef.current || time
      const deltaSeconds = Math.min(Math.max((time - previousTime) / 1000, 0), MAX_FRAME_SECONDS)
      lastFrameRef.current = time

      const state = stateRef.current
      const target = targetRef.current
      const accelerationX = -SPRING_STIFFNESS * (state.x - target.x) - SPRING_DAMPING * state.velocityX
      const accelerationY = -SPRING_STIFFNESS * (state.y - target.y) - SPRING_DAMPING * state.velocityY

      state.velocityX += accelerationX * deltaSeconds
      state.velocityY += accelerationY * deltaSeconds
      state.x += state.velocityX * deltaSeconds
      state.y += state.velocityY * deltaSeconds

      const settledX =
        Math.abs(state.x - target.x) < SPRING_EPSILON && Math.abs(state.velocityX) < SPRING_EPSILON
      const settledY =
        Math.abs(state.y - target.y) < SPRING_EPSILON && Math.abs(state.velocityY) < SPRING_EPSILON

      if (settledX) {
        state.x = target.x
        state.velocityX = 0
      }
      if (settledY) {
        state.y = target.y
        state.velocityY = 0
      }

      paintRotation()

      if (settledX && settledY) {
        lastFrameRef.current = 0
        return
      }

      frameRef.current = window.requestAnimationFrame(animateSpring)
    },
    [paintRotation]
  )

  const startSpring = useCallback(() => {
    if (frameRef.current !== null || reducedMotionRef.current) return
    lastFrameRef.current = 0
    frameRef.current = window.requestAnimationFrame(animateSpring)
  }, [animateSpring])

  const resetRotation = useCallback(() => {
    targetRef.current = { x: 0, y: 0 }
    const card = cardRef.current
    if (card) {
      card.style.setProperty('--shine-opacity', '0')
      card.style.setProperty('--shine-x', '50%')
      card.style.setProperty('--shine-y', '50%')
    }

    if (reducedMotionRef.current) {
      stateRef.current = { x: 0, y: 0, velocityX: 0, velocityY: 0 }
      paintRotation()
      return
    }

    startSpring()
  }, [paintRotation, startSpring])

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>) => {
      if (event.pointerType === 'touch') return

      const card = event.currentTarget
      const bounds = card.getBoundingClientRect()
      if (bounds.width === 0 || bounds.height === 0) return

      const localX = clamp(event.clientX - bounds.left, 0, bounds.width)
      const localY = clamp(event.clientY - bounds.top, 0, bounds.height)
      const normalizedX = (localX / bounds.width) * 2 - 1
      const normalizedY = (localY / bounds.height) * 2 - 1

      card.style.setProperty('--shine-x', `${(localX / bounds.width) * 100}%`)
      card.style.setProperty('--shine-y', `${(localY / bounds.height) * 100}%`)
      card.style.setProperty('--shine-opacity', '1')

      if (reducedMotionRef.current) return

      // 负号让倾斜方向与光标相对卡片中心的位置相反。
      targetRef.current = {
        x: -normalizedY * MAX_TILT,
        y: -normalizedX * MAX_TILT
      }
      startSpring()
    },
    [startSpring]
  )

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const syncMotionPreference = (): void => {
      reducedMotionRef.current = motionQuery.matches
      if (motionQuery.matches) {
        if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current)
        frameRef.current = null
        targetRef.current = { x: 0, y: 0 }
        stateRef.current = { x: 0, y: 0, velocityX: 0, velocityY: 0 }
        paintRotation()
      }
    }

    syncMotionPreference()
    motionQuery.addEventListener('change', syncMotionPreference)

    return () => {
      motionQuery.removeEventListener('change', syncMotionPreference)
      if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current)
    }
  }, [paintRotation])

  return (
    <button
      ref={cardRef}
      type="button"
      className={`module-card ${className}`}
      style={initialStyle}
      onClick={onClick}
      onKeyDown={onKeyDown}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetRotation}
      onPointerCancel={resetRotation}
      onBlur={resetRotation}
    >
      {children}
      <span className="card-shine" aria-hidden="true" />
    </button>
  )
}