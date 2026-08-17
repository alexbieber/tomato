import { useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { MathUtils, type Group, type Mesh } from 'three'
import type { VisualKind } from '../lib/types'
import { lookFor } from './looks'

function damp(cur: number, next: number, lambda: number, dt: number) {
  return MathUtils.damp(cur, next, lambda, dt)
}

export function StageLights() {
  return (
    <>
      <ambientLight intensity={0.72} />
      <hemisphereLight args={['#fff6ee', '#7a5a48', 0.55]} />
      <directionalLight position={[2.6, 4.2, 3.2]} intensity={1.45} />
      <directionalLight position={[-3.2, 1.2, -1.6]} color="#ffb089" intensity={0.4} />
    </>
  )
}

export function CompanionRig({
  lookId,
  pose,
  moving,
  lookX,
  lookY,
  phase = 0,
}: {
  lookId: string
  pose: VisualKind
  moving: boolean
  lookX: number
  lookY: number
  phase?: number
}) {
  const look = useMemo(() => lookFor(lookId), [lookId])
  const root = useRef<Group>(null)
  const torso = useRef<Group>(null)
  const head = useRef<Group>(null)
  const leftArm = useRef<Group>(null)
  const rightArm = useRef<Group>(null)
  const leftFore = useRef<Group>(null)
  const rightFore = useRef<Group>(null)
  const leftLeg = useRef<Group>(null)
  const rightLeg = useRef<Group>(null)
  const leftEye = useRef<Group>(null)
  const rightEye = useRef<Group>(null)
  const mouth = useRef<Mesh>(null)
  const lids = useRef<Group>(null)

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime + phase
    const clamped = Math.min(dt, 0.05)
    const walk = moving ? 1 : 0
    const gait = t * 9

    const headX =
      pose === 'look' ? -0.22 + Math.sin(t * 1.6) * 0.14 : pose === 'think' ? 0.1 : pose === 'scroll' ? -0.12 : -0.06
    const headY = MathUtils.clamp(lookX * 0.55, -0.55, 0.55)
    const headZ = pose === 'think' ? 0.14 : 0
    const torsoX = pose === 'look' ? 0.18 : pose === 'scroll' ? 0.1 : pose === 'click' ? 0.16 : 0.04
    const breathe = Math.sin(t * 2.1) * 0.016

    let lArmX = 0.18
    let rArmX = 0.18
    let lArmZ = 0.08
    let rArmZ = -0.08
    let lForeX = 0.12
    let rForeX = 0.12

    if (pose === 'scroll') {
      rArmX = -0.25 + Math.sin(t * 7.2) * 0.95
      rForeX = 0.35
      lArmX = 0.35
    } else if (pose === 'highlight') {
      lArmX = -0.85
      rArmX = -0.85
      lArmZ = 0.95
      rArmZ = -0.95
      lForeX = -0.45
      rForeX = -0.45
    } else if (pose === 'click') {
      rArmX = -1.45
      rForeX = -0.15 + Math.sin(t * 18) * 0.12
      lArmX = 0.4
    } else if (pose === 'think') {
      rArmX = -1.55
      rForeX = -1.15
      lArmX = 0.22
    } else if (pose === 'look') {
      lArmX = 0.28
      rArmX = -0.35 + Math.sin(t * 2.2) * 0.12
      rForeX = 0.4
    }

    if (walk) {
      lArmX = pose === 'click' || pose === 'highlight' || pose === 'think' ? lArmX : Math.sin(gait + Math.PI) * 0.55
      rArmX = pose === 'click' || pose === 'highlight' || pose === 'think' ? rArmX : Math.sin(gait) * 0.55
    }

    const lLegX = walk ? Math.sin(gait) * 0.72 : Math.sin(t * 1.3) * 0.03
    const rLegX = walk ? Math.sin(gait + Math.PI) * 0.72 : Math.sin(t * 1.3 + 1) * 0.03

    if (root.current) {
      root.current.position.y = walk ? Math.abs(Math.sin(gait)) * 0.06 : breathe
      root.current.rotation.y = damp(root.current.rotation.y, MathUtils.clamp(lookX * 0.35, -0.4, 0.4), 4, clamped)
      root.current.rotation.z = damp(root.current.rotation.z, Math.sin(t * 1.05) * 0.03, 3, clamped)
    }
    if (torso.current) {
      torso.current.rotation.x = damp(torso.current.rotation.x, torsoX, 5, clamped)
    }
    if (head.current) {
      head.current.rotation.x = damp(head.current.rotation.x, headX, 6, clamped)
      head.current.rotation.y = damp(head.current.rotation.y, headY, 6, clamped)
      head.current.rotation.z = damp(head.current.rotation.z, headZ, 5, clamped)
    }
    if (leftArm.current) {
      leftArm.current.rotation.x = damp(leftArm.current.rotation.x, lArmX, 8, clamped)
      leftArm.current.rotation.z = damp(leftArm.current.rotation.z, lArmZ, 8, clamped)
    }
    if (rightArm.current) {
      rightArm.current.rotation.x = damp(rightArm.current.rotation.x, rArmX, 8, clamped)
      rightArm.current.rotation.z = damp(rightArm.current.rotation.z, rArmZ, 8, clamped)
    }
    if (leftFore.current) leftFore.current.rotation.x = damp(leftFore.current.rotation.x, lForeX, 8, clamped)
    if (rightFore.current) rightFore.current.rotation.x = damp(rightFore.current.rotation.x, rForeX, 8, clamped)
    if (leftLeg.current) leftLeg.current.rotation.x = damp(leftLeg.current.rotation.x, lLegX, 10, clamped)
    if (rightLeg.current) rightLeg.current.rotation.x = damp(rightLeg.current.rotation.x, rLegX, 10, clamped)

    const pupilX = MathUtils.clamp(lookX * 0.028, -0.03, 0.03)
    const pupilY = MathUtils.clamp(-lookY * 0.022, -0.025, 0.025)
    if (leftEye.current) leftEye.current.position.set(pupilX, pupilY, 0.045)
    if (rightEye.current) rightEye.current.position.set(pupilX, pupilY, 0.045)

    const blink = (t + phase) % 3.4 < 0.12
    if (lids.current) lids.current.scale.y = blink ? 0.12 : 1

    if (mouth.current) {
      const open = pose === 'click' ? 0.07 : pose === 'think' ? 0.028 : 0.04
      mouth.current.scale.set(pose === 'think' ? 0.55 : 0.85, open / 0.04, 1)
    }
  })

  return (
    <group ref={root}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} renderOrder={-1}>
        <circleGeometry args={[0.42, 20]} />
        <meshBasicMaterial color="#1c1412" transparent opacity={0.16} />
      </mesh>

      <group ref={leftLeg} position={[-0.13, 0.55, 0]}>
        <Limb color={look.pants} length={0.34} />
        <group position={[0, -0.34, 0]}>
          <Limb color={look.pants} length={0.3} />
          <mesh position={[0, -0.32, 0.06]}>
            <boxGeometry args={[0.16, 0.08, 0.24]} />
            <meshStandardMaterial color={look.shoes} roughness={0.4} />
          </mesh>
        </group>
      </group>
      <group ref={rightLeg} position={[0.13, 0.55, 0]}>
        <Limb color={look.pants} length={0.34} />
        <group position={[0, -0.34, 0]}>
          <Limb color={look.pants} length={0.3} />
          <mesh position={[0, -0.32, 0.06]}>
            <boxGeometry args={[0.16, 0.08, 0.24]} />
            <meshStandardMaterial color={look.shoes} roughness={0.4} />
          </mesh>
        </group>
      </group>

      <group ref={torso} position={[0, 0.62, 0]}>
        <mesh position={[0, 0.28, 0]}>
          <capsuleGeometry args={[0.28, 0.42, 6, 12]} />
          <meshStandardMaterial color={look.shirt} roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.18, 0.26]}>
          <circleGeometry args={[0.07, 16]} />
          <meshStandardMaterial color={look.accent} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.26, 0.28, 0.16, 12]} />
          <meshStandardMaterial color={look.pants} roughness={0.55} />
        </mesh>

        <group ref={leftArm} position={[-0.34, 0.48, 0]}>
          <Limb color={look.shirt} length={0.28} radius={0.075} />
          <group ref={leftFore} position={[0, -0.28, 0]}>
            <Limb color={look.skin} length={0.26} radius={0.065} />
            <mesh position={[0, -0.28, 0]}>
              <sphereGeometry args={[0.075, 12, 10]} />
              <meshStandardMaterial color={look.skin} roughness={0.5} />
            </mesh>
          </group>
        </group>
        <group ref={rightArm} position={[0.34, 0.48, 0]}>
          <Limb color={look.shirt} length={0.28} radius={0.075} />
          <group ref={rightFore} position={[0, -0.28, 0]}>
            <Limb color={look.skin} length={0.26} radius={0.065} />
            <mesh position={[0, -0.28, 0.02]}>
              <sphereGeometry args={[0.075, 12, 10]} />
              <meshStandardMaterial color={look.skin} roughness={0.5} />
            </mesh>
            <mesh position={[0, -0.34, 0.08]} rotation={[1.15, 0, 0]}>
              <coneGeometry args={[0.03, 0.12, 8]} />
              <meshStandardMaterial color={look.skin} roughness={0.5} />
            </mesh>
          </group>
        </group>

        <group ref={head} position={[0, 0.72, 0]}>
          <mesh>
            <sphereGeometry args={[0.4, 28, 22]} />
            <meshStandardMaterial color={look.skin} roughness={0.48} />
          </mesh>
          <mesh position={[-0.16, -0.04, 0.28]}>
            <sphereGeometry args={[0.055, 10, 8]} />
            <meshStandardMaterial color={look.blush} roughness={0.6} />
          </mesh>
          <mesh position={[0.16, -0.04, 0.28]}>
            <sphereGeometry args={[0.055, 10, 8]} />
            <meshStandardMaterial color={look.blush} roughness={0.6} />
          </mesh>
          <mesh position={[-0.38, 0.02, 0]}>
            <sphereGeometry args={[0.07, 10, 8]} />
            <meshStandardMaterial color={look.skin} roughness={0.5} />
          </mesh>
          <mesh position={[0.38, 0.02, 0]}>
            <sphereGeometry args={[0.07, 10, 8]} />
            <meshStandardMaterial color={look.skin} roughness={0.5} />
          </mesh>

          <group ref={lids}>
            <Eye
              inner={leftEye}
              position={[-0.13, 0.05, 0.37]}
              iris={look.iris}
              eye={look.eye}
            />
            <Eye
              inner={rightEye}
              position={[0.13, 0.05, 0.37]}
              iris={look.iris}
              eye={look.eye}
            />
          </group>
          <mesh ref={mouth} position={[0, -0.14, 0.36]}>
            <sphereGeometry args={[0.045, 10, 8]} />
            <meshStandardMaterial color="#b45a52" roughness={0.45} />
          </mesh>

          <Hair look={look} />
          {look.glasses && <Glasses />}
        </group>
      </group>
    </group>
  )
}

function Eye({
  inner,
  position,
  iris,
  eye,
}: {
  inner: RefObject<Group | null>
  position: [number, number, number]
  iris: string
  eye: string
}) {
  return (
    <group position={position}>
      <mesh renderOrder={1}>
        <sphereGeometry args={[0.078, 16, 12]} />
        <meshStandardMaterial color="#fffdf8" roughness={0.28} depthWrite={false} />
      </mesh>
      <group ref={inner} position={[0, 0, 0.045]}>
        <mesh renderOrder={2}>
          <sphereGeometry args={[0.042, 14, 12]} />
          <meshStandardMaterial color={iris} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0, 0.02]} renderOrder={3}>
          <sphereGeometry args={[0.02, 10, 8]} />
          <meshStandardMaterial color={eye} roughness={0.22} />
        </mesh>
        <mesh position={[0.012, 0.012, 0.028]} renderOrder={4}>
          <sphereGeometry args={[0.012, 8, 8]} />
          <meshStandardMaterial color="#fff" roughness={0.2} />
        </mesh>
      </group>
    </group>
  )
}

function Limb({ color, length, radius = 0.08 }: { color: string; length: number; radius?: number }) {
  return (
    <mesh position={[0, -length / 2, 0]}>
      <capsuleGeometry args={[radius, length * 0.7, 4, 10]} />
      <meshStandardMaterial color={color} roughness={0.52} />
    </mesh>
  )
}

function Hair({ look }: { look: ReturnType<typeof lookFor> }) {
  return (
    <group>
      <mesh position={[0, 0.26, -0.08]} scale={[1.08, 0.62, 1.05]}>
        <sphereGeometry args={[0.38, 22, 16]} />
        <meshStandardMaterial color={look.hair} roughness={0.42} />
      </mesh>
      <mesh position={[0, 0.2, 0.28]} scale={[1.05, 0.28, 0.32]}>
        <sphereGeometry args={[0.22, 14, 10]} />
        <meshStandardMaterial color={look.hair} roughness={0.4} />
      </mesh>
      {look.hairStyle === 'sprout' && (
        <>
          <mesh position={[-0.12, 0.22, 0.3]} scale={[0.55, 0.32, 0.4]}>
            <sphereGeometry args={[0.14, 12, 10]} />
            <meshStandardMaterial color={look.hair} roughness={0.4} />
          </mesh>
          <mesh position={[0.12, 0.2, 0.3]} scale={[0.45, 0.28, 0.35]}>
            <sphereGeometry args={[0.13, 12, 10]} />
            <meshStandardMaterial color={look.hair} roughness={0.4} />
          </mesh>
          <mesh position={[0.08, 0.48, -0.02]} rotation={[0.2, 0.15, 0.4]}>
            <coneGeometry args={[0.08, 0.22, 6]} />
            <meshStandardMaterial color="#2f6b3a" roughness={0.5} />
          </mesh>
          <mesh position={[-0.04, 0.46, 0]} rotation={[0.25, 0, -0.5]}>
            <coneGeometry args={[0.065, 0.18, 6]} />
            <meshStandardMaterial color="#3d8a48" roughness={0.5} />
          </mesh>
        </>
      )}
      {look.hairStyle === 'side' && (
        <>
          <mesh position={[0.3, 0.02, 0.02]} rotation={[0.15, 0.35, 0.25]} scale={[0.5, 1.05, 0.42]}>
            <sphereGeometry args={[0.26, 14, 10]} />
            <meshStandardMaterial color={look.hair} roughness={0.42} />
          </mesh>
          <mesh position={[-0.14, 0.2, 0.3]} scale={[0.55, 0.28, 0.35]}>
            <sphereGeometry args={[0.14, 12, 8]} />
            <meshStandardMaterial color={look.hair} roughness={0.4} />
          </mesh>
        </>
      )}
      {look.hairStyle === 'bob' && (
        <>
          <mesh position={[-0.3, 0.02, -0.02]}>
            <sphereGeometry args={[0.15, 12, 10]} />
            <meshStandardMaterial color={look.hair} roughness={0.42} />
          </mesh>
          <mesh position={[0.3, 0.02, -0.02]}>
            <sphereGeometry args={[0.15, 12, 10]} />
            <meshStandardMaterial color={look.hair} roughness={0.42} />
          </mesh>
        </>
      )}
      {look.hairStyle === 'neat' && (
        <mesh position={[0, 0.28, -0.04]} scale={[1.02, 0.42, 1]}>
          <sphereGeometry args={[0.38, 18, 12]} />
          <meshStandardMaterial color={look.hair} roughness={0.4} />
        </mesh>
      )}
    </group>
  )
}

function Glasses() {
  return (
    <group position={[0, 0.05, 0.36]}>
      <mesh position={[-0.13, 0, 0]}>
        <torusGeometry args={[0.09, 0.012, 8, 18]} />
        <meshStandardMaterial color="#1c1412" metalness={0.4} roughness={0.3} />
      </mesh>
      <mesh position={[0.13, 0, 0]}>
        <torusGeometry args={[0.09, 0.012, 8, 18]} />
        <meshStandardMaterial color="#1c1412" metalness={0.4} roughness={0.3} />
      </mesh>
      <mesh>
        <boxGeometry args={[0.08, 0.012, 0.012]} />
        <meshStandardMaterial color="#1c1412" />
      </mesh>
    </group>
  )
}
