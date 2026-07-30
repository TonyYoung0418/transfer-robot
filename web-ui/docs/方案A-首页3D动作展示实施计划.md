# 方案 A：首页 3D 机器人动作展示 — 实施计划

> **目标**：在 Web 首页「机器人模型区」播放 Isaac Lab 训练出的动作。  
> **方案**：URDF + mesh 模型 + 关节轨迹 JSON，浏览器内 Three.js 回放（非实时仿真）。  
> **涉及设备**：训练工控机（Windows）+ 前端部署工控机（Ubuntu / Windows）  
> **进度（2026-06-10）**：训练机导出 ✅ | Windows 部署 ✅ | 双臂轨迹播放 ✅ | 朝向/贴地 ✅ | 底盘 root 未入库 ⏭️  
> **变更日志**：[方案A-更新记录.md](方案A-更新记录.md)

## Cursor 用户请先读这里

三台电脑均安装 Cursor 时，**不要直接让 AI 自由发挥**，按角色打开执行手册：

| 机器 | Cursor 开场白 | 手册 |
|------|---------------|------|
| Windows 训练机 | 见 [docs/cursor/00-README.md](cursor/00-README.md) | [01-训练机-Windows-Cursor执行手册.md](cursor/01-训练机-Windows-Cursor执行手册.md) |
| Ubuntu 部署机 | 见 [docs/cursor/00-README.md](cursor/00-README.md) | [02-部署机-Ubuntu-Cursor执行手册.md](cursor/02-部署机-Ubuntu-Cursor执行手册.md) |

Agent 总入口：[AGENTS.md](../AGENTS.md)  
自动验收脚本：`scripts/verify-export.ps1`（Windows）、`scripts/verify-plan-a.sh`（Ubuntu）、`scripts/verify-plan-a.ps1`（Windows）

---

## 实施状态（截至 2026-06-10）

| 阶段 | 状态 | 说明 |
|------|------|------|
| 训练机 `robot_export` | ✅ | step06 `--export`，915 帧 @ 60fps |
| `public/robot/` 部署 | ✅ | `deploy-robot-assets.ps1` |
| `RobotPlaceholder.vue` | ✅ | Three.js + URDFLoader + 循环播放 |
| 朝向 / 贴地 | ✅ | `trajectory.ts`：`ROBOT_MODEL_EULER`、`ROBOT_ALIGN_TO_GROUND` |
| Windows 验收 | ✅ | `verify-plan-a.ps1` ALL PASSED |
| 底盘 root 轨迹 | ⏭️ | JSON 仅关节角，Web 不见平移/旋转 |
| 多轨迹 / 后端 | ⏭️ | 见 §五后续扩展 |

详细变更见 **[方案A-更新记录.md](方案A-更新记录.md)**。

---

## 总体流程

```mermaid
flowchart LR
  subgraph Win[训练工控机 Windows]
    IL[Isaac Lab 动作]
    URDF[URDF + meshes]
    JSON[轨迹 JSON]
    IL --> JSON
    URDF --> OUT[导出包]
    JSON --> OUT
  end

  subgraph Ubuntu[前端部署工控机 Ubuntu]
    PUB[public/robot/]
    WEB[Vue 3D 播放器]
    OUT -->|U盘/网络拷贝| PUB
    PUB --> WEB
    WEB --> PAGE[首页机器人模型区]
  end
```

---

## 一、训练工控机（Windows）— 导出 URDF + meshes + JSON

### 1.1 设备与环境

| 项目 | 要求 |
|------|------|
| 系统 | Windows 10/11 工控机 |
| 软件 | Isaac Sim + Isaac Lab（已安装并跑通简单动作） |
| 输入 | 机器人 URDF 模型（已有） |
| 输出 | `robot.urdf`、`meshes/`、`trajectories/*.json` |

### 1.2 导出目录结构

在 Windows 上整理为以下结构，便于一次性拷贝到 Ubuntu：

```text
robot_export/
├── robot.urdf
├── meshes/
│   ├── base_link.stl
│   ├── arm_left_link1.stl
│   └── ...（URDF 引用的所有 mesh）
└── trajectories/
    └── demo_wave.json
```

### 1.3 URDF 检查与修正

1. 打开 `robot.urdf`，确认所有 `<mesh filename="...">` 路径有效。
2. 将 `package://` 等 ROS 风格路径改为**相对路径**，例如：

   ```xml
   <!-- 修改前 -->
   <mesh filename="package://my_robot/meshes/base_link.stl"/>

   <!-- 修改后 -->
   <mesh filename="meshes/base_link.stl"/>
   ```

3. 记录所有**可动关节名**（`<joint name="..." type="revolute">`），后续 JSON 必须一致。

### 1.4 从 Isaac Lab 导出动作轨迹 JSON

在 Isaac Lab 仿真脚本中，录制关节角度并保存为 JSON：

```python
import json

# 按你的 URDF 填写，顺序与导出 positions 数组一致
JOINT_NAMES = [
    "left_arm_yaw",
    "left_arm_shoulder",
    "left_arm_elbow",
    "right_arm_yaw",
    "right_arm_shoulder",
    "right_arm_elbow",
]

sim_dt = 0.033  # 仿真步长（秒），按实际修改
records = []

# 在动作播放循环中采集
for step in range(num_steps):
    # 从 articulation 读取关节角（按你的 Isaac Lab API 调整）
    joint_pos = robot.data.joint_pos[0].cpu().numpy().tolist()

    records.append({
        "t": step * sim_dt,
        "positions": joint_pos,
    })

output = {
    "name": "demo_wave",
    "fps": int(1 / sim_dt),
    "joint_names": JOINT_NAMES,
    "frames": records,
}

with open("trajectories/demo_wave.json", "w", encoding="utf-8") as f:
    json.dump(output, f, indent=2, ensure_ascii=False)

print("已导出 trajectories/demo_wave.json")
```

### 1.5 JSON 格式规范

```json
{
  "name": "demo_wave",
  "fps": 30,
  "joint_names": ["joint_a", "joint_b"],
  "frames": [
    { "t": 0.0, "positions": [0.0, 0.0] },
    { "t": 0.033, "positions": [0.1, 0.05] }
  ]
}
```

| 字段 | 说明 |
|------|------|
| `name` | 动作名称，便于后续扩展多动作 |
| `fps` | 帧率，播放速度依据 |
| `joint_names` | 关节名列表，**必须与 URDF 完全一致** |
| `frames[].t` | 时间戳（秒） |
| `frames[].positions` | 关节角（弧度），与 `joint_names` 一一对应 |

### 1.6 Windows 端验收清单

- [ ] `robot.urdf` 可在本地 mesh 查看器中正常显示
- [ ] `meshes/` 内文件齐全，路径与 URDF 引用一致
- [ ] `demo_wave.json` 中 `joint_names` 与 URDF 关节名一致
- [ ] JSON 帧数 > 10，动作肉眼可辨
- [ ] 整个 `robot_export/` 文件夹可打包拷贝（zip 或 U 盘）

### 1.7 交付物

将 `robot_export/` 通过 U 盘、局域网共享或 Git 传给 Ubuntu 前端工控机。

---

## 二、前端部署工控机（Ubuntu）— 配环境、改造 3D 播放器、跑通方案 A

### 2.1 设备与环境

| 项目 | 要求 |
|------|------|
| 系统 | Ubuntu 22.04 LTS 工控机 |
| Node.js | 22.x |
| npm | 10+ |
| 项目 | `双臂web前端`（Vue 3 + Vite） |

**今天不需要**：Isaac Sim、ROS2、Foxglove、GPU 驱动。

### 2.2 安装基础环境

```bash
# 更新系统
sudo apt update && sudo apt upgrade -y

# 安装 Node.js 22
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs git

# 验证
node -v   # 期望 v22.x
npm -v    # 期望 10+
```

### 2.3 获取前端代码

```bash
# 示例：从共享目录或 Git 克隆
cd ~
git clone <你的仓库地址> dual-arm-web
cd dual-arm-web/双臂web前端
```

若代码在 U 盘，直接拷贝到工控机目录即可。

### 2.4 安装前端依赖

```bash
cd 双臂web前端
npm run setup
```

若 npm 源较慢，项目已配置 `.npmrc` 国内镜像；也可手动设置：

```bash
npm config set registry https://registry.npmmirror.com
```

### 2.5 部署机器人资源文件

将 Windows 训练机导出的 `robot_export/` 内容放入前端 `public/robot/`：

```bash
mkdir -p public/robot/trajectories

# 拷贝文件（按实际路径修改）
cp -r /path/to/robot_export/robot.urdf      public/robot/
cp -r /path/to/robot_export/meshes          public/robot/
cp -r /path/to/robot_export/trajectories/*  public/robot/trajectories/
```

最终结构：

```text
双臂web前端/
  public/
    robot/
      robot.urdf
      meshes/
        ...
      trajectories/
        demo_wave.json
```

**验证静态资源可访问**（启动 dev 后）：

```text
http://<工控机IP>:5173/robot/robot.urdf
http://<工控机IP>:5173/robot/trajectories/demo_wave.json
```

### 2.6 安装 3D 依赖

```bash
npm install three urdf-loader
npm install -D @types/three
```

### 2.7 改造首页 3D 播放器

**改造目标**：将 `src/components/RobotPlaceholder.vue` 从占位图改为 URDF + 轨迹播放器。

**改造要点**：

1. 使用 `THREE.Scene` + `URDFLoader` 加载 `/robot/robot.urdf`
2. 使用 `fetch` 加载 `/robot/trajectories/demo_wave.json`
3. 按 `frames` 逐帧调用 `robot.joints[name].setJointValue(angle)` 播放
4. 支持循环播放；保留深色背景以匹配现有 UI
5. 加载中 / 失败时显示提示文字

**涉及文件**：

| 文件 | 操作 |
|------|------|
| `src/components/RobotPlaceholder.vue` | 重写为 Three.js 3D 播放器 |
| `src/views/HomeView.vue` | 无需改动（已引用 `RobotPlaceholder`） |
| `vite.config.ts` | 已配置 `host: 0.0.0.0`，支持局域网访问 |

**核心播放逻辑（参考）**：

```typescript
import * as THREE from 'three'
import URDFLoader from 'urdf-loader'

interface Trajectory {
  name: string
  fps: number
  joint_names: string[]
  frames: { t: number; positions: number[] }[]
}

async function loadTrajectory(url: string): Promise<Trajectory> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`轨迹加载失败: ${url}`)
  return res.json()
}

function playTrajectory(robot: THREE.Object3D & { joints: Record<string, { setJointValue: (v: number) => void }> }, traj: Trajectory) {
  let frame = 0
  const interval = 1000 / traj.fps

  setInterval(() => {
    const { joint_names, positions } = traj.frames[frame]
    joint_names.forEach((name, i) => {
      robot.joints[name]?.setJointValue(positions[i])
    })
    frame = (frame + 1) % traj.frames.length
  }, interval)
}
```

### 2.8 启动与验证

```bash
npm run dev
```

| 检查项 | 期望结果 |
|--------|----------|
| 本机访问 | `http://localhost:5173/` 首页左侧显示 3D 机器人 |
| 局域网访问 | `http://<Ubuntu工控机IP>:5173/` 其他电脑可打开 |
| 动作播放 | 机器人按 `demo_wave.json` 循环运动 |
| 控制台 | 无 URDF / JSON 404 或关节名报错 |

### 2.9 Ubuntu 端验收清单

- [ ] Node.js 22 与 npm 安装成功
- [ ] `npm run setup` 无报错
- [ ] `public/robot/` 资源齐全且 URL 可访问
- [ ] 首页「机器人模型区」显示 URDF 模型
- [ ] 动作轨迹循环播放正常
- [ ] 局域网内其他设备可访问页面

---

## 三、分工与时间建议

| 顺序 | 负责设备 | 任务 | 预估时间 |
|------|----------|------|----------|
| 1 | Windows 训练工控机 | 修正 URDF 路径、导出 meshes | 30 min |
| 2 | Windows 训练工控机 | Isaac Lab 导出 `demo_wave.json` | 30~60 min |
| 3 | Windows → Ubuntu | 拷贝 `robot_export/` | 10 min |
| 4 | Ubuntu 前端工控机 | 安装 Node.js、拉代码、`npm run setup` | 30 min |
| 5 | Ubuntu 前端工控机 | 部署 `public/robot/`、安装 three | 20 min |
| 6 | Ubuntu 前端工控机 | 改造 `RobotPlaceholder.vue` | 1~2 h |
| 7 | Ubuntu 前端工控机 | 联调验证 | 30 min |

**合计**：约 1 个工作日可跑通方案 A。

---

## 四、常见问题

| 现象 | 原因 | 处理 |
|------|------|------|
| 模型不显示 | URDF mesh 路径错误 | 改为 `./meshes/xxx.stl` 相对路径 |
| 模型显示但不动 | 关节名不一致 | 对照 URDF `<joint name>` 与 JSON `joint_names` |
| **模型倒挂或消失** | URDF Z-up vs Three Y-up | 改 `src/types/trajectory.ts` 中 `ROBOT_MODEL_EULER`（当前 `x: Math.PI`）；勿用 `y: Math.PI/2` |
| 模型浮空 | 未贴地 | 确认 `ROBOT_ALIGN_TO_GROUND = true` |
| 动作抖动/过快 | fps 不对 | 检查 JSON `fps` 与 Isaac Lab `sim_dt` |
| 404 找不到 urdf | 文件未放入 `public/robot/` | 检查目录结构与文件名 |
| 局域网打不开 | 防火墙拦截 5173/5174 | Windows：`New-NetFirewallRule`；Ubuntu：`ufw allow` |
| PowerShell 无法 npm | 执行策略拦 `npm.ps1` | 使用 **`npm.cmd run dev`** |
| 端口非 5173 | 5173 被占用 | 看终端输出（如 **5174**） |

---

## 五、后续扩展（方案 A 之后）

| 阶段 | 内容 |
|------|------|
| 第 2 步 | 首页增加动作下拉框，切换多个 JSON 轨迹 |
| 第 3 步 | 增加 FastAPI 网关，Web 按钮触发仿真执行 |
| 第 4 步 | Isaac Sim 实时仿真 + ROS2 + Foxglove 3D 可视化 |
| 第 5 步 | Isaac Lab 策略在线推理，替代预录轨迹 |

方案 A 的 URDF 播放器与 JSON 格式可复用，无需推倒重来。

---

## 六、附录：一键启动命令（Ubuntu）

```bash
cd ~/dual-arm-web/双臂web前端
npm run dev
# 浏览器打开 http://<本机IP>:5173/
```

生产部署（可选）：

```bash
npm run build
npm run preview   # 默认端口 4173
```

---

*文档版本：v1.1 | 方案：A（URDF + 轨迹 JSON 浏览器回放）| 2026-06-10*
