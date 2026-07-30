# docs — 拓元项目文档

## 快速入口

| 文档 | 说明 |
|------|------|
| [文档工具说明.md](文档工具说明.md) | **MD → Word 工作流**（人工与 AI Agent 均按此执行） |
| [拓元半人形机器人_技术方案_汇报版.md](拓元半人形机器人_技术方案_汇报版.md) | 领导/客户汇报真源 |
| [拓元半人形机器人_技术方案_v0.4.md](拓元半人形机器人_技术方案_v0.4.md) | 工程详案 |
| [移动端方案B_手机平板Web控制.md](移动端方案B_手机平板Web控制.md) | 移动端方案 |
| [ARCHITECTURE_v2.1.md](ARCHITECTURE_v2.1.md) | 系统架构 |
| [DAS_PROTOCOL_v1.0.md](DAS_PROTOCOL_v1.0.md) | DAS 协议 |
| [UI_ARCHITECTURE_简化版.md](UI_ARCHITECTURE_简化版.md) | UI 架构 |

## 生成 Word（一行命令）

```bash
# 汇报版（默认）
python docs/scripts/build_report_docx.py

# 任意 md
python docs/scripts/build_report_docx.py docs/你的文档.md
```

详见 [文档工具说明.md](文档工具说明.md)。

## 脚本与缓存

- 脚本：`scripts/build_report_docx.py`
- Mermaid 图缓存：`docs/_docx_assets/<文档名>/`
