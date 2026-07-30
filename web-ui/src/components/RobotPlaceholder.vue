<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { Loading } from '@element-plus/icons-vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import URDFLoader from 'urdf-loader'
import {
  ROBOT_ALIGN_TO_GROUND,
  ROBOT_MODEL_EULER,
  ROBOT_TRAJECTORY_URL,
  ROBOT_URDF_URL,
  type RobotTrajectory,
} from '@/types/trajectory'

type UrdfRobot = THREE.Object3D & {
  joints: Record<string, { setJointValue: (value: number) => void }>
}

const containerRef = ref<HTMLDivElement | null>(null)
const status = ref<'loading' | 'ready' | 'error'>('loading')
const statusMessage = ref('正在加载机器人模型…')

let renderer: THREE.WebGLRenderer | null = null
let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let controls: OrbitControls | null = null
let animationId = 0
let playbackTimer: ReturnType<typeof setInterval> | null = null
let resizeObserver: ResizeObserver | null = null

async function loadTrajectory(url: string): Promise<RobotTrajectory> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`轨迹加载失败: ${url} (${res.status})`)
  const data = (await res.json()) as RobotTrajectory
  if (!data.frames?.length) throw new Error('轨迹 frames 为空')
  if (!data.joint_names?.length) throw new Error('轨迹 joint_names 为空')
  return data
}

function applyRobotOrientation(robotRoot: THREE.Group) {
  robotRoot.rotation.set(ROBOT_MODEL_EULER.x, ROBOT_MODEL_EULER.y, ROBOT_MODEL_EULER.z)
  robotRoot.updateMatrixWorld(true)

  if (ROBOT_ALIGN_TO_GROUND) {
    const box = new THREE.Box3().setFromObject(robotRoot)
    if (Number.isFinite(box.min.y)) {
      robotRoot.position.y -= box.min.y
      robotRoot.updateMatrixWorld(true)
    }
  }
}

function resolveContainerSize(container: HTMLDivElement) {
  const width = container.clientWidth || 800
  const height = container.clientHeight || 480
  return { width, height }
}

function fitCameraToObject(cam: THREE.PerspectiveCamera, object: THREE.Object3D, controlsRef: OrbitControls) {
  const box = new THREE.Box3().setFromObject(object)
  const size = box.getSize(new THREE.Vector3())
  const center = box.getCenter(new THREE.Vector3())
  const maxDim = Math.max(size.x, size.y, size.z, 0.5)
  const distance = maxDim * 2.2

  cam.position.set(center.x + distance, center.y + distance * 0.6, center.z + distance)
  cam.lookAt(center)
  controlsRef.target.copy(center)
  controlsRef.update()
}

function playTrajectory(robot: UrdfRobot, trajectory: RobotTrajectory) {
  let frame = 0
  const interval = Math.max(16, Math.round(1000 / trajectory.fps))

  playbackTimer = setInterval(() => {
    const current = trajectory.frames[frame]
    trajectory.joint_names.forEach((name, index) => {
      robot.joints[name]?.setJointValue(current.positions[index] ?? 0)
    })
    frame = (frame + 1) % trajectory.frames.length
  }, interval)
}

function renderLoop() {
  if (!renderer || !scene || !camera) return
  animationId = requestAnimationFrame(renderLoop)
  controls?.update()
  renderer.render(scene, camera)
}

function handleResize(width: number, height: number) {
  if (!renderer || !camera || width <= 0 || height <= 0) return
  camera.aspect = width / height
  camera.updateProjectionMatrix()
  renderer.setSize(width, height, false)
}

async function initScene() {
  const container = containerRef.value
  if (!container) return

  if (container.clientWidth <= 0 || container.clientHeight <= 0) {
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
  }
  const { width, height } = resolveContainerSize(container)

  scene = new THREE.Scene()
  scene.background = new THREE.Color('#1a2332')

  camera = new THREE.PerspectiveCamera(45, width / height, 0.01, 200)
  camera.position.set(2.5, 2, 2.5)

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(width, height, false)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  container.appendChild(renderer.domElement)

  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.08

  scene.add(new THREE.AmbientLight(0xffffff, 0.65))
  const dir = new THREE.DirectionalLight(0xffffff, 1.1)
  dir.position.set(4, 8, 6)
  scene.add(dir)

  const grid = new THREE.GridHelper(6, 20, 0x3d4f63, 0x2a3544)
  grid.position.y = 0
  scene.add(grid)

  const [trajectory, robot] = await Promise.all([
    loadTrajectory(ROBOT_TRAJECTORY_URL),
    new Promise<UrdfRobot>((resolve, reject) => {
      const loader = new URDFLoader()
      loader.load(
        ROBOT_URDF_URL,
        (loaded) => resolve(loaded as UrdfRobot),
        undefined,
        (err) => reject(err instanceof Error ? err : new Error('URDF 加载失败')),
      )
    }),
  ])

  const robotRoot = new THREE.Group()
  robotRoot.add(robot)
  scene.add(robotRoot)
  applyRobotOrientation(robotRoot)
  fitCameraToObject(camera, robotRoot, controls)
  playTrajectory(robot, trajectory)

  status.value = 'ready'
  statusMessage.value = `动作：${trajectory.name} · ${trajectory.frames.length} 帧`
  renderLoop()

  resizeObserver = new ResizeObserver((entries) => {
    const entry = entries[0]
    if (!entry) return
    handleResize(entry.contentRect.width, entry.contentRect.height)
  })
  resizeObserver.observe(container)
}

onMounted(async () => {
  try {
    await initScene()
  } catch (error) {
    status.value = 'error'
    statusMessage.value =
      error instanceof Error
        ? error.message
        : '加载失败，请确认 public/robot/ 已部署 robot.urdf 与 demo_wave.json'
    console.error('[RobotPlaceholder]', error)
  }
})

onUnmounted(() => {
  if (playbackTimer) clearInterval(playbackTimer)
  if (animationId) cancelAnimationFrame(animationId)
  resizeObserver?.disconnect()
  controls?.dispose()
  renderer?.dispose()
  renderer?.domElement.remove()
})
</script>

<template>
  <div ref="containerRef" class="robot-viewport">
    <div v-if="status !== 'ready'" class="robot-viewport__overlay">
      <el-icon v-if="status === 'loading'" class="is-loading" :size="28" color="#8b95a5">
        <Loading />
      </el-icon>
      <p>{{ statusMessage }}</p>
      <span v-if="status === 'error'">
        请按 docs/cursor/02-部署机-Ubuntu-Cursor执行手册.md 部署 public/robot/ 资源
      </span>
    </div>
    <div v-else class="robot-viewport__badge">{{ statusMessage }}</div>
  </div>
</template>

<style scoped>
.robot-viewport {
  position: relative;
  flex: 1;
  width: 100%;
  height: 100%;
  min-height: 0;
  border-radius: 6px;
  overflow: hidden;
  background: #1a2332;
}

.robot-viewport__overlay {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 24px;
  text-align: center;
  color: #8b95a5;
  background: #1a2332;
}

.robot-viewport__overlay p {
  margin: 0;
  font-size: 14px;
  color: #c0c4cc;
}

.robot-viewport__overlay span {
  font-size: 12px;
  line-height: 1.5;
  max-width: 360px;
}

.robot-viewport__badge {
  position: absolute;
  left: 10px;
  bottom: 10px;
  z-index: 2;
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 12px;
  color: #c0c4cc;
  background: rgb(0 0 0 / 45%);
  pointer-events: none;
}
</style>
