# Cursor 执行手册 — Windows 部署机（计划）

> **机器角色**：Windows 前端部署 / 联调机（与训练机可同一台）  
> **目标**：将 `robot_export/` 部署到 `web-ui/public/robot/`，启动 dev，首页 3D 动作可播放  
> **前提**：训练机已产出 `robot_export/` 并通过 `verify-export.ps1`  
> **状态**：**2026-06-09 本机已部署并通过 verify-plan-a.ps1**；**2026-06-10** 补充朝向/贴地与 `npm.cmd` 说明

---

## 与 Ubuntu 部署机的对应关系

| Ubuntu 手册步骤 | Windows 对应 | 说明 |
|-----------------|--------------|------|
| §1 前置检查 | §1 前置检查 | 检查仓库 + robot_export |
| §2 安装 Node 22 | §2 安装 Node 22 | **若未安装需先询问用户** |
| §3 npm run setup | §3 npm run setup | 相同 |
| §4 deploy-robot-assets | §4 deploy-robot-assets.ps1 | PowerShell 版 |
| §5 确认 RobotPlaceholder | §5 确认代码 | 一般无需改 |
| §6 npm run dev | §6 npm run dev | 相同 |
| §7 防火墙 | §7 Windows 防火墙 | 入站 5173 |
| §8 verify-plan-a | §8 verify-plan-a.ps1 | PowerShell 版 |
| §9 故障处理 | §9 故障表 | 相同逻辑 |

---

## 0. Cursor 开场指令（执行时用）

```text
我是 Windows 部署机。请只执行 docs/cursor/03-部署机-Windows-Cursor执行手册.md，
按顺序逐步执行并运行每步验收命令。RobotPlaceholder.vue 已在仓库实现，优先跑通而非重写。
```

---

## 1. 前置条件检查

```powershell
# 1.1 仓库
Test-Path "D:\project\057-Dual_Arm_Robot2th\Isaac_lab_test\web-ui\package.json"
Test-Path "D:\project\057-Dual_Arm_Robot2th\Isaac_lab_test\web-ui\AGENTS.md"

# 1.2 训练机交付包
$Export = "D:\project\057-Dual_Arm_Robot2th\Isaac_lab_test\robot_export"
Test-Path "$Export\robot.urdf"
Test-Path "$Export\trajectories\demo_wave.json"
Test-Path "$Export\meshes"
```

| 检查项 | 通过标准 |
|--------|----------|
| web-ui 仓库 | 含 `package.json`、`AGENTS.md` |
| robot_export | `robot.urdf`、`demo_wave.json`、`meshes/` 均存在 |
| 训练机验收 | `verify-export.ps1` 输出 `ALL CHECKS PASSED` |

---

## 2. 安装 Node.js 22（**执行前询问用户**）

若 `node -v` 不满足 `>= 20.19` 或 `>= 22.12`：

| 方式 | 命令 / 操作 |
|------|-------------|
| 官方安装包 | [nodejs.org](https://nodejs.org/) 下载 **22 LTS** |
| nvm-windows | `nvm install 22.22.0` → `nvm use 22.22.0` |
| fnm | `fnm install 22` → `fnm use 22` |

验收：

```powershell
node -v    # 期望 v22.x
npm -v     # 期望 >= 10
cd D:\project\057-Dual_Arm_Robot2th\Isaac_lab_test\web-ui
npm run check-env
```

**当前本机状态（2026-06-09 记录）**：Node v22.22.0、npm 11.13.0 已满足，**可跳过安装**。

---

## 3. 安装前端依赖

```powershell
cd D:\project\057-Dual_Arm_Robot2th\Isaac_lab_test\web-ui
npm run setup
# 或
.\scripts\setup-env.ps1
```

验收：

```powershell
Test-Path node_modules\vite
Test-Path node_modules\three
Test-Path node_modules\urdf-loader
```

---

## 4. 部署 robot_export → public/robot/

**方式 A — PowerShell 脚本：**

```powershell
cd D:\project\057-Dual_Arm_Robot2th\Isaac_lab_test\web-ui
powershell -File scripts\deploy-robot-assets.ps1 `
  -ExportDir "D:\project\057-Dual_Arm_Robot2th\Isaac_lab_test\robot_export"
```

**方式 B — 手动复制（与 Ubuntu `deploy-robot-assets.sh` 等价）：**

```powershell
$WebRoot = "D:\project\057-Dual_Arm_Robot2th\Isaac_lab_test\web-ui"
$Export  = "D:\project\057-Dual_Arm_Robot2th\Isaac_lab_test\robot_export"
$Dest    = "$WebRoot\public\robot"

New-Item -ItemType Directory -Force -Path "$Dest\trajectories" | Out-Null
Copy-Item "$Export\robot.urdf" "$Dest\" -Force
Copy-Item "$Export\meshes" "$Dest\" -Recurse -Force
Copy-Item "$Export\trajectories\demo_wave.json" "$Dest\trajectories\" -Force
```

验收：

```powershell
Test-Path public\robot\robot.urdf
Test-Path public\robot\trajectories\demo_wave.json
(Get-ChildItem public\robot\meshes -File).Count -gt 0
```

---

## 5. 确认 3D 播放器（一般无需修改）

| 文件 | 作用 |
|------|------|
| `src/components/RobotPlaceholder.vue` | Three.js + URDF + 轨迹循环播放 |
| `src/views/HomeView.vue` | 首页「机器人模型区」引用 |
| `src/types/trajectory.ts` | URL + **`ROBOT_MODEL_EULER`**（`x: Math.PI`）+ **`ROBOT_ALIGN_TO_GROUND`** |
| `vite.config.ts` | `host: 0.0.0.0`，局域网可访问 |

**已知限制（方案 A）**：step06 底盘用 root kinematic 驱动，JSON 只录关节角；Web 端**双臂抬/放可见**，**底盘平移/旋转不在 JSON 中**（固定基座 URDF）。

---

## 6. 启动开发服务器

```powershell
cd D:\project\057-Dual_Arm_Robot2th\Isaac_lab_test\web-ui
npm.cmd run dev
```

> PowerShell 若 `npm run dev` 报 `PSSecurityException`，必须用 **`npm.cmd run dev`**。

保持终端运行。默认 **http://localhost:5173/**；若 5173 被占用，Vite 自动改用 **5174**（以终端输出为准）。

登录（mock）：`admin` / `admin`

---

## 7. Windows 防火墙（局域网访问失败时）

```powershell
# 管理员 PowerShell
New-NetFirewallRule -DisplayName "Vite Dev 5173" -Direction Inbound -Protocol TCP -LocalPort 5173 -Action Allow
```

---

## 8. 总验收

```powershell
cd D:\project\057-Dual_Arm_Robot2th\Isaac_lab_test\web-ui
powershell -File scripts\verify-plan-a.ps1
# 可选指定 BASE_URL
powershell -File scripts\verify-plan-a.ps1 -BaseUrl "http://127.0.0.1:5173"
```

**人工确认：**

1. 浏览器打开 http://localhost:5173/ ，登录后进入首页
2. 左侧「机器人模型区」显示 TY50 3D 模型（非加载失败提示）
3. 双臂有循环抬/放动作
4. F12 控制台无 404、无 joint 名报错

局域网：`http://<本机IP>:5173/`

---

## 9. 故障处理

| 现象 | 处理 |
|------|------|
| 加载失败 / JSON parse error | 检查 `public/robot/` 是否已部署 |
| 模型显示但不动 | 对比 `demo_wave.json` 的 `joint_names` 与 URDF |
| **模型倒挂 / 从视野消失** | 检查 `src/types/trajectory.ts` 的 `ROBOT_MODEL_EULER`（当前 `x: Math.PI`）；勿设 `y: Math.PI/2` |
| **模型浮在网格上方** | 确认 `ROBOT_ALIGN_TO_GROUND = true` |
| mesh 404 | URDF 内路径须为 `meshes/xxx.STL` 相对路径 |
| PowerShell 无法运行 npm | 改用 **`npm.cmd run dev`** |
| 端口占用 | `netstat -ano \| findstr :5173` 结束占用进程，或使用 Vite 自动分配的 **5174** |
| 只有占位文字 | 确认 dev 服务在跑且资源路径正确 |

---

## 10. 脚本清单

| 脚本 | 作用 |
|------|------|
| `scripts/deploy-robot-assets.ps1` | 部署 `robot_export` → `public/robot/` |
| `scripts/verify-plan-a.ps1` | 部署总验收（HTTP + 文件检查） |

---

## 11. 整包拷贝到其他 Windows 电脑

`web-ui/` 已自带 `public/robot/` 资源，**拷贝整个 `web-ui` 目录即可**，无需再带 Isaac 项目或 `robot_export`。

新电脑步骤：

```powershell
cd <拷贝路径>\web-ui
npm run setup    # 首次安装 node_modules
npm.cmd run dev  # http://localhost:5173  登录 admin/admin
```

**不要拷**：旧机器的 `node_modules`（可选，建议新机器 `npm run setup` 重装）。

---

## 12. 完成标志

- [x] `verify-plan-a.ps1` 全部通过（2026-06-09）
- [x] 首页 3D TY50 双臂动作可播放
- [x] 模型朝向 / 贴地（2026-06-10，`trajectory.ts`）
- [ ] 局域网其他设备可访问（可选）

---

*手册版本：v1.1 | Windows 部署机 | 2026-06-10 已执行*
