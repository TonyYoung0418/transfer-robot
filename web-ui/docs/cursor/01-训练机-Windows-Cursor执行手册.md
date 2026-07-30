# Cursor 执行手册 — Windows 训练机

> **机器角色**：训练工控机（Windows）  
> **目标**：产出 `robot_export/` 交付包  
> **禁止**：修改本仓库 `双臂web前端` 内的 Vue 代码（那是部署机的工作）

---

## 0. Cursor 开场指令（复制粘贴）

```text
我是 Windows 训练机。请只执行 docs/cursor/01-训练机-Windows-Cursor执行手册.md，
不要改双臂web前端里的 Vue 代码。每完成一步就运行验收命令，失败则停下排查。
```

---

## 1. 前置条件检查

在 **PowerShell** 中执行：

```powershell
# 1.1 确认在项目根（含 Isaac Lab 仿真脚本和 URDF 的目录）
Get-Location

# 1.2 确认 Python 可用（Isaac Lab 环境）
python --version

# 1.3 确认 URDF 文件存在（将 YOUR_URDF 换成实际路径）
Test-Path "YOUR_URDF\robot.urdf"
```

| 检查项 | 通过标准 |
|--------|----------|
| URDF 存在 | `Test-Path` 返回 `True` |
| Isaac Lab 可运行 | 用户确认近期跑通过简单动作 |

**未通过则停止**，不要继续后续步骤。

---

## 2. 创建固定输出目录

在 **Isaac 项目根目录**（与 URDF 同级或你指定的根）执行：

```powershell
$ExportRoot = Join-Path (Get-Location) "robot_export"
New-Item -ItemType Directory -Force -Path $ExportRoot, "$ExportRoot\meshes", "$ExportRoot\trajectories" | Out-Null
Write-Host "导出目录: $ExportRoot"
```

**固定结构（不得改名）：**

```text
robot_export/
├── robot.urdf
├── meshes/
└── trajectories/
    └── demo_wave.json
```

---

## 3. 复制并修正 URDF + meshes

### 3.1 复制文件

```powershell
# 将 YOUR_URDF_DIR 换成实际 URDF 所在目录
$UrdfDir = "YOUR_URDF_DIR"
Copy-Item "$UrdfDir\robot.urdf" "$ExportRoot\robot.urdf" -Force
Copy-Item "$UrdfDir\meshes\*" "$ExportRoot\meshes\" -Recurse -Force
```

### 3.2 修正 URDF 内 mesh 路径

用 Cursor 打开 `robot_export/robot.urdf`，**全局替换**：

| 修改前 | 修改后 |
|--------|--------|
| `package://<任意包名>/meshes/` | `meshes/` |
| `package://<任意包名>/` | `meshes/` |

**规则**：所有 `<mesh filename="...">` 必须是相对于 `robot.urdf` 的路径，例如 `meshes/base_link.stl`。

### 3.3 提取可动关节名

```powershell
Select-String -Path "$ExportRoot\robot.urdf" -Pattern '<joint name="([^"]+)" type="(revolute|prismatic)"' |
  ForEach-Object { $_.Matches.Groups[1].Value }
```

将输出列表保存，记为 `JOINT_NAMES`，**下一步 JSON 必须使用同一批名称、同一顺序**。

### 3.4 本步验收

```powershell
# mesh 引用文件都存在
[xml]$urdf = Get-Content "$ExportRoot\robot.urdf"
$meshes = $urdf.robot.link.collision.geometry.mesh | ForEach-Object { $_.filename }
$meshes += $urdf.robot.link.visual.geometry.mesh | ForEach-Object { $_.filename }
$missing = $meshes | Where-Object { $_ -and -not (Test-Path (Join-Path $ExportRoot $_)) }
if ($missing) { Write-Error "缺少 mesh: $missing" } else { Write-Host "URDF mesh 检查通过" }
```

---

## 4. 从 Isaac Lab 导出 demo_wave.json

### 4.1 使用模板脚本

复制本仓库模板到你的 Isaac 项目：

```powershell
# 在 Isaac 项目根执行（将 WEB_REPO 换成双臂web前端 clone 路径）
$WebRepo = "WEB_REPO\双臂web前端"
Copy-Item "$WebRepo\docs\cursor\templates\export_trajectory.py" ".\export_trajectory.py"
```

### 4.2 编辑 export_trajectory.py

**必须修改的 3 个变量：**

```python
EXPORT_DIR = r"<robot_export 绝对路径>"      # 例: H:\isaac_project\robot_export
JOINT_NAMES = ["joint1", "joint2", ...]      # 与步骤 3.3 完全一致
OUTPUT_FILE = "demo_wave.json"               # 固定，不要改
```

在 Isaac Lab 仿真循环中调用模板里的 `record_frame(robot, step, sim_dt)`。

### 4.3 运行导出

```powershell
# 在 Isaac Lab 的 Python 环境中执行你的仿真脚本，确保生成 JSON
python your_isaac_play_script.py
# 或直接运行集成了导出逻辑的脚本
```

### 4.4 本步验收

```powershell
$JsonPath = "$ExportRoot\trajectories\demo_wave.json"
if (-not (Test-Path $JsonPath)) { throw "缺少 demo_wave.json" }
$j = Get-Content $JsonPath -Raw | ConvertFrom-Json
if ($j.frames.Count -lt 10) { throw "帧数不足 10" }
if ($j.joint_names.Count -lt 1) { throw "joint_names 为空" }
Write-Host "JSON 检查通过: $($j.frames.Count) 帧, $($j.joint_names.Count) 关节"
```

---

## 5. 训练机总验收

在 `双臂web前端` 仓库根目录执行：

```powershell
cd WEB_REPO\双臂web前端
powershell -File scripts\verify-export.ps1 -ExportDir "<robot_export绝对路径>"
```

**通过标准**：脚本输出 `ALL CHECKS PASSED`，并生成 `robot_export/manifest.json`。

---

## 6. 交付给部署机

任选一种方式，将 **整个 `robot_export/` 文件夹** 交给 Ubuntu 部署机：

| 方式 | 操作 |
|------|------|
| U 盘 | 复制 `robot_export/` 到 U 盘 |
| 局域网 | 共享文件夹 / `scp -r robot_export user@ubuntu-ip:~/` |
| Git LFS | 仅当 mesh 文件不太大时使用 |

**部署机接收后放置位置（由部署机执行，训练机仅知晓）：**

```text
双臂web前端/public/robot/   ← robot_export 内的全部内容
```

---

## 7. 故障处理（Cursor 按表排查）

| 现象 | 处理 |
|------|------|
| mesh 检查失败 | 回到步骤 3.2 修正 URDF 路径 |
| JSON 关节名与 URDF 不一致 | 重新导出，统一用步骤 3.3 的列表 |
| Isaac API 读不到 joint_pos | 在模板脚本中改用你环境的 articulation API，但 JSON 格式不变 |
| verify-export.ps1 失败 | 根据脚本输出的 `[FAIL]` 项逐项修复，不要跳过 |

---

*手册版本：v1.0 | 仅用于 Windows 训练机*
