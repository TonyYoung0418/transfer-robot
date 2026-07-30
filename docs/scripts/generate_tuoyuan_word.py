# -*- coding: utf-8 -*-
"""生成拓元半人形机器人技术方案 Word 文档（汇报版）"""
from pathlib import Path
from docx import Document
from docx.shared import Pt, Cm, RGBColor, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

OUT = Path(r"h:\project\057-Dual_Arm_Robot2th\demo2.1\docs") / "拓元半人形机器人_技术方案_汇报版.docx"


def add_toc(doc):
    add_heading(doc, "目  录", 1)
    p = doc.add_paragraph()
    run = p.add_run()
    fld = OxmlElement("w:fldSimple")
    fld.set(qn("w:instr"), ' TOC \\o "1-3" \\h \\z \\u ')
    sdt = OxmlElement("w:sdt")
    sdtContent = OxmlElement("w:sdtContent")
    sdtContent.append(OxmlElement("w:r"))
    sdt.append(sdtContent)
    fld.append(sdt)
    p._p.append(fld)
    add_para(doc, "（打开文档后右键目录 → 更新域，可生成页码）", size=9, color=SEC_ACCENT)
    doc.add_page_break()


def add_page_number_footer(doc):
    for section in doc.sections:
        footer = section.footer
        p = footer.paragraphs[0] if footer.paragraphs else footer.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run()
        run.font.size = Pt(9)
        run.font.name = "微软雅黑"
        run._element.rPr.rFonts.set(qn("w:eastAsia"), "微软雅黑")
        fld_char_begin = OxmlElement("w:fldChar")
        fld_char_begin.set(qn("w:fldCharType"), "begin")
        instr = OxmlElement("w:instrText")
        instr.set(qn("xml:space"), "preserve")
        instr.text = "PAGE"
        fld_char_sep = OxmlElement("w:fldChar")
        fld_char_sep.set(qn("w:fldCharType"), "separate")
        fld_char_end = OxmlElement("w:fldChar")
        fld_char_end.set(qn("w:fldCharType"), "end")
        run._r.append(fld_char_begin)
        run._r.append(instr)
        run._r.append(fld_char_sep)
        run._r.append(fld_char_end)

SEC_BLUE = RGBColor(0x00, 0x33, 0x66)
SEC_ACCENT = RGBColor(0x00, 0x66, 0x99)


def set_cell_shading(cell, fill_hex="E8F0F8"):
    shading = OxmlElement("w:shd")
    shading.set(qn("w:fill"), fill_hex)
    cell._tc.get_or_add_tcPr().append(shading)


def set_run_font(run, size=11, bold=False, color=None, name="微软雅黑"):
    run.font.name = name
    run._element.rPr.rFonts.set(qn("w:eastAsia"), name)
    run.font.size = Pt(size)
    run.font.bold = bold
    if color:
        run.font.color.rgb = color


def add_para(doc, text, style=None, size=11, bold=False, align=None, space_after=6, color=None):
    p = doc.add_paragraph(style=style)
    if align is not None:
        p.alignment = align
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.line_spacing_rule = WD_LINE_SPACING.MULTIPLE
    p.paragraph_format.line_spacing = 1.25
    run = p.add_run(text)
    set_run_font(run, size=size, bold=bold, color=color)
    return p


def add_heading(doc, text, level=1):
    h = doc.add_heading(text, level=level)
    for run in h.runs:
        set_run_font(run, size={1: 16, 2: 14, 3: 12}.get(level, 11), bold=True, color=SEC_BLUE)
    h.paragraph_format.space_before = Pt(12 if level > 1 else 18)
    h.paragraph_format.space_after = Pt(6)
    return h


def add_table(doc, headers, rows, col_widths=None):
    table = doc.add_table(rows=1 + len(rows), cols=len(headers))
    table.style = "Table Grid"
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    hdr = table.rows[0].cells
    for i, h in enumerate(headers):
        hdr[i].text = h
        set_cell_shading(hdr[i], "D6E4F0")
        for p in hdr[i].paragraphs:
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            for r in p.runs:
                set_run_font(r, size=10, bold=True, color=SEC_BLUE)
    for ri, row in enumerate(rows):
        cells = table.rows[ri + 1].cells
        for ci, val in enumerate(row):
            cells[ci].text = str(val)
            for p in cells[ci].paragraphs:
                for r in p.runs:
                    set_run_font(r, size=10)
    if col_widths:
        for row in table.rows:
            for i, w in enumerate(col_widths):
                row.cells[i].width = Cm(w)
    doc.add_paragraph()
    return table


def add_bullets(doc, items, size=11):
    for item in items:
        p = doc.add_paragraph(style="List Bullet")
        p.paragraph_format.space_after = Pt(3)
        run = p.add_run(item)
        set_run_font(run, size=size)


def build_doc():
    doc = Document()
    sec = doc.sections[0]
    sec.page_height = Cm(29.7)
    sec.page_width = Cm(21.0)
    sec.left_margin = Cm(2.8)
    sec.right_margin = Cm(2.5)
    sec.top_margin = Cm(2.5)
    sec.bottom_margin = Cm(2.5)

    # ===== 封面 =====
    for _ in range(4):
        doc.add_paragraph()
    add_para(doc, "拓元半人形机器人", size=26, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, color=SEC_BLUE, space_after=12)
    add_para(doc, "产品定义与场景开发技术方案", size=18, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, color=SEC_ACCENT, space_after=24)
    add_para(doc, "上海电气自动化集团有限公司", size=14, align=WD_ALIGN_PARAGRAPH.CENTER, space_after=6)
    add_para(doc, "智能机器人事业部", size=12, align=WD_ALIGN_PARAGRAPH.CENTER, space_after=36)
    add_para(doc, "文档版本：V1.0（汇报版）", size=11, align=WD_ALIGN_PARAGRAPH.CENTER)
    add_para(doc, "编制日期：2026 年 6 月", size=11, align=WD_ALIGN_PARAGRAPH.CENTER)
    add_para(doc, "密级：内部 / 客户交流", size=11, align=WD_ALIGN_PARAGRAPH.CENTER)
    doc.add_page_break()

    # ===== 文档信息 =====
    add_heading(doc, "文档信息", 1)
    add_table(doc, ["项目", "内容"], [
        ["产品名称", "拓元半人形机器人（Tuoyuan Semi-Humanoid Robot）"],
        ["编制单位", "上海电气自动化集团有限公司"],
        ["文档版本", "V1.0（基于内部技术方案 v0.4 整理）"],
        ["编制日期", "2026 年 6 月"],
        ["适用对象", "技术负责领导、客户技术交流、项目立项与验收参考"],
        ["关联型号", "TY10F（轻载精密）/ TY50（重载搬运）"],
        ["首台场景", "P0 中财锂膜隔膜搬运（TY50）/ P1 安波福检测·码垛·拆垛（TY10F）"],
    ], [4, 12])

    add_toc(doc)

    # ===== 汇报摘要 =====
    add_heading(doc, "汇报摘要", 1)
    add_para(doc, "拓元半人形机器人是上海电气自动化集团自主研发的工业室内移动操作机器人，将轮式移动底盘、腰部关节、双臂作业机构与多路感知集成为可编程具身作业平台。本产品以自研乾元OS 为整机行为操作系统，以动作—技能—模板—任务四层工艺模型支撑多场景复用，并以强化学习调度作为核心竞争能力。")
    add_para(doc, "本方案要点如下：", bold=True)
    add_bullets(doc, [
        "双型号覆盖：TY10F 轻载精密（珞石 7DOF 双臂，5 kg/臂）与 TY50 重载搬运（艾利特 6DOF 双臂，30 kg/臂），软件栈统一。",
        "首台交付路线：P0 中财锂膜锂膜卷搬运 → P1 安波福外观检测与码垛/拆垛 → P2 喷涂/打磨/焊接等数字化工艺扩展。",
        "算力架构「边缘练、本体用」：边缘服务器（RTX 4090）负责 RL 训练与策略 OTA；本体工控机负责 7×24 推理、执行与安全联锁。",
        "人机交互采用方案 B：手机/平板/PC 共用 Web 运维台，无需原生 APP，约 10 工作日完成移动端适配。",
        "核心竞争力：乾元OS 自主可控 + 强化学习任务调度 + 可复用数字化工艺库，新场景以扩展技能与编排模板为主。",
    ])
    doc.add_page_break()

    # ===== 第1章 =====
    add_heading(doc, "第1章  项目概述", 1)

    add_heading(doc, "1.1  项目背景", 2)
    add_para(doc, "全球制造业智能化转型持续加速。上海电气自动化集团深耕智能制造赛道，布局工业室内移动操作机器人，面向锂电、电子制造等现场「走到位、看清楚、抓得稳、做得准」四类核心需求。")
    add_para(doc, "拓元半人形机器人对标并升级原锂膜搬运 LabVIEW 站，同步拓展安波福电子元件检测与拆码垛场景，形成可复制的半人形移动操作产品能力。与第三方具身 OS 授权路线不同，本产品坚持乾元OS、DAS 协议、Web 运维台与数字化工艺库全栈自研，保障自主可控与场景快速复制。")

    add_heading(doc, "1.2  编制单位", 2)
    add_para(doc, "上海电气自动化集团有限公司为上海电气集团核心产业板块，具备建筑智能化设计甲级、电子智能化施工一级资质，布局工业机器人与智能装备全产业链。智能机器人事业部承担人形机器人、特种机器人本体研制与产业化使命，拓元半人形机器人为事业部室内移动操作方向标杆产品。")

    add_heading(doc, "1.3  项目范围", 2)
    add_table(doc, ["类别", "包含", "不包含"], [
        ["硬件集成", "TY10F/TY50 本体、感知、末端快换、边缘服务器（标配）", "非本项目范围的外购整机替代"],
        ["软件研发", "乾元OS、DAS、Web 运维台、技能/模板库、RL 调度", "第三方具身 OS 授权"],
        ["场景交付", "中财锂膜搬运、安波福检测·码垛·拆垛", "精密装配（插接/压装/拧紧）本期不做"],
        ["人机交互", "PC + 平板 + 手机 Web（方案 B）", "原生 iOS/Android APP（本期）"],
        ["算力", "本体工控机运行时 + 边缘服务器训练", "云端长期托管（可选后续）"],
    ], [3.5, 6, 5])

    add_heading(doc, "1.4  项目目标", 2)
    add_heading(doc, "1.4.1  总体目标", 3)
    add_para(doc, "建成上海电气自主可控的半人形移动操作机器人产品与软件平台，完成首台锂膜搬运与安波福试点场景交付，形成可复制、可推广的工业具身智能标杆方案。")

    add_heading(doc, "1.4.2  场景目标", 3)
    add_table(doc, ["优先级", "客户/现场", "型号", "场景目标"], [
        ["P0", "中财锂膜", "TY50", "隔膜卷满卷下料、空卷上料、料架与分切机转运；节拍对标 3 分 28 秒"],
        ["P1", "安波福", "TY10F", "电子元件外观检测、码垛、拆垛；装配本期仅取放"],
        ["P2", "待定", "按工艺选型", "喷涂、打磨、焊接等数字化工艺技能扩展"],
    ], [2, 3, 2.5, 7])

    add_heading(doc, "1.4.3  技术目标", 3)
    add_bullets(doc, [
        "完成乾元OS 与双臂/底盘/感知/安防全栈集成，冻结 DAS v1.0 协议。",
        "建立动作—技能—模板—任务四层工艺体系，首台场景模板可编排、可执行、可追溯。",
        "落地「边缘练、本体用」RL 调度架构，首台规则引擎联调后平滑切换 RL 主调度。",
        "Web 运维台支持 PC 全功能与手机/平板操作员流程（方案 B）。",
    ])

    add_heading(doc, "1.4.4  商务与产品目标", 3)
    add_bullets(doc, [
        "对产线：替代人工搬运与重复检测，支持 7×24 连续作业。",
        "对业主：统一 Web 运维台，预留 MES/WMS/QMS 接口。",
        "对集团：乾元OS 自主可控，新场景以扩展技能与模板为主，降低重复开发成本。",
    ])

    doc.add_page_break()

    # ===== 第2章 =====
    add_heading(doc, "第2章  总体建设思路与系统架构", 1)

    add_heading(doc, "2.1  建设思路", 2)
    add_para(doc, "本产品采用「硬件平台 + 自研具身 OS + 数字化工艺 + 智能调度 + 统一人机」五要素建设路径：")
    add_table(doc, ["要素", "内容", "价值"], [
        ["硬件平台", "TY10F/TY50 双型号 + 多路感知 + 边缘/本体双节点算力", "覆盖轻载精密与重载搬运"],
        ["具身 OS", "乾元OS（工程名 station_runtime）", "整机状态机、安全治理、任务执行"],
        ["数字化工艺", "动作—技能—模板—任务四层模型", "工艺可编排、可复用、可演进"],
        ["智能调度", "强化学习 + 规则引擎过渡", "多工位/global 最优调度，核心竞争力"],
        ["统一人机", "Web 运维台（方案 B）", "PC/平板/手机同源，降低运维门槛"],
    ], [3.5, 6.5, 5])

    add_heading(doc, "2.2  五层系统架构", 2)
    add_table(doc, ["层级", "主要组件", "部署位置", "核心能力"], [
        ["应用层", "锂膜搬运、安波福检测·码垛·拆垛、Web 运维台", "用户终端 / 本体", "业务场景、人机交互"],
        ["任务与决策层", "task_scheduler（RL 推理）", "本体工控机", "自助任务规划、动态工位/路径决策"],
        ["平台层", "Web 前端、FastAPI、数据库", "本体工控机", "模板/技能管理、日志、权限"],
        ["系统层", "乾元OS + DAS + ROS2 领域节点", "本体工控机", "状态机、调度、安全联锁"],
        ["硬件层", "双臂、腰部、底盘、感知、边缘服务器", "现场", "作业执行、训练算力"],
    ], [2.8, 5.5, 3, 4.5])

    add_heading(doc, "2.3  算力部署：边缘练、本体用", 2)
    add_para(doc, "算力架构已确认：边缘服务器只负责训练；本体工控机负责推理与全部 7×24 运行时。")
    add_table(doc, ["节点", "硬件", "职责", "运行模式"], [
        ["边缘服务器", "RTX 4090 工作站（产线侧标配）", "factory_gym 仿真、Ray RLlib 训练、日志库、策略 OTA", "非常驻；训练与升级时使用"],
        ["本体工控机", "8×A78AE + 157 INT8 TOPS GPU", "乾元OS、感知推理、task_scheduler 推理、Web API、硬约束", "7×24 常驻"],
        ["操作终端", "PC / 平板 / 手机浏览器", "Web 运维台访问", "按需连接"],
    ], [3, 4.5, 5, 3])

    add_para(doc, "正常运行时，机器人仅调用本机已部署 TensorRT 策略即可完成自助任务规划，不需要边缘服务器在线。边缘断连时，本体降级为规则引擎 + 硬约束，保障安全。")

    add_heading(doc, "2.4  核心工作模块", 2)
    add_table(doc, ["模块", "工作内容", "交付成果"], [
        ["OS 与协议", "乾元OS 状态机、DAS v1.0 冻结、ROS2 节点集成", "可联调整机软件栈"],
        ["数字化工艺", "技能库、场景模板、Web VueFlow 编排", "锂膜/安波福可执行模板"],
        ["感知与安全", "头/腕/全景相机、YOLO 安防、激光导航", "入侵与悬空障碍联锁"],
        ["智能调度", "规则引擎首台 → RL Shadow → RL 切主", "task_scheduler 推理服务"],
        ["人机交互", "Web 全功能 + 方案 B 移动端", "operator-ui 多端适配"],
    ], [3.5, 6.5, 5])

    doc.add_page_break()

    # ===== 第3章 产品型号 =====
    add_heading(doc, "第3章  产品型号与硬件方案", 1)

    add_heading(doc, "3.1  型号对照", 2)
    add_table(doc, ["参数", "TY10F", "TY50"], [
        ["定位", "轻载精密作业", "重载搬运"],
        ["腰部", "旋转 + 升降（2 DOF）", "旋转（1 DOF）"],
        ["双臂", "珞石 7DOF 人形臂 ×2", "艾利特 6DOF 臂 ×2"],
        ["单臂负载", "5 kg", "30 kg"],
        ["首台场景", "安波福检测·码垛·拆垛", "中财锂膜隔膜搬运"],
        ["典型末端", "海绵吸盘 / 电动夹爪", "锂膜定制夹具"],
    ], [3.5, 5, 5])

    add_para(doc, "TY10F 与 TY50 为两款独立整机型号，腰部构型、臂型与负载各不相同；乾元OS / DAS / Web 软件栈共用，差异由 device_params 与技能/模板区分。")

    add_heading(doc, "3.2  感知体系", 2)
    add_table(doc, ["类别", "配置", "用途"], [
        ["导航感知", "2D 激光雷达 + IMU", "定位、建图、平面避障"],
        ["作业视觉", "头部双目/深度主相机 + 左右腕部小相机", "卷位识别、近场取放、外观检测"],
        ["安防感知", "360° 全景相机（机顶）", "人员接近检测、悬空障碍物检测（弥补雷达垂直盲区）"],
    ], [3, 5.5, 6])

    add_heading(doc, "3.3  末端工具（按工艺适配）", 2)
    add_table(doc, ["型号", "工艺", "末端工具"], [
        ["TY50 首台", "锂膜搬运", "定制卷筒夹具"],
        ["TY10F 首台", "码垛/拆垛", "海绵吸盘"],
        ["TY10F 首台", "外观检测", "电动夹爪"],
    ], [3, 4, 8])

    add_heading(doc, "3.4  安全设计", 2)
    add_table(doc, ["层级", "措施"], [
        ["硬件", "急停回路、抱闸、关节/腰部限位"],
        ["运控", "载荷监控（5 kg / 30 kg）；非手动模式禁止点动"],
        ["导航", "激光雷达平面避障，与底盘 SDK 急停联动"],
        ["360° 全景安防", "人员接近 → 减速/暂停；悬空障碍 → 告警/暂停；经 DAS 上报乾元OS"],
        ["乾元OS", "入侵或悬空障碍确认 → AUTO_PAUSED；恢复须人工确认"],
        ["人机", "Web 急停；手机/平板大按钮急停（方案 B）"],
    ], [3.5, 12])

    doc.add_page_break()

    # ===== 第4章 软件 =====
    add_heading(doc, "第4章  软件架构与乾元OS", 1)

    add_heading(doc, "4.1  乾元OS 定位", 2)
    add_table(doc, ["项", "说明"], [
        ["产品名", "乾元OS（Qianyuan OS）"],
        ["工程包名", "station_runtime（ROS2 节点）"],
        ["定位", "运行在机器人本体上的整机行为操作系统，上海电气自研"],
        ["核心能力", "整机状态机、模板/任务调度、安全联锁、异常策略、对外统一 API"],
    ], [3.5, 12])

    add_para(doc, "产品类比：乾元OS ≈ Android；ROS2+驱动 ≈ Linux 内核；DAS ≈ 应用间契约；Web 运维台 ≈ 系统设置与厂商应用。")

    add_heading(doc, "4.2  DAS 双臂系统协议", 2)
    add_para(doc, "DAS（Dual-Arm System Protocol）v1.0 为模块间 JSON 命令/响应规范，统一 Web、乾元OS、机械臂、视觉、底盘、安防的交互语义。换厂商时只改节点实现，命令名保持不变，全链路 comm_log 可追溯。")

    add_heading(doc, "4.3  软件产品矩阵", 2)
    add_table(doc, ["模块", "包名", "部署", "状态"], [
        ["乾元OS", "station_runtime", "本体", "规划"],
        ["DAS 协议", "proto / das_common", "全栈", "草案"],
        ["Web 运维台", "operator-ui", "本体", "初版 Mock"],
        ["任务调度", "task_scheduler", "本体推理 / 边缘训练", "规划"],
        ["仿真环境", "factory_gym", "边缘服务器", "规划"],
        ["机械臂", "robot_motion", "本体", "迁移中"],
        ["视觉", "vision_positioning", "本体", "迁移中"],
        ["安防", "safety_monitor", "本体", "迁移中"],
        ["底盘", "chassis_control", "本体", "规划"],
    ], [3, 4, 3.5, 3])

    add_heading(doc, "4.4  运行状态机", 2)
    add_para(doc, "OFF → BOOTING → STANDBY → MANUAL / AUTO_READY → AUTO_RUNNING / AUTO_PAUSED → FAULT / ESTOP")
    add_para(doc, "Web 切换分页不自动改变运行状态；子系统点动写操作仅在 MANUAL 模式允许。")

    doc.add_page_break()

    # ===== 第5章 工艺 =====
    add_heading(doc, "第5章  工艺架构：动作—技能—模板—任务", 1)

    add_heading(doc, "5.1  四层模型", 2)
    add_table(doc, ["层级", "名称", "定义", "编辑角色"], [
        ["①", "动作 Action", "设备 SDK 最小可执行单元（关节、导航、采图、读 IO）", "开发工程师"],
        ["②", "技能 Skill", "多个动作组成的数字化工艺，含感知—执行—检测闭环", "开发/工艺工程师"],
        ["③", "模板 Template", "特定场景下多技能有序组合的任务蓝图", "工艺工程师"],
        ["④", "任务 Task", "运行时调用模板，结合现场状态动态实例化", "RL 调度 / 操作员触发"],
    ], [1.2, 2.5, 7, 3.8])

    add_heading(doc, "5.2  任务实例化流程", 2)
    add_bullets(doc, [
        "选择模板（人工或 RL/规则引擎推荐）",
        "读取现场：工位状态、库位空位、路径代价、IO、安防",
        "应用约束：BOM、废品规则、规格路由、人机协作窗口",
        "输出任务实例：目标工位/库位/路径 + 技能参数",
        "乾元OS 按状态机执行，支持暂停/恢复/撤销",
    ])

    doc.add_page_break()

    # ===== 第6章 RL =====
    add_heading(doc, "第6章  任务决策与强化学习调度", 1)

    add_heading(doc, "6.1  战略定位", 2)
    add_para(doc, "强化学习（RL）调度是拓元核心竞争点。规则引擎用于首台现场快速联调与交付；RL 策略就绪后承担主调度，规则降级为硬约束与安全兜底。")

    add_heading(doc, "6.2  边缘练、本体用", 2)
    add_table(doc, ["环节", "位置", "说明"], [
        ["日志采集", "本体 → 边缘", "规则引擎阶段 comm_log / run_log 同步至边缘日志库"],
        ["BC + RL 训练", "边缘服务器", "factory_gym + Ray RLlib PPO；PyTorch BC 暖启动"],
        ["模型 OTA", "边缘 → 本体", "PyTorch → ONNX → TensorRT INT8"],
        ["RL 推理 / 自助规划", "本体工控机", "读本机 state，输出任务实例，<10 ms/步"],
        ["硬约束过滤", "本体工控机", "急停、入侵、悬空障碍、废品规则"],
        ["执行", "乾元OS", "模板 → 技能 → 动作"],
    ], [3.5, 3.5, 8.5])

    add_heading(doc, "6.3  训练技术栈（首版）", 2)
    add_table(doc, ["组件", "选型", "说明"], [
        ["仿真环境", "factory_gym（Gymnasium API）", "离散事件孪生；节拍取自 Excel；多 AGV 维度预留"],
        ["BC 暖启动", "PyTorch", "规则引擎日志学 state→action"],
        ["RL 精训", "Ray RLlib PPO", "大规模 rollouts，支持多智能体扩展"],
        ["机端部署", "TensorRT INT8", "部署于本体 task_scheduler"],
    ], [3.5, 4.5, 7.5])

    add_heading(doc, "6.4  五阶段落地", 2)
    add_table(doc, ["阶段", "位置", "内容", "本体表现"], [
        ["0 采集", "本体+边缘", "规则主调度，日志入库", "正常联调"],
        ["1 BC", "边缘", "行为克隆暖启动", "不启用 RL"],
        ["2 仿真 RL", "边缘", "factory_gym + PPO", "不启用 RL"],
        ["3 Shadow", "本体", "RL 只建议不执行", "规则仍执行"],
        ["4 切主", "本体", "RL 真管调度", "规则变兜底"],
    ], [2, 2.5, 5, 5])

    add_heading(doc, "6.5  训练周期与运行期规划（参考）", 2)
    add_table(doc, ["阶段", "耗时（参考）"], [
        ["factory_gym 环境开发", "2～3 周"],
        ["规则引擎日志积累", "1～2 周"],
        ["BC + PPO GPU 训练", "数小时～24 小时"],
        ["Shadow 真机验证", "2～4 周"],
        ["首条策略可用（合计）", "约 6～10 周"],
        ["日常自助规划（运行期）", "本机亚秒级，不需边缘在线"],
        ["产线变更再训练", "数小时～数天 + OTA"],
    ], [6, 9])

    doc.add_page_break()

    # ===== 第7章 场景 =====
    add_heading(doc, "第7章  场景技术方案", 1)

    add_heading(doc, "7.1  P0：中财锂膜 — TY50 隔膜搬运", 2)
    add_para(doc, "模板名称：「11 线 5 卷 · 卸载 5 满卷（复合运动）」。来源：二代搬运预估时间 Excel「复合运动」页。每一步 = 一个技能，合计节拍 208 秒（3 分 28 秒）。")

    steps = [
        ("1", "不可", "AGV 移动", "分切 6", "10"),
        ("2", "—", "取满卷", "分切 6", "10"),
        ("3", "—", "放车载架+AGV移动", "分切 5", "8"),
        ("5", "—", "取满卷", "分切 5", "10"),
        ("6", "—", "放车载架+AGV移动+调转车载盘", "分切 4", "8"),
        ("9", "—", "取满卷", "分切 4", "10"),
        ("10", "—", "放车载架+AGV移动", "分切 3", "8"),
        ("12", "—", "取满卷", "分切 3", "10"),
        ("13", "—", "放车载架+AGV移动", "分切 2", "8"),
        ("15", "—", "取满卷", "分切 2", "10"),
        ("16", "—", "AGV 移动", "成品 1-2-3", "15"),
        ("17", "可", "放满卷", "成品 1-2-3", "10"),
        ("18", "—", "取车载架", "—", "8"),
        ("19", "—", "放满卷", "成品 1-2-2", "10"),
        ("20", "—", "取车载架", "—", "8"),
        ("21", "—", "放满卷", "成品 1-2-1", "10"),
        ("22", "—", "AGV移动+调转车载盘+取车载架", "成品 1-1-2", "15"),
        ("24", "—", "放满卷", "成品 1-1-2", "10"),
        ("25", "—", "取车载架", "—", "8"),
        ("26", "—", "放满卷", "成品 1-1-1", "10"),
        ("27", "—", "AGV 移动", "准备点", "10"),
        ("合计", "—", "—", "—", "208"),
    ]
    add_table(doc, ["序号", "人机协作", "技能", "位置", "耗时(s)"], steps, [1.5, 2.5, 4.5, 3, 2])

    add_para(doc, "流程概要：分切机 6→2 取满卷 ×5 → 成品架 1-2-3 至 1-1-1 放满卷 ×5 → 返回准备点。")
    add_para(doc, "验收：功能对标原 LabVIEW 站；节拍参考上表；72h 稳定性；360° 安防联锁。")

    add_heading(doc, "7.2  P1：安波福 — TY10F 检测·码垛·拆垛", 2)

    add_heading(doc, "模板一：工件外观检测", 3)
    add_para(doc, "导航至取料位 → 电动夹爪取件 → 导航至检测位 → 外观检测（采图→推理→OK/NG）→ NG 分流/良品放行")

    add_heading(doc, "模板二：电子元件码垛", 3)
    add_para(doc, "导航至来料位 → 海绵吸盘取件 → 导航至垛位 → 吸盘放件（按垛型）→ 垛位状态确认")

    add_heading(doc, "模板三：电子元件拆垛", 3)
    add_para(doc, "导航至垛位 → 海绵吸盘取件（层/位识别）→ 导航至下料/检测接驳位 → 吸盘放件 → 取放确认")

    add_para(doc, "装配（插接/压装/拧紧）本期不纳入；取放类技能可与检测、拆码垛模板复用。")

    doc.add_page_break()

    # ===== 第8章 人机 =====
    add_heading(doc, "第8章  人机交互与移动端方案", 1)

    add_heading(doc, "8.1  终端策略（方案 B，已定稿）", 2)
    add_para(doc, "手机 + 平板 + PC 共用同一 Web 前端（Vue3 operator-ui）与本体 web_api，不单独开发原生 APP。用户通过局域网浏览器访问机器人 IP 即可操作。")

    add_table(doc, ["项", "说明"], [
        ["网络", "终端与机器人同一局域网（或 VPN 同网段）"],
        ["后端", "Web API、task_scheduler 推理部署于本体；边缘服务器仅训练/OTA"],
        ["安装", "手机无需安装 APP"],
        ["本期不做", "原生 APP、Capacitor 壳、公网远程、等保渗透"],
    ], [3.5, 12])

    add_heading(doc, "8.2  终端功能分级", 2)
    add_table(doc, ["终端", "能力范围"], [
        ["手机（操作员）", "登录、状态、自动执行（启停/急停）、日志告警；隐藏模板/技能编辑"],
        ["平板（操作员+轻量工程师）", "同手机 + 地图模板编辑（触控优化）；VueFlow 只读或简化"],
        ["台式机（工程师）", "全功能：技能/模板编辑、仿真、设置、开发调试"],
    ], [4, 11.5])

    add_para(doc, "响应式断点：≥1200px PC 全功能；768～1199px 平板；<768px 手机底栏导航。")

    add_heading(doc, "8.3  与四层工艺 UI 映射", 2)
    add_table(doc, ["UI 模块", "工艺层"], [
        ["自动·编辑·技能/模板（VueFlow）", "技能"],
        ["自动·编辑·任务工艺流（地图）", "模板"],
        ["自动·执行·选择任务", "任务实例"],
        ["手动·子系统控制", "动作（须 MANUAL）"],
        ["设置·用户 BOM", "任务约束"],
    ], [6, 9.5])

    add_heading(doc, "8.4  移动端实施（10 工作日）", 2)
    add_table(doc, ["阶段", "工作"], [
        ["D1", "需求对齐：功能分级、断点、验收标准"],
        ["D2～D5", "手机导航/布局/急停/执行/日志；隐藏编辑页"],
        ["D6", "平板横屏与手动/设置适配"],
        ["D7", "web_api 联调或 Mock 预留"],
        ["D8～D10", "真机验收（iOS Safari + Android Chrome + 平板）与修复"],
    ], [2.5, 12])

    add_para(doc, "外协预算参考（仅 UI 适配）：苏州 0.8～1.5 万 / 上海 1.0～1.8 万（5～9 人天）。")

    doc.add_page_break()

    # ===== 第9章 实施 =====
    add_heading(doc, "第9章  项目实施计划", 1)
    add_table(doc, ["阶段", "目标", "型号/现场", "周期参考"], [
        ["Phase 0", "DAS/乾元OS 契约冻结；Web 规范", "—", "第 1～2 周"],
        ["Phase 1", "中财锂膜首台搬运模板跑通", "TY50", "第 3～8 周"],
        ["Phase 2", "Web 对接乾元OS；权限矩阵", "TY50", "第 6～10 周"],
        ["Phase 3", "安波福检测·码垛·拆垛模板", "TY10F", "第 9～14 周"],
        ["Phase 4", "RL：边缘训练 + 本体推理；Shadow→切主", "两型号", "第 10～18 周"],
        ["Phase 5", "72h 硬化；涂磨焊胶接口预留", "—", "第 16～20 周"],
        ["W4（并行）", "方案 B 手机/平板 Web 适配", "—", "10 工作日"],
    ], [2.5, 5.5, 2.5, 3])

    doc.add_page_break()

    # ===== 第10章 验收 =====
    add_heading(doc, "第10章  方案验收标准", 1)

    add_heading(doc, "10.1  验收总则", 2)
    add_bullets(doc, [
        "验收范围：首台场景功能、节拍、稳定性、安全联锁、Web 人机（含方案 B 移动端若本期纳入）。",
        "验收依据：本技术方案、场景工艺模板、DAS/乾元OS 接口规范、双方确认的验收测试用例。",
    ])

    add_heading(doc, "10.2  P0 锂膜搬运验收指标", 2)
    add_table(doc, ["类别", "指标"], [
        ["功能", "完整执行「卸载 5 满卷」模板，对标原 LabVIEW 站能力"],
        ["节拍", "单周期参考 ≤ 208 s（3 分 28 秒）"],
        ["稳定性", "连续 72 h 无致命故障"],
        ["安全", "人员入侵、悬空障碍触发 AUTO_PAUSED；急停有效"],
        ["追溯", "comm_log / run_log 可查询动作级记录"],
    ], [3.5, 12])

    add_heading(doc, "10.3  P1 安波福验收指标", 2)
    add_table(doc, ["类别", "指标"], [
        ["外观检测", "取件→检测→OK/NG 分流闭环"],
        ["码垛/拆垛", "吸盘取放按垛型规则正确执行"],
        ["导航", "底盘站点到达精度满足工位要求"],
    ], [3.5, 12])

    add_heading(doc, "10.4  移动端方案 B 验收（若本期纳入）", 2)
    add_bullets(doc, [
        "手机、平板、PC 同网段浏览器可访问并完成登录与自动执行流程。",
        "手机端急停入口明显，不提供 VueFlow/地图模板编辑。",
        "平板横屏布局正常，地图编辑可基本操作或书面约定只读。",
        "run_state 非 MANUAL 时，手机无法进行子系统点动写操作。",
    ])

    add_heading(doc, "10.5  RL 调度切主 KPI（Phase 4）", 2)
    add_table(doc, ["指标", "要求"], [
        ["周期达标率", "Shadow 建议方案周期 ≤208s 达标率优于规则基线，连续 7 天"],
        ["安全违规", "RL 原始建议触发硬约束拦截次数 = 0"],
        ["Shadow 时长", "≥2 周或 ≥500 个完整周期"],
    ], [4, 11.5])

    add_heading(doc, "10.6  交付物", 2)
    add_bullets(doc, [
        "乾元OS / DAS 接口文档与部署包",
        "场景模板与技能库（锂膜、安波福）",
        "Web 运维台（operator-ui）源码与部署说明",
        "边缘服务器训练环境与 OTA 流程说明",
        "验收测试报告与 72 h 稳定性记录",
        "操作与维护培训材料",
    ])

    doc.add_page_break()

    # ===== 附录 =====
    add_heading(doc, "附录 A  术语表", 1)
    add_table(doc, ["术语", "说明"], [
        ["乾元OS", "拓元整机行为操作系统，工程包名 station_runtime"],
        ["DAS", "Dual-Arm System Protocol，双臂系统通信协议 v1.0"],
        ["动作/技能/模板/任务", "四层工艺模型，自底向上封装"],
        ["factory_gym", "离散事件产线仿真环境，用于 RL 训练"],
        ["Shadow 模式", "RL 只输出建议、规则引擎真执行，用于安全验证"],
        ["方案 B", "手机/平板/PC 共用 Web，不开发原生 APP"],
    ], [4, 11.5])

    add_heading(doc, "附录 B  修订记录", 1)
    add_table(doc, ["版本", "日期", "说明"], [
        ["V1.0", "2026-06", "汇报版首发：整合 v0.4 技术方案与移动端方案 B"],
    ], [2.5, 3, 9.5])

    add_para(doc, "—— 文档结束 ——", align=WD_ALIGN_PARAGRAPH.CENTER, size=10, color=SEC_ACCENT)

    add_page_number_footer(doc)
    doc.save(OUT)
    print(f"Generated: {OUT}")


if __name__ == "__main__":
    build_doc()
