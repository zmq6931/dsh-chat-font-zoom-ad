# Changelog

## 1.1.0 — 2026-12-25

- 聊天字号上限从 22 px 放宽到 45 px（下限仍为 10 px）。
- 10–22 px 仍走宿主 `theme.setFontSize('text', px)`；23–45 px 用 `theme.overrideTokens` 给 `--dsh-content-font-size` 加覆盖层（宿主字号固定在 22 px），扩展值按浏览器存 `localStorage`。
- 宿主字号被设置页或快捷键改离 22 px 时，自动退出扩展档并回到宿主设置。
- 适配 DSH 0.3.0-rc.5（客户端 `theme` 服务与 `conversation.input.right` 插槽保持兼容）。

## 1.0.0 — 2026-11-14

- 首个版本：在输入框工具栏注册 A− / 当前 px / A+ 控件，调整聊天正文的 `text` 字号（10–22 px，步进 1px）。
- 与「设置 → 通用 → 字号」共用同一持久化设置；跟随 `theme/change` 与 `locale/change` 实时刷新。
- 仅使用 `--dsw-alias-*` 主题 token，无硬编码颜色；不 import 任何 Harness Client 包。
