# 双臂协作搬运系统 — 重构架构与通信协议 v2.1

**Web 前端 · ROS2 + SMACC2 · 站控运行时 · 无 LabVIEW**

| 文档版本 | 2.1 |
|----------|-----|
| 状态 | 草案（重构索引） |
| 旧系统 | LabVIEW 上位机 + `robot_server` / `vision_server_triple` / `yolo_server` |
| 目标平台 | Ubuntu + ROS2 + Web |

---

## 目录

1. [调整后的总体架构](#一调整后的总体架构)
2. [前端功能划分与站控状态机](#二前端功能划分--站控状态机)
3. [底盘控制（AGV API）](#三底盘控制agv-api)
4. [统一通信协议 DAS v1.0](#四统一通信协议-das-v10)
5. [ROS2 接口](#五ros2-接口station_runtime-为中心)
6. [工程结构](#六ubuntu-工程结构)
7. [多人协作方案](#七多人协作开发方案)
8. [旧系统映射](#八旧系统映射)
9. [附录：端口一览](#附录端口与服务一览)

---

## 一、调整后的总体架构

### 1.1 架构图

```mermaid
flowchart TB
    subgraph L1["① 表现层"]
        WEB["Web 前端<br/>首页 | 手动 | 自动 | 日志 | 设置"]
    end

    subgraph L2["② 接入层"]
        API["Web 后端 FastAPI"]
        WS["WebSocket 推送"]
    end

    subgraph L3["③ 站控运行时 ROS2"]
        SRS["station_runtime 节点<br/>SMACC2 整机状态机<br/>配方 / 日志 / 参数"]
    end

    subgraph L4["④ 领域 ROS2 节点"]
        RN["robot_motion_node"]
        VN["vision_node"]
        SN["safety_node"]
        CN["chassis_node<br/>AGV API 客户端"]
        GW["comm_gateway_node<br/>可选·调试/兼容"]
    end

    subgraph L5["⑤ Python 能力库"]
        RM["robot_motion"]
        VP["vision_positioning"]
        SM["safety_monitor"]
        AGV["agv_client"]
    end

    subgraph L6["⑥ 数据层"]
        DB[("SQLite / PostgreSQL<br/>参数·配方·日志·审计")]
    end

    subgraph L7["⑦ 硬件 / 外设"]
        R1["左臂 RPC"]
        R2["右臂 RPC"]
        CAM1["识别定位相机 ×3<br/>L515×2 + D455×1"]
        CAM2["安防相机 ×3<br/>RealSense + YOLO"]
        AGVH["AGV 控制器 HTTP/TCP"]
    end

    WEB -->|HTTPS| API
    WEB -->|WSS| WS
    API --> DB
    WS --> API
    API -->|rclpy Service/Action| SRS
    SRS --> DB

    SRS -->|Action/Service| RN
    SRS -->|Action/Service| VN
    SRS -->|Action/Service| SN
    SRS -->|Action/Service| CN

    RN --> RM --> R1
    RN --> RM --> R2
    VN --> VP --> CAM1
    SN --> SM --> CAM2
    CN --> AGV --> AGVH

    GW -.->|DAS TCP 调试| RN
    GW -.->|DAS TCP 调试| VN
    GW -.->|DAS TCP 调试| SN
```

### 1.2 部署与算力节点（对齐 v0.4）

| 节点 | 硬件 | 部署包 |
|------|------|--------|
| **边缘服务器**（产线侧标配） | RTX 4090 | `factory_gym`（训练）、Ray RLlib 训练脚本、`policy_registry`、历史日志库 |
| **本体工控机**（机器人舱内） | 157 INT8 TOPS | `task_scheduler`（**TensorRT 推理**）、`station_runtime`、领域 ROS2 节点、`web_api` |

- **边缘练、本体用**：训练与仿真在边缘；**7×24 调度推理在本体**，正常运行不依赖边缘在线。
- 策略经 OTA 下发；断连时本体 **降级规则引擎 + 硬约束**。详见 v0.4 §6.2、§8.1、§8.4。

### 1.1.1 表现层 ↔ 接入层：为何有两种通信方式？

架构图中 Web 前端到接入层有两条线：**HTTPS → FastAPI** 与 **WSS → WebSocket**。这是**同一接入层、两种 HTTP 家族协议**，分工不同，并非两套业务语义。

| 对比项 | HTTPS（REST） | WSS（WebSocket） |
|--------|---------------|------------------|
| 连接模式 | 短连接，请求-响应 | 长连接，双向推送 |
| 典型用途 | 操作指令、查询、配置 CRUD | 实时状态、报警、3D/曲线流 |
| 谁发起 | 几乎总是**浏览器主动** | 服务端可**主动推送** |
| 载荷格式 | JSON；DAS 类请求走 `POST /api/v1/das` | JSON 事件帧 `{ type, ts, payload }` |
| 是否可靠 | 单次请求有明确 HTTP 状态码 | 需心跳 + 断线重连 |
| 延迟 | 毫秒~秒级，适合「点一下等结果」 | 毫秒级，适合 10Hz 入侵/状态条 |

**为什么需要两种而不是只用 REST？**

1. **轮询浪费：** 入侵检测、运行状态、配方进度若用 REST 轮询（如每 100ms 一次），会加重后端与 ROS2 负担；WebSocket 订阅一次即可持续推送。
2. **语义清晰：** 「用户点按钮 → 等一个结果」用 REST；「界面被动刷新 → 持续收数据」用 WS，前后端职责更好划分。
3. **底层仍统一：** REST 的 DAS 请求体与 `proto/das_v1.schema.json` 一致；WS 推送的 `payload` 字段同样引用 DAS 结果结构（如 `IntrusionResult`），**业务 JSON 语义只有一套**。

**数据流示意：**

```text
浏览器 ──HTTPS──► FastAPI ──rclpy──► station_runtime ──► 各节点   （命令、查询、保存配方）
浏览器 ◄──WSS──── FastAPI ◄──订阅── ROS2 Topic          （状态、报警、进度、感知流）
```

WebSocket 服务通常与 FastAPI **同进程或同容器**（如 `web_api` 节点内），架构图画成两个方块是为了强调**两种交互模式**，不是两个独立后端。

### 1.2 三层接口模型

| 层级 | 使用者 | 形式 |
|------|--------|------|
| **L1 Web API** | 浏览器 | `HTTPS` + `WSS`，JSON 与 DAS 信封同构 |
| **L2 ROS2** | `station_runtime`、领域节点 | `Service` / `Action` / `Topic` |
| **L3 DAS/TCP** | 调试工具、脚本、网关 | `TCP :50000`，行 JSON |

**原则：** `proto/das_v1.schema.json` 为唯一语义真源；ROS2 `.srv/.action` 由 Schema 生成；Web API 复用同一 Schema。

### 1.3 核心模块命名

| 中文名 | 英文名 / ROS2 包名 | 职责 |
|--------|-------------------|------|
| **乾元OS / 站控运行时** | `station_runtime` | 整机 SMACC2 状态机；模板/任务调度；参数/日志；对接 Web；**完整上位机后台** |
| Web 前端 | `web/apps/operator-ui` | 五大分页 + 子模块/弹窗（见 [`UI_ARCHITECTURE_简化版.md`](UI_ARCHITECTURE_简化版.md)） |
| Web 后端 | `web_api` | REST、WS、鉴权、DB |
| 机械臂运动控制 | `robot_motion` | 迁自 `synrobotNBfunV5` |
| 视觉定位 | `vision_positioning` | 识别定位相机（ArUco + 料卷） |
| 安防监控 | `safety_monitor` | 安防相机（YOLO 入侵） |
| 底盘控制 | `chassis_control` + `agv_client` | **直接调用 AGV 厂商 API** |
| 通信网关 | `comm_gateway` | DAS 统一入口（调试/兼容旧客户端） |
| 本地数据 | `local_store` | SQLite → PostgreSQL |

> **说明：** 不再使用「作业编排器 / Orchestrator」命名；不再部署 LabVIEW，无渐进迁移阶段。

### 1.4 模块清单

| 模块 | 包/目录 | 技术栈 |
|------|---------|--------|
| Web 前端 | `web/apps/operator-ui` | React 或 Vue + TypeScript |
| Web 后端 | `web_api` | FastAPI |
| 站控运行时 | `station_runtime` | SMACC2 + rclpy |
| 机械臂 | `robot_motion` | Python + `Robot.RPC` |
| 视觉 | `vision_positioning` | Python + RealSense |
| 安防 | `safety_monitor` | Python + YOLO |
| 底盘 | `chassis_control` | Python + AGV HTTP/TCP |
| 通信 | `comm_gateway` | Python TCP |
| 数据 | `database/` | SQL |

---

## 二、前端功能划分 → 站控状态机

> **权威来源：** [`简化版UI.xlsx`](简化版UI.xlsx) + [`UI_ARCHITECTURE_简化版.md`](UI_ARCHITECTURE_简化版.md)（含完整备注说明）。  
> 一级 = 顶栏 **5** 个分页：**首页**、手动模式、自动模式、日志、设置。

### 2.1 前端信息架构（摘要）

与 Excel 一致的核心结构如下（备注全文见 UI 专文档）：

| 一级 | 二级 | 三级 | 四级 |
|------|------|------|------|
| **首页** | — | — | 机器人模型、重要信息摘要 |
| **手动模式** | 感知展示 | — | 传感器 IO、安防相机码流、AGV/机械臂状态 |
| | 子系统控制 | — | 机械臂、移动底盘、相机、传感器手动控制 |
| **自动模式** | 执行 | 选择任务 | 执行 / 暂停恢复 / 撤销 |
| | | 3D 可视化 + 数据（实时） | Foxglove 对接 |
| | 编辑 | 任务（工艺流） | 用户级：地图拖拽 或 条件调度 |
| | | 技能、模板 | 开发者级：VueFlow 积木 |
| | | 仿真 foxglove | 计算验证 / 3D 动画 / 数据曲线 / 参数 / 评价与建议 |
| **日志** | 操作记录；告警与报错 | — | 四类日志内容见 UI 文档 |
| **设置** | 设备参数；用户 BOM | — | 设备参数仅部署；BOM 对用户图文化 |

**相对旧稿修正：** 新增 **首页**；自动·执行**去掉「采集数据」**（Excel 无此项）；**技能**改为 **技能、模板**；**仿真**改为 **仿真 foxglove**（与 Foxglove 集成）。

### 2.1.1 界面层级与导航规则

```text
顶栏（一级 · 5 项）
├── 首页
├── 手动模式 → 感知展示 | 子系统控制
├── 自动模式 → 执行（选择任务 | 3D可视化+数据）| 编辑（任务 | 技能模板 | 仿真foxglove→四级）
├── 日志 → 操作记录 | 告警与报错
└── 设置 → 设备参数 | 用户 BOM
```

| 层级深度 | UI 实现建议 |
|----------|-------------|
| 一级 | 顶部主导航（5 项） |
| 二级 | 页内 Tab 或左侧子菜单 |
| 三级 | 二级 Tab 下的子 Tab |
| 四级 | **模态弹窗**（推荐：仿真 foxglove）或内嵌子 Tab |

### 2.1.2 与后端模块对应

| 前端模块 | 主要后端 / 数据源 |
|----------|-------------------|
| 首页 | 机器人模型 + WS 状态摘要 |
| 手动·感知展示 | IO 传感器、安防相机码流、AGV/机械臂 Topic |
| 手动·子系统·机械臂 | `robot_motion_node` / DAS `motion.*` |
| 手动·子系统·移动底盘 | `chassis_node` / AGV API |
| 手动·子系统·相机 | 识别定位相机 + 安防相机 |
| 自动·执行·选择任务 | DB `tasks` / `task_runs` + **乾元OS** `station_runtime` |
| 自动·执行·3D 实时 | **Foxglove**（见 [`UI_ARCHITECTURE_简化版.md`](UI_ARCHITECTURE_简化版.md)） |
| 自动·编辑·任务（工艺流） | DB `templates` + 地图编辑器 |
| 自动·编辑·技能、模板 | DB `skills` + **VueFlow** |
| 自动·编辑·仿真 foxglove | Foxglove + `POST /api/v1/runtime/simulate` |
| 日志 | `comm_log` + `run_log` + `alarms` + `audit_log` |
| 设置·设备参数 | DB `device_params`（管理员） |
| 设置·用户 BOM | DB `user_bom`（图文化 UI） |

### 2.2 导航与运行状态（补充）

### 2.3 两套状态（不可混用）

| 状态类型 | 存储位置 | 用途 |
|----------|----------|------|
| **UI 导航状态** | Web 前端（可同步 URL/DB） | 当前分页、子 Tab、弹窗开闭 |
| **站控运行状态** | `station_runtime` SMACC2 | 安全联锁、能否控制机械臂/AGV |

Web 通过 API **显式请求**切换运行状态；切换分页**不自动**改变运行状态（除「进入手动」「急停」等明确按钮）。

### 2.4 站控运行状态机（SMACC2）

```mermaid
stateDiagram-v2
    direction LR
    [*] --> OFF
    OFF --> BOOTING: 上电/启动服务
    BOOTING --> STANDBY: 自检通过
    STANDBY --> MANUAL: 进入手动模式
    STANDBY --> AUTO_READY: 进入自动·就绪
    MANUAL --> STANDBY: 退出手动
    AUTO_READY --> AUTO_RUNNING: 启动任务
    AUTO_RUNNING --> AUTO_PAUSED: 暂停/入侵/人工 hold
    AUTO_PAUSED --> AUTO_RUNNING: 继续
    AUTO_RUNNING --> AUTO_READY: 任务完成
    AUTO_PAUSED --> AUTO_READY: 中止任务
    MANUAL --> FAULT: 设备故障
    AUTO_READY --> FAULT: 设备故障
    AUTO_RUNNING --> FAULT: 设备故障
    AUTO_PAUSED --> FAULT: 设备故障
    FAULT --> STANDBY: 确认复位
    MANUAL --> OFF: 关机
    AUTO_READY --> OFF: 关机
    STANDBY --> OFF: 关机
    AUTO_RUNNING --> ESTOP: 急停
    AUTO_PAUSED --> ESTOP: 急停
    MANUAL --> ESTOP: 急停
    ESTOP --> STANDBY: 急停复位+检查
```

| 运行状态 | 含义 | 允许的前端侧重 |
|----------|------|----------------|
| `OFF` | 未上电/服务未起 | 仅设置(只读) |
| `BOOTING` | 自检 | 日志 |
| `STANDBY` | 待机 | 全部可浏览 |
| `MANUAL` | 手动模式 | **手动**分页 |
| `AUTO_READY` | 自动待命 | **自动**（执行/编辑/仿真） |
| `AUTO_RUNNING` | 任务执行中 | 自动·执行 + 3D 监控 |
| `AUTO_PAUSED` | 自动暂停 | 自动 + 日志 |
| `FAULT` | 故障 | 日志 + 设置 |
| `ESTOP` | 急停 | 全页红条 |

### 2.5 前端分页 ↔ 运行状态 权限矩阵

|  | STANDBY | MANUAL | AUTO_READY | AUTO_RUNNING | FAULT/ESTOP |
|--|---------|--------|------------|--------------|-------------|
| 首页 | ✓ | ✓ | ✓ | ✓ | 只读摘要 |
| 手动·感知 | 只读 | ✓ 实时 | 只读 | ✗ | 只读 |
| 手动·子系统 | ✗ | ✓ 控制 | ✗ | ✗ | ✗ |
| 自动·执行 | ✗ | ✗ | ✓ 选任务 | ✓ 监控+Foxglove | ✗ |
| 自动·编辑 | ✗ | ✗ | ✓ | ✗ | ✗ |
| 自动·仿真 foxglove | ✗ | ✗ | ✓ 弹窗 | ✗ | ✗ |
| 日志 | ✓ | ✓ | ✓ | ✓ | ✓ |
| 设置·设备参数 | 管理员 | 管理员 | 管理员 | 管理员 | 管理员 |
| 设置·用户 BOM | ✓ | ✓ | ✓ | 只读 | 只读 |

### 2.6 自动模式：技能 / 模板 / 任务 / 仿真

> **工艺四层模型**（动作→技能→模板→任务）见 [`拓元半人形机器人_技术方案_v0.4.md`](拓元半人形机器人_技术方案_v0.4.md) §5。

| 概念 | 存储表 | 前端技术 | 说明 |
|------|--------|----------|------|
| **技能 Skill** | `skills` | **VueFlow** | **开发者级**；数字化工艺，由动作组成 |
| **模板 Template** | `templates` | 地图拖拽 或 条件调度 UI | **用户级**；场景工艺包，组合多技能+时序 |
| **任务 Task** | `tasks` / `task_runs` | 自动·执行·选择任务 | **运行时**；调用模板 + 现场状态动态实例化 |
| **仿真 foxglove** | 内存/快照 | **Foxglove** | 模板/物理级可行性验证；不连真机 |

**仿真 API：** `POST /api/v1/runtime/simulate`，body `{ "template_id": "..." }`。

**模板步骤示例：**

```json
{
  "name": "split_pick",
  "steps": [
    { "type": "skill", "cmd": "motion.open", "params": {} },
    { "type": "skill", "cmd": "motion.goto_slitter_camera", "params": {} },
    { "type": "skill", "cmd": "vision.detect_marker", "params": { "camera": "left", "marker_id": 39 } },
    { "type": "skill", "cmd": "motion.split_to_vehicle", "params": { "job_id": 100, "orientation": 1, "length_mm": 500, "floor": 2 } }
  ]
}
```

### 2.7 日志（对应前端「日志」分页）

操作记录聚合以下来源（与需求表一致）：

1. 用户操作（`audit_log`）
2. 设备执行状态（`run_log`）
3. 功能响应：正常/报警/报错（`comm_log` + `alarms`）
4. 设备与传感器健康：正常/报警/报错（`system.health`、各节点状态）

---

## 三、底盘控制（AGV API）

| 项 | 说明 |
|----|------|
| 实现 | `chassis_node` + `agv_client` |
| 协议 | AGV 厂商 REST / WebSocket / TCP（按现场文档） |
| 配置 | `device_params.agv`（DB） |
| **禁止** | LabVIEW、DAS 底盘桥 |

**配置示例：**

```json
{
  "agv": {
    "base_url": "http://192.168.58.26",
    "api_version": "v1",
    "timeout_s": 30,
    "auth": { "type": "token", "token_env": "AGV_TOKEN" }
  }
}
```

**DAS 命令与 AGV API 映射（实施时按厂商文档调整路径）：**

| DAS cmd | AGV API（示例） | 说明 |
|---------|-----------------|------|
| `chassis.status` | `GET /api/v1/robot/status` | 状态、电量 |
| `chassis.get_pose` | `GET /api/v1/robot/pose` | x, y, theta |
| `chassis.move_to` | `POST /api/v1/navigation/goto` | `station_id` |
| `chassis.cancel` | `POST /api/v1/navigation/cancel` | 取消导航 |
| `chassis.estop` | `POST /api/v1/robot/estop` | 软急停 |

---

## 四、统一通信协议 DAS v1.0

### 4.1 设计目标

| 目标 | 做法 |
|------|------|
| 语义一致 | Web、`station_runtime`、`comm_gateway` 共用 Schema |
| 类型明确 | `result` **禁止** JSON 字符串套 JSON |
| 可追踪 | 每条请求带 `id`，写入 `comm_log` |
| 可扩展 | `cmd` 使用 `域.动作`；不兼容变更升 `ver` |

### 4.2 传输层

| 项目 | 规定 |
|------|------|
| TCP 网关 | `0.0.0.0:50000`（`comm_gateway`） |
| Web 入口 | `POST /api/v1/das` |
| 编码 | UTF-8 |
| TCP 分帧 | 单行 JSON + `\n` |
| 最大行长 | 64KB（超限 `COMM_PAYLOAD_TOO_LARGE`） |
| 超时 | 默认 30s；`motion.*` 作业 300s；`chassis.move_to` 600s |
| 并发 | `target=robot` 作业类串行；查询可并行 |

### 4.3 请求信封

```json
{
  "ver": "1.0",
  "id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "ts": 1716800000123,
  "source": "web",
  "target": "robot",
  "cmd": "motion.split_to_vehicle",
  "params": {
    "job_id": 100,
    "orientation": 1,
    "length_mm": 500.0,
    "floor": 2
  }
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `ver` | string | ✓ | 当前 `"1.0"` |
| `id` | string | ✓ | UUID v4 |
| `ts` | int64 | ○ | 毫秒时间戳 |
| `source` | string | ✓ | `web` \| `station_runtime` \| `gateway` \| `debug` \| `test` |
| `target` | string | ✓ | `system` \| `robot` \| `vision` \| `safety` \| `chassis` |
| `cmd` | string | ✓ | `域.动作` |
| `params` | object | ○ | 默认 `{}` |

### 4.4 响应信封

```json
{
  "ver": "1.0",
  "id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "status": "OK",
  "cmd": "motion.split_to_vehicle",
  "result": { "code": 1 },
  "error": null,
  "message": "分切机取卷完成",
  "elapsed_ms": 45230
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `status` | string | ✓ | 见 §4.5 |
| `result` | any | ○ | 成功时的业务数据 |
| `error` | object | ○ | 失败时填写 |
| `message` | string | ○ | 界面展示 |
| `elapsed_ms` | int | ○ | 服务端耗时 |

### 4.5 `status` 枚举

| status | HTTP 映射 | 含义 | 处理 |
|--------|-----------|------|------|
| `OK` | 200 | 成功 | 解析 `result` |
| `BUSY` | 409 | 独占资源忙 | 退避重试 |
| `PAUSE` | 200 | 安防联锁 | → `AUTO_PAUSED` |
| `REJECTED` | 422 | 前置条件不满足 | 提示操作员 |
| `ERROR` | 500 | 业务失败 | 读 `error.code` |
| `TIMEOUT` | 504 | 超时 | 安全停机流程 |

### 4.6 `error` 对象

```json
{
  "code": "ROBOT_ARMS_NOT_OPEN",
  "layer": "robot",
  "detail": "请先执行 motion.open",
  "retryable": false,
  "data": {}
}
```

### 4.7 命令注册表

#### A. `target=system`

| cmd | 阻塞 | params | result（成功） |
|-----|------|--------|----------------|
| `system.ping` | 否 | `{}` | `{ "pong": true, "server_time_ms": 0 }` |
| `system.health` | 否 | `{}` | `{ "robot","vision","safety","chassis","station_runtime": "UP\|DOWN" }` |
| `system.version` | 否 | `{}` | 各组件版本号 |
| `system.shutdown` | 是 | `{ "service": "robot\|vision\|safety\|chassis\|gateway\|all" }` | `{ "accepted": true }` |

#### B. `target=robot`

| cmd | 旧 cmd | 阻塞 | 前置 | params | result |
|-----|--------|------|------|--------|--------|
| `motion.open` | `openarm` | 是 | — | `{}` | `{ "code": 1 }` |
| `motion.close` | `closearm` | 是 | — | `{}` | `{ "code": 1 }` |
| `motion.goto_slitter_camera` | `photo_fq_pose` | 是 | ready | `{}` | `{ "code": int }` |
| `motion.goto_rack_camera` | `move2pose` | 是 | ready | `{ "floor": int }` | `{ "code": int }` |
| `motion.split_to_vehicle` | `split_2_car` | 是 | ready | JobParams | `{ "code": int }` |
| `motion.vehicle_to_slitter` | `car_2_split` | 是 | ready | JobParams | 同上 |
| `motion.vehicle_to_full_rack` | `car_2_full` | 是 | ready | JobParams | 同上 |
| `motion.empty_to_vehicle` | `empty_2_car` | 是 | ready | JobParams | 同上 |
| `motion.hold_to_agv_j` | `hold_2_agvJ` | 是 | ready | JobParams | 同上 |
| `motion.agv_j_to_hold` | `agvJ_2_hold` | 是 | ready | JobParams | 同上 |
| `motion.get_error_io` | `get_error_status` | 否 | — | `{}` | `{ "left_error", "right_error", "ok" }` |
| `motion.is_ready` | `check_robots_open` | 否 | — | `{}` | `{ "ready": bool }` |
| `motion.service_status` | `get_status` | 否 | — | `{}` | `{ "state", "current_cmd" }` |

**JobParams：**

```json
{ "job_id": 100, "orientation": 1, "length_mm": 500.0, "floor": 2 }
```

| 字段 | 类型 | 说明 |
|------|------|------|
| `job_id` | int | 原 `ID` |
| `orientation` | int | 卷向 |
| `length_mm` | float | 原 `length` |
| `floor` | int | 层/工位 |

**非阻塞查询（robot_server 旧逻辑）：** `motion.get_error_io`、`motion.is_ready`、`motion.service_status` 在 BUSY 时仍可执行（重构时建议在 `station_runtime` 层统一）。

#### C. `target=vision`

| cmd | 旧 cmd | params | result |
|-----|--------|--------|--------|
| `vision.detect_marker` | `detect` | DetectParams | DetectResult |
| `vision.health` | `status` | `{ "camera": "left\|right\|head" }` | HealthResult |
| `vision.health_all` | `check_vision` | `{}` | `{ "all_ready", "cameras":{} }` |
| `vision.detect_rolls` | `detect_rolls` | `{ "threshold": 11000 }` | `{ "layers": ["1","0","1"] }` |
| `vision.shutdown` | `shutdown` | `{ "camera": "left\|right\|head\|all" }` | `{ "accepted": true }` |

**DetectParams：**

```json
{
  "camera": "left",
  "robot_pose": [0, 0, 0, 0, 0, 0],
  "iterations": 10,
  "marker_id": 100
}
```

**DetectResult：**

```json
{
  "detected": true,
  "marker_id": 100,
  "pose_mm_deg": [123.45, -67.8, 890.12, 1.2, 3.4, 5.6],
  "elapsed_ms": 1523
}
```

**相机配置键（`device_params.vision.*.serial`）：**

| camera | 默认序列号（旧配置） |
|--------|---------------------|
| left | `f1381811` |
| right | `f1380412` |
| head | `338522301168` |

#### D. `target=safety`

| cmd | 旧 cmd | params | result | status 注意 |
|-----|--------|--------|--------|-------------|
| `safety.server_ready` | `getServerStatus` | `{}` | `{ "ready": bool }` | |
| `safety.intrusion_status` | `getIntrusionStatus` | `{}` | IntrusionResult | 入侵 → `PAUSE` |
| `safety.camera_status` | `getLcameraStatus` | `{}` | `{ "cameras": [] }` | 掉线 → `ERROR` |
| `safety.shutdown` | `shutdown` | `{}` | `{ "accepted": true }` | |

**IntrusionResult：**

```json
{
  "any_intrusion": false,
  "cameras": {
    "left": { "intrusion": false, "online": true },
    "right": { "intrusion": false, "online": true },
    "center": { "intrusion": false, "online": true }
  }
}
```

#### E. `target=chassis`

| cmd | 阻塞 | params | result |
|-----|------|--------|--------|
| `chassis.status` | 否 | `{}` | `{ "state", "battery_pct", "error_code" }` |
| `chassis.get_pose` | 否 | `{}` | `{ "x", "y", "theta", "map_id" }` |
| `chassis.move_to` | 是 | `{ "station_id", "timeout_s": 600 }` | `{ "arrived", "elapsed_s" }` |
| `chassis.cancel` | 是 | `{}` | `{ "cancelled": true }` |
| `chassis.estop` | 是 | `{}` | `{ "stopped": true }` |

### 4.8 Web 专用 API

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/v1/das` | body = DAS 请求信封 |
| GET | `/api/v1/runtime/state` | 当前 `run_state` 等 |
| POST | `/api/v1/runtime/mode` | `enter_manual` / `enter_auto_ready` / `estop_reset` |
| GET/PUT | `/api/v1/params/device` | 设备参数（管理员） |
| GET/PUT | `/api/v1/params/bom` | 用户 BOM |
| CRUD | `/api/v1/templates` | 模板（工艺流） |
| CRUD | `/api/v1/skills` | 技能 |
| POST | `/api/v1/runtime/simulate` | 仿真 |
| GET | `/api/v1/logs/operations` | 操作记录 |
| GET | `/api/v1/logs/alarms` | 告警 |
| WS | `/ws/v1/stream` | 实时推送 |

**WebSocket 事件类型：**

```json
{ "type": "runtime_state", "ts": 1716800000123, "payload": { "run_state": "AUTO_RUNNING" } }
{ "type": "intrusion", "payload": { "any_intrusion": true } }
{ "type": "alarm", "payload": { "code": "...", "severity": "error" } }
{ "type": "task_progress", "payload": { "step": 3, "total": 10, "name": "..." } }
```

### 4.9 全局错误码（节选）

| code | layer | retryable |
|------|-------|-----------|
| `COMM_JSON_INVALID` | system | false |
| `COMM_UNKNOWN_CMD` | system | false |
| `COMM_UNSUPPORTED_VERSION` | system | false |
| `COMM_TARGET_DOWN` | system | true |
| `COMM_PAYLOAD_TOO_LARGE` | system | false |
| `ROBOT_ARMS_NOT_OPEN` | robot | false |
| `ROBOT_MOTION_FAILED` | robot | false |
| `VISION_CAMERA_OFFLINE` | vision | true |
| `VISION_MARKER_NOT_FOUND` | vision | true |
| `VISION_ROLLS_HEAD_ONLY` | vision | false |
| `SAFETY_CAMERA_OFFLINE` | safety | true |
| `SAFETY_INTRUSION` | safety | true |
| `CHASSIS_AGV_ERROR` | chassis | 视情况 |
| `CHASSIS_NAV_TIMEOUT` | chassis | true |
| `RUNTIME_INVALID_TRANSITION` | station_runtime | false |
| `RUNTIME_TEMPLATE_INVALID` | station_runtime | false |

完整列表见 [`proto/errors.yaml`](../proto/errors.yaml)；协议详表见 [`DAS_PROTOCOL_v1.0.md`](DAS_PROTOCOL_v1.0.md)。

### 4.10 数据库表（与协议绑定）

| 表 | 写入方 | 内容 |
|----|--------|------|
| `device_params` | Web 管理员 | IP、相机 SN、AGV URL、阈值 |
| `user_bom` | Web 用户 | 产品变量 |
| `skills` | Web 开发 | 技能定义 |
| `templates` | Web 用户 | 模板 JSON（技能组合与时序） |
| `tasks` / `task_runs` | 乾元OS / Web | 任务实例与执行记录 |
| `comm_log` | gateway / web_api | 每条 DAS：`id, cmd, status, error_code, elapsed_ms` |
| `run_log` | station_runtime | SMACC 状态转移 |
| `audit_log` | web_api | 用户点击/操作 |
| `alarms` | 各节点 | 告警历史 |

---

## 五、ROS2 接口（`station_runtime` 为中心）

### 5.1 推荐 ROS2 发行版

- Ubuntu 22.04 → **ROS2 Humble**
- Ubuntu 24.04 → **ROS2 Jazzy**

团队选定后全仓统一，写入 `deploy/README.md`。

### 5.2 Action（长时任务）

| Action | 对应 DAS | 超时 |
|--------|----------|------|
| `ExecuteMotion` | `motion.*`（作业类） | 300s |
| `GotoCameraPose` | `motion.goto_*` | 120s |
| `ExecuteVision` | `vision.detect_marker` 等 | 30s |
| `MoveChassis` | `chassis.move_to` | 600s |

### 5.3 Service（短时）

| Service | 对应 DAS |
|---------|----------|
| `GetMotionReady` | `motion.is_ready` |
| `GetErrorIo` | `motion.get_error_io` |
| `VisionHealthAll` | `vision.health_all` |
| `GetIntrusion` | `safety.intrusion_status` |
| `SystemHealth` | `system.health` |
| `SetRunMode` | 切换 MANUAL / AUTO_READY 等 |
| `GetRunState` | 当前 SMACC 状态 |

### 5.4 Topic

| Topic | 说明 |
|-------|------|
| `/station/runtime_state` | Web 状态条 |
| `/safety/intrusion` | 10Hz 联锁 |
| `/robot/error_io` | 周期诊断 |
| `/system/alarms` | 报警流 |
| `/perception/stream` | 手动模式感知展示 |

---

## 六、Ubuntu 工程结构

```text
dual_arm_ws/
├── docs/
│   ├── ARCHITECTURE_v2.1.md          # 系统架构
│   ├── UI_ARCHITECTURE_简化版.md    # UI 信息架构（来源：简化版UI.xlsx）
│   ├── 简化版UI.xlsx                 # UI 需求原表
│   ├── DAS_PROTOCOL_v1.0.md          # 通信协议
│   └── ADR/
├── proto/
│   ├── das_v1.schema.json
│   └── errors.yaml
├── database/
│   ├── schema.sql
│   └── migrations/
├── src/
│   ├── dual_arm_msgs/
│   ├── das_common/
│   ├── comm_gateway/
│   ├── station_runtime/              # ★ 站控运行时
│   ├── robot_motion/
│   ├── vision_positioning/
│   ├── safety_monitor/
│   ├── chassis_control/
│   ├── task_scheduler/              # 推理→本体；训练脚本→边缘服务器
│   ├── factory_gym/                 # 离散事件仿真，部署于边缘服务器
│   └── web_api/
├── web/
│   ├── apps/operator-ui/
│   └── packages/das-client-ts/
├── deploy/
│   ├── docker-compose.yml
│   └── systemd/
└── tests/
    ├── protocol/
    ├── ros2/
    └── e2e/
```

**不包含：** `labview/` 目录及任何 VI 桥接代码。

---

## 七、多人协作开发方案

### 7.1 团队分工

| 代号 | 职责 | 路径 | 里程碑 |
|------|------|------|--------|
| T0 | 协议 + Schema + CI | `proto/`, `das_common` | M0 契约冻结 |
| T1 | ROS2 平台 | workspace, launch | M1 可 colcon build |
| T2 | **站控运行时** | `station_runtime` | M4 配方跑通 |
| T3 | 机械臂 | `robot_motion` | M3 全 motion 命令 |
| T4 | 视觉 | `vision_positioning` | M3 detect/rolls |
| T5 | 安防 | `safety_monitor` | M2 入侵联锁 |
| T6 | 底盘 + AGV | `chassis_control` | M5 AGV 实车 |
| T7 | Web 全栈 | `web/`, `web_api` | M4 替代旧 HMI |
| T8 | DevOps + DB | `database/`, `deploy/` | 全程 CI |

### 7.2 里程碑（约 10 周）

| 周 | 里程碑 | 验收 |
|----|--------|------|
| 1 | M0 契约 | `tests/protocol` 全绿 |
| 2 | M1 ROS2 骨架 | `system.health` 通 |
| 3 | M2 垂直切片 | safety → PAUSE → Web 红条 |
| 4–5 | M3 领域迁移 | 全部 motion/vision Action |
| 6–7 | M4 站控+Web | 一条模板端到端任务跑通 |
| 8 | M5 AGV | `chassis.move_to` 实车或仿真 |
| 9–10 | M6 硬化 | 72h 稳定性 |

### 7.3 Git 规范

| 项 | 规则 |
|----|------|
| 仓库 | 单 monorepo `dual_arm_ws` |
| 分支 | `main` / `develop` / `feat/<team>-<topic>` |
| CODEOWNERS | `proto/`→T0；`station_runtime/`→T2；`web/`→T7 |
| PR | `colcon build` + `pytest tests/protocol` + 前端 lint |
| 协议变更 | 必须更新 `proto/` + ADR |

### 7.4 协作原则

1. **接口先行：** 第 1 周冻结 `das_v1.schema.json`。
2. **禁止绕过站控：** 生产环境 Web 不得直发 `motion.*`（`run_state==MANUAL` 点动除外）。
3. **禁止 LabVIEW：** 不得提交 LV 相关代码。
4. **底盘仅 AGV API：** 由 T6 维护 `agv_client` 与厂商文档对齐。

### 7.5 依赖顺序

```text
Week1:  T0 proto ──────────────────► 全员
Week2:  T1 msgs + T7 Web Mock ─────► 并行
Week3:  T3 T4 T5 Mock 节点 ─────────► 并行
Week4:  T2 SMACC + Mock Actions
Week5–6: T3 T4 T5 真机
Week7:  T2 + T7 联调
Week8:  T6 AGV
```

---

## 八、旧系统映射

| 旧组件 | 新组件 |
|--------|--------|
| LabVIEW 上位机 + HMI | Web + `station_runtime` |
| `robot_server.py` :50002 | `robot_motion_node` + DAS；网关 :50000 |
| `vision_server_triple` :9997–9999 | `vision_node`（单服务多相机） |
| `yolo_server.py` :8888 | `safety_node` :50003 |
| LabVIEW 底盘 | `chassis_node` + AGV API |
| `synrobotNBfunV5` | `robot_motion` 库（渐进迁移） |

**旧 cmd → 新 cmd 对照：** 见 §4.7 各表「旧 cmd」列。

**过渡期适配（可选）：** `comm_gateway` 提供 Legacy Adapter，将 `split_2_car` 等映射为 `motion.split_to_vehicle`，便于旧脚本调试。

---

## 附录：端口与服务一览

| 服务 | 地址 | 协议 |
|------|------|------|
| Web UI | `:8080` | HTTP |
| Web API | `:8000` | REST + WS |
| DAS Gateway | `:50000` | TCP DAS |
| robot（调试） | `:50001` | DAS |
| vision（调试） | `:50002` | DAS |
| safety（调试） | `:50003` | DAS |
| 左臂 RPC | `192.168.58.3` | 厂商协议 |
| 右臂 RPC | `192.168.58.2` | 厂商协议 |
| AGV | `device_params.agv.base_url` | 厂商 API |

---

## 修订记录

| 版本 | 日期 | 说明 |
|------|------|------|
| 2.1 | 2026-05-27 | 同步 `简化版UI.xlsx`：首页、Foxglove/VueFlow、技能模板、去掉采集数据 |
| 2.2 | 2026-06-11 | `recipes`→`templates`；API `/api/v1/templates`；WS `task_progress`；对齐四层工艺模型 |

---

*本文档为系统架构索引。协议契约见 [`DAS_PROTOCOL_v1.0.md`](DAS_PROTOCOL_v1.0.md)、[`proto/das_v1.schema.json`](../proto/das_v1.schema.json)、[`proto/errors.yaml`](../proto/errors.yaml)。*
