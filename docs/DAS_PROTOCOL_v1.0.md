# DAS v1.0 — Dual-Arm System Protocol

**双臂协作系统统一通信协议**

| 项目 | 值 |
|------|-----|
| 协议版本 | `1.0` |
| 机器契约 | [`../proto/das_v1.schema.json`](../proto/das_v1.schema.json) |
| 错误码表 | [`../proto/errors.yaml`](../proto/errors.yaml) |
| 系统架构 | [`ARCHITECTURE_v2.1.md`](ARCHITECTURE_v2.1.md) |
| 状态 | 草案（M0 契约冻结） |

---

## 目录

1. [概述](#1-概述)
2. [传输层](#2-传输层)
3. [请求信封](#3-请求信封)
4. [响应信封](#4-响应信封)
5. [status 与 error](#5-status-与-error)
6. [命令注册表](#6-命令注册表)
7. [Web API 映射](#7-web-api-映射)
8. [旧协议迁移](#8-旧协议迁移)
9. [实现约定](#9-实现约定)

---

## 1. 概述

### 1.1 什么是 DAS

**DAS（Dual-Arm System Protocol）** 是本重构项目中所有模块对外通信的**唯一 JSON 契约**，适用于：

- Web 后端 ↔ 浏览器（经 REST/WS 封装）
- `station_runtime` ↔ 各领域 ROS2 节点（经 rclpy 或 gateway）
- `comm_gateway` ↔ 调试客户端（TCP）
- 单元测试 / Mock 节点

### 1.2 设计原则

| 原则 | 说明 |
|------|------|
| 同构 | Web、ROS2、TCP 使用相同字段语义 |
| 强类型 | `result` 为 JSON object/array/标量，**禁止**字符串套 JSON |
| 可追踪 | 每条请求必须带 UUID `id`，写入 `comm_log` |
| 可扩展 | 新增命令用 `域.动作`；破坏性变更升 `ver` |

### 1.3 与 Schema 的关系

| 文件 | 用途 |
|------|------|
| **本文档** | 人类可读：功能说明、示例、处理建议 |
| **`proto/das_v1.schema.json`** | CI 校验、代码生成、Gateway 校验 |
| **`proto/errors.yaml`** | 错误码枚举与中文说明 |

改协议时：**三处同步更新**。

---

## 2. 传输层

### 2.1 接入方式

| 方式 | 地址 | 说明 |
|------|------|------|
| TCP 网关 | `0.0.0.0:50000` | `comm_gateway`，长连接 |
| Web | `POST /api/v1/das` | body 为请求信封 |
| 子服务直连（调试） | `:50001` robot / `:50002` vision / `:50003` safety | 可选 |

### 2.2 分帧与编码

```
客户端 ──► 单行 JSON + \n ──► 服务端
服务端 ──► 单行 JSON + \n ──► 客户端
```

| 项 | 规定 |
|----|------|
| 编码 | UTF-8 |
| 分帧 | 每行一条完整 JSON，以 `\n`（0x0A）结尾 |
| 最大行长 | 65536 字节，超出返回 `COMM_PAYLOAD_TOO_LARGE` |
| 连接 | TCP 长连接；同一连接可连续发送多条请求 |

### 2.3 超时建议

| 命令类型 | 客户端超时 |
|----------|------------|
| 查询类（ping、health、is_ready 等） | 30 s |
| `motion.*` 作业类 | 300 s |
| `vision.detect_marker` | 30 s |
| `chassis.move_to` | 600 s |

### 2.4 并发规则

| target | 规则 |
|--------|------|
| `robot` | 作业类命令**串行**；标记 `nonBlockingWhenBusy` 的查询可并行 |
| `vision` | `detect_*` 串行；health 可并行 |
| `safety` | 全部只读，可并行 |
| `chassis` | `move_to` 串行 |

---

## 3. 请求信封

### 3.1 结构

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

### 3.2 字段说明

| 字段 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| `ver` | string | ✓ | 固定 `"1.0"` |
| `id` | string | ✓ | UUID v4，全局唯一 |
| `ts` | integer | ○ | 客户端毫秒时间戳 |
| `source` | string | ✓ | 见 §3.3 |
| `target` | string | ✓ | 见 §3.4 |
| `cmd` | string | ✓ | 见 §6 命令表 |
| `params` | object | ○ | 默认 `{}` |

### 3.3 `source` 枚举

| 值 | 说明 |
|----|------|
| `web` | Web 后端转发 |
| `station_runtime` | 站控运行时 SMACC2 |
| `gateway` | 通信网关内部 |
| `debug` | 人工调试工具 |
| `test` | 自动化测试 |

### 3.4 `target` 与 `cmd` 域对应

| target | cmd 前缀 | 服务 |
|--------|----------|------|
| `system` | `system.*` | gateway / 聚合 |
| `robot` | `motion.*` | robot_motion_node |
| `vision` | `vision.*` | vision_node |
| `safety` | `safety.*` | safety_node |
| `chassis` | `chassis.*` | chassis_node |

`target` 与 `cmd` 域不一致时返回 `COMM_ROUTE_MISMATCH`。

---

## 4. 响应信封

### 4.1 成功示例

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

### 4.2 失败示例

```json
{
  "ver": "1.0",
  "id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "status": "REJECTED",
  "cmd": "motion.split_to_vehicle",
  "result": null,
  "error": {
    "code": "ROBOT_ARMS_NOT_OPEN",
    "layer": "robot",
    "detail": "请先执行 motion.open",
    "retryable": false,
    "data": {}
  },
  "message": "双臂未处于工作状态",
  "elapsed_ms": 12
}
```

### 4.3 字段说明

| 字段 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| `ver` | string | ✓ | 与请求一致 |
| `id` | string | ✓ | 回显请求 `id` |
| `status` | string | ✓ | 见 §5.1 |
| `cmd` | string | ✓ | 回显 |
| `result` | any | ○ | 成功时的业务数据 |
| `error` | object \| null | ○ | 失败时填写 |
| `message` | string | ○ | 界面展示用 |
| `elapsed_ms` | integer | ○ | 服务端处理耗时 |

---

## 5. status 与 error

### 5.1 `status` 枚举

| status | HTTP 建议 | 含义 | 调用方处理 |
|--------|-----------|------|------------|
| `OK` | 200 | 成功 | 读 `result` |
| `BUSY` | 409 | 服务独占忙 | 退避重试 |
| `PAUSE` | 200 | 安防联锁 | `station_runtime` → `AUTO_PAUSED` |
| `REJECTED` | 422 | 前置条件不满足 | 提示操作员 |
| `ERROR` | 500 | 业务失败 | 读 `error.code` |
| `TIMEOUT` | 504 | 执行超时 | 安全停机流程 |

> **注意：** `safety.intrusion_status` 在 `any_intrusion=true` 时返回 `status=PAUSE`（非 `ERROR`）。

### 5.2 `error` 对象

| 字段 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| `code` | string | ✓ | 见 `proto/errors.yaml` |
| `layer` | string | ✓ | `system\|robot\|vision\|safety\|chassis\|station_runtime\|web` |
| `detail` | string | ○ | 技术细节 |
| `retryable` | boolean | ✓ | 是否建议自动重试 |
| `data` | object | ○ | 附加上下文 |

### 5.3 常见错误码速查

| code | 典型场景 |
|------|----------|
| `COMM_JSON_INVALID` | 非 JSON 或格式错误 |
| `COMM_UNKNOWN_CMD` | cmd 未注册 |
| `ROBOT_ARMS_NOT_OPEN` | 未 open 执行作业命令 |
| `VISION_MARKER_NOT_FOUND` | ArUco 未检测到 |
| `SAFETY_CAMERA_OFFLINE` | YOLO 相机掉线 |
| `SAFETY_INTRUSION` | 人员入侵（常配合 PAUSE） |
| `CHASSIS_NAV_TIMEOUT` | AGV 导航超时 |

完整列表见 [`../proto/errors.yaml`](../proto/errors.yaml)。

---

## 6. 命令注册表

> 列说明：**阻塞**=是否占用服务；**BUSY 可执行**=服务忙时是否仍返回；**前置**=执行前必须满足的条件。

### 6.1 `target=system`

#### `system.ping`

| 项 | 值 |
|----|-----|
| 功能 | 心跳检测 |
| 阻塞 | 否 |
| params | `{}` |
| result | `{ "pong": true, "server_time_ms": 1716800000123 }` |

**请求：**
```json
{ "ver":"1.0", "id":"...", "source":"debug", "target":"system", "cmd":"system.ping", "params":{} }
```

---

#### `system.health`

| 项 | 值 |
|----|-----|
| 功能 | 各子系统健康汇总 |
| 阻塞 | 否 |
| params | `{}` |
| result | 见下 |

```json
{
  "robot": "UP",
  "vision": "UP",
  "safety": "UP",
  "chassis": "UP",
  "station_runtime": "UP"
}
```

---

#### `system.version`

| 项 | 值 |
|----|-----|
| 功能 | 各组件版本号 |
| result 示例 | `{ "das": "1.0", "robot_motion": "0.1.0", "vision_positioning": "0.1.0" }` |

---

#### `system.shutdown`

| 项 | 值 |
|----|-----|
| 功能 | 关闭指定子服务 |
| 阻塞 | 是 |
| params | `{ "service": "robot" \| "vision" \| "safety" \| "chassis" \| "gateway" \| "all" }` |
| result | `{ "accepted": true }` |

---

### 6.2 `target=robot`（`motion.*`）

#### 公共类型：JobParams

用于所有卷料类作业命令。

```json
{
  "job_id": 100,
  "orientation": 1,
  "length_mm": 500.0,
  "floor": 2
}
```

| 字段 | 类型 | 默认 | 说明 |
|------|------|------|------|
| `job_id` | int | 0 | 原 LabVIEW `ID` |
| `orientation` | int | 0 | 卷向/工位方向 |
| `length_mm` | float | 0 | 卷长度（毫米），原 `length` |
| `floor` | int | 0 | 层号/工位层 |

#### 公共前置：`requiresReady`

标记 **requiresReady** 的命令执行前须 `motion.is_ready` → `{ "ready": true }`，否则：

```json
{ "status": "REJECTED", "error": { "code": "ROBOT_ARMS_NOT_OPEN", ... } }
```

---

| cmd | 旧 cmd | 阻塞 | BUSY 可执行 | 前置 | params | result |
|-----|--------|:----:|:-----------:|------|--------|--------|
| `motion.open` | `openarm` | 是 | 否 | — | `{}` | `{ "code": 1 }` |
| `motion.close` | `closearm` | 是 | 否 | — | `{}` | `{ "code": 1 }` |
| `motion.goto_slitter_camera` | `photo_fq_pose` | 是 | 否 | ready | `{}` | `{ "code": int }` |
| `motion.goto_rack_camera` | `move2pose` | 是 | 否 | ready | `{ "floor": int }` | `{ "code": int }` |
| `motion.split_to_vehicle` | `split_2_car` | 是 | 否 | ready | JobParams | `{ "code": int }` |
| `motion.vehicle_to_slitter` | `car_2_split` | 是 | 否 | ready | JobParams | 同上 |
| `motion.vehicle_to_full_rack` | `car_2_full` | 是 | 否 | ready | JobParams | 同上 |
| `motion.empty_to_vehicle` | `empty_2_car` | 是 | 否 | ready | JobParams | 同上 |
| `motion.hold_to_agv_j` | `hold_2_agvJ` | 是 | 否 | ready | JobParams | 同上 |
| `motion.agv_j_to_hold` | `agvJ_2_hold` | 是 | 否 | ready | JobParams | 同上 |
| `motion.get_error_io` | `get_error_status` | 否 | **是** | — | `{}` | 见下 |
| `motion.is_ready` | `check_robots_open` | 否 | **是** | — | `{}` | `{ "ready": bool }` |
| `motion.service_status` | `get_status` | 否 | **是** | — | `{}` | 见下 |

**`motion.get_error_io` result：**

```json
{ "left_error": 0, "right_error": 0, "ok": true }
```

**`motion.service_status` result：**

```json
{ "state": "IDLE", "current_cmd": null }
```

`state` 枚举：`IDLE` | `BUSY` | `ERROR`

**示例 — 分切机取卷：**

```json
{
  "ver": "1.0",
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "source": "station_runtime",
  "target": "robot",
  "cmd": "motion.split_to_vehicle",
  "params": { "job_id": 100, "orientation": 1, "length_mm": 500.0, "floor": 2 }
}
```

---

### 6.3 `target=vision`（`vision.*`）

#### `vision.detect_marker`

| 项 | 值 |
|----|-----|
| 旧 cmd | `detect` |
| 功能 | ArUco 标记位姿检测 |
| 阻塞 | 是（1~30s） |
| 超时 | 30 s |

**params：**

```json
{
  "camera": "left",
  "robot_pose": [0, 0, 0, 0, 0, 0],
  "iterations": 10,
  "marker_id": 100
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| `camera` | string | ✓ | `left` \| `right` \| `head` |
| `robot_pose` | float[6] | ○ | mm + °；左/右臂建议提供 |
| `iterations` | int | ○ | 1~50，默认 10 |
| `marker_id` | int | ○ | 期望 ID，默认 100 |

**result（成功）：**

```json
{
  "detected": true,
  "marker_id": 100,
  "pose_mm_deg": [123.45, -67.8, 890.12, 1.2, 3.4, 5.6],
  "elapsed_ms": 1523
}
```

**result（失败）：** `detected: false`，`marker_id: 100`，pose 全 0，`status: ERROR`，`error.code: VISION_MARKER_NOT_FOUND`

---

#### `vision.health`

| 项 | 值 |
|----|-----|
| 旧 cmd | `status` |
| params | `{ "camera": "left" \| "right" \| "head" }` |
| result | `{ "camera_name", "uptime_seconds", "total_requests", "camera_active" }` |

---

#### `vision.health_all`

| 项 | 值 |
|----|-----|
| 旧 cmd | `check_vision`（经 robot_server 代理） |
| params | `{}` |
| result | `{ "all_ready": true, "cameras": { "left": true, "right": true, "head": true } }` |

---

#### `vision.detect_rolls`

| 项 | 值 |
|----|-----|
| 旧 cmd | `detect_rolls` |
| 功能 | 头部 D455 三层料卷占用检测 |
| 限制 | **仅 `head` 相机** |
| params | `{ "threshold": 11000 }` |
| result | `{ "layers": ["1", "0", "1"] }` |

`layers[0]`=上层，`[1]`=中层，`[2]`=下层；`"1"`=有料，`"0"`=空。

---

#### `vision.shutdown`

| 项 | 值 |
|----|-----|
| params | `{ "camera": "left" \| "right" \| "head" \| "all" }` |
| result | `{ "accepted": true }` |

---

### 6.4 `target=safety`（`safety.*`）

#### `safety.server_ready`

| 项 | 值 |
|----|-----|
| 旧 cmd | `getServerStatus` |
| result | `{ "ready": true }` |

---

#### `safety.intrusion_status`

| 项 | 值 |
|----|-----|
| 旧 cmd | `getIntrusionStatus` |
| 建议轮询 | 10 Hz |
| 入侵时 status | **`PAUSE`**（非 ERROR） |

**result：**

```json
{
  "any_intrusion": false,
  "cameras": {
    "left":   { "intrusion": false, "online": true },
    "right":  { "intrusion": false, "online": true },
    "center": { "intrusion": false, "online": true }
  }
}
```

相机掉线：`status: ERROR`，`error.code: SAFETY_CAMERA_OFFLINE`

---

#### `safety.camera_status`

| 项 | 值 |
|----|-----|
| 旧 cmd | `getLcameraStatus` |
| result | `{ "cameras": [ CameraStatus, ... ] }` |

**CameraStatus：**

```json
{
  "camera_name": "左相机",
  "is_online": true,
  "is_active": true,
  "keypoints_count": 1,
  "events": [],
  "threshold": 0.75,
  "intrusion_count": 3
}
```

> 旧协议将多数字段字符串化；v1.0 统一为**原生 JSON 类型**。

---

#### `safety.shutdown`

| 项 | 值 |
|----|-----|
| params | `{}` |
| result | `{ "accepted": true }` |

---

### 6.5 `target=chassis`（`chassis.*`，AGV API）

由 `chassis_node` 调用 AGV 厂商 REST API，配置见 `device_params.agv`。

| cmd | 阻塞 | params | result |
|-----|:----:|--------|--------|
| `chassis.status` | 否 | `{}` | `{ "state":"idle\|moving\|charging\|fault", "battery_pct": 80, "error_code": null }` |
| `chassis.get_pose` | 否 | `{}` | `{ "x": 0.0, "y": 0.0, "theta": 0.0, "map_id": "default" }` |
| `chassis.move_to` | 是 | `{ "station_id": "A01", "timeout_s": 600 }` | `{ "arrived": true, "elapsed_s": 120.5 }` |
| `chassis.cancel` | 是 | `{}` | `{ "cancelled": true }` |
| `chassis.estop` | 是 | `{}` | `{ "stopped": true }` |

**AGV API 映射（示例，按厂商文档调整）：**

| DAS cmd | AGV HTTP |
|---------|----------|
| `chassis.status` | `GET /api/v1/robot/status` |
| `chassis.get_pose` | `GET /api/v1/robot/pose` |
| `chassis.move_to` | `POST /api/v1/navigation/goto` |
| `chassis.cancel` | `POST /api/v1/navigation/cancel` |
| `chassis.estop` | `POST /api/v1/robot/estop` |

---

## 7. Web API 映射

DAS 请求可通过 Web 后端统一转发：

```http
POST /api/v1/das HTTP/1.1
Content-Type: application/json

{ "ver":"1.0", "id":"...", "source":"web", "target":"robot", "cmd":"motion.is_ready", "params":{} }
```

### 7.1 站控专用 REST（非 DAS 信封）

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/v1/runtime/state` | `{ "run_state": "MANUAL", ... }` |
| POST | `/api/v1/runtime/mode` | `{ "action": "enter_manual" \| "enter_auto_ready" \| "estop_reset" }` |
| POST | `/api/v1/runtime/simulate` | `{ "template_id": "..." }` |
| GET/PUT | `/api/v1/params/device` | 设备参数 |
| GET/PUT | `/api/v1/params/bom` | 用户 BOM |
| CRUD | `/api/v1/templates` | 模板（工艺流） |
| CRUD | `/api/v1/skills` | 技能 |
| GET | `/api/v1/logs/operations` | 操作记录 |
| GET | `/api/v1/logs/alarms` | 告警 |

### 7.2 WebSocket

连接：`WS /ws/v1/stream`

| type | payload 示例 |
|------|--------------|
| `runtime_state` | `{ "run_state": "AUTO_RUNNING" }` |
| `intrusion` | `{ "any_intrusion": true }` |
| `alarm` | `{ "code": "ROBOT_MOTION_FAILED", "severity": "error" }` |
| `task_progress` | `{ "step": 3, "total": 10, "name": "split_pick" }` |

---

## 8. 旧协议迁移

### 8.1 端口对照

| 旧服务 | 旧端口 | 新服务 | 新端口 |
|--------|--------|--------|--------|
| robot_server | 50002 | robot_motion_node | 50001（经 gateway 50000） |
| vision ×3 | 9997~9999 | vision_node | 50002 |
| yolo_server | 8888 | safety_node | 50003 |
| — | — | comm_gateway | **50000** |

### 8.2 字段对照

| 旧 | 新 |
|----|-----|
| `params.ID` | `params.job_id` |
| `params.length` | `params.length_mm` |
| `status: "ok"` | `status: "OK"` |
| `status: "pause"` | `status: "PAUSE"` |
| `result` 为 JSON 字符串 | `result` 为 object |
| `detect_rolls` → `"101"` | `layers: ["1","0","1"]` |
| `"左相机_intrusion":"True"` | `cameras.left.intrusion: true` |

### 8.3 Legacy Adapter（可选）

`comm_gateway` 可配置兼容层，接受旧 cmd 名并映射为新 cmd，便于过渡调试脚本。**新开发禁止使用旧 cmd。**

| 旧 cmd | 新 cmd |
|--------|--------|
| `openarm` | `motion.open` |
| `split_2_car` | `motion.split_to_vehicle` |
| `getIntrusionStatus` | `safety.intrusion_status` |
| `detect` | `vision.detect_marker` |

---

## 9. 实现约定

### 9.1 服务端 Handler 注册

```python
# 伪代码
registry.register("motion.split_to_vehicle", handler, blocking=True, requires_ready=True)
```

### 9.2 日志

每条请求/响应写入 `comm_log`：

```
id, ts, source, target, cmd, status, error_code, elapsed_ms
```

### 9.3 Schema 校验流程

```
收到 JSON → 校验信封(request/response) → 按 cmd 查 registry 校验 params → 执行 → 校验 result → 返回
```

### 9.4 Python 校验示例

```python
import json
import jsonschema

with open("proto/das_v1.schema.json") as f:
    schema = json.load(f)

req = json.loads(line)
jsonschema.validate(req, schema["$defs"]["request"])
```

### 9.5 协议变更流程

1. 更新 `proto/das_v1.schema.json`
2. 更新本文档与 `proto/errors.yaml`
3. 更新 `tests/protocol/` 用例
4. 写 ADR（`docs/ADR/`）
5. 如需破坏性变更，升 `ver` 至 `1.1`

---

## 修订记录

| 版本 | 日期 | 说明 |
|------|------|------|
| 1.0 | 2026-05-27 | 初版：全命令注册表、信封、错误码、Web 映射、旧协议对照 |

---

*配套文件：[`proto/das_v1.schema.json`](../proto/das_v1.schema.json) · [`proto/errors.yaml`](../proto/errors.yaml) · [`ARCHITECTURE_v2.1.md`](ARCHITECTURE_v2.1.md)*
