# dsh-chat-font-zoom-ad — 聊天字体缩放

给 DeepSeek Harness Web GUI（含桌面端）的**输入框工具栏**加一个紧凑的 **A− / 14 / A+** 控件：点一下就把**聊天正文**放大或缩小 1px（**10–45 px**）。

> 📦 **npm：**[dsh-chat-font-zoom-ad](https://www.npmjs.com/package/dsh-chat-font-zoom-ad) &nbsp;·&nbsp; **GitHub：**[zmq6931/dsh-chat-font-zoom-ad](https://github.com/zmq6931/dsh-chat-font-zoom-ad) &nbsp;·&nbsp; MIT License

- **10–22 px**：与「设置 → 通用 → 字号」共用同一份持久化设置（`text` 字号角色），重启后保留。
- **23–45 px**：宿主字号上限 22 px；超过后插件把宿主字号固定在 22 px，再用 `theme.overrideTokens` 给 `--dsh-content-font-size` 叠一层覆盖，整个字号阶梯（标题、正文、气泡、草稿）照常跟随。扩展值按浏览器存 `localStorage`。
- 在扩展档位时，如果宿主字号被改离 22 px（设置页步进器或 `Ctrl/Cmd + +/−`），宿主设置重新生效、退出扩展档。
- 聊天正文、Markdown 标题、用户气泡和输入框草稿会一起变化；代码块仍由「代码字号」与桌面端 `Ctrl/Cmd + +/−` 控制。
- 到达边界（10 或 45 px）时对应按钮自动禁用；浅色 / 深色主题跟随宿主 token，无硬编码颜色。

## 安装

npm（推荐）：

```bash
dsh plugin --profile desktop add dsh-chat-font-zoom-ad
```

本地目录（开发 / 自用）：

```bash
dsh plugin --profile desktop add link:C:/Andy/deepseek_HARNESS/dsh-chat-font-zoom-ad
```

或在「插件」面板里填 `dsh-chat-font-zoom-ad` / `link:C:/Andy/deepseek_HARNESS/dsh-chat-font-zoom-ad`。安装后刷新页面，输入框右侧（提交按钮前）出现 A− / A+ 控件即生效。

## 结构

| 文件 | 作用 |
| --- | --- |
| `index.js` | Host 半：空实现，仅承载 Loader 行。 |
| `client.js` | 浏览器半：注册 `conversation.input.right` 控件；10–22 px 调 `theme.setFontSize('text', px)`，23–45 px 用 `theme.overrideTokens` 覆盖 `--dsh-content-font-size`。 |
| `cordis.patch.yml` | 插入 `chat-font-zoom` 行。 |
| `locale/en.json`、`locale/zh.json` | 插件列表里的标题与说明。 |
| `icon.svg` | 插件图标。 |

## 实现要点

- 不 import 任何 Harness Client 包：`React` 来自浏览器模块表，样式只用 `--dsw-alias-*` 主题 token。
- 通过 `ctx.slots.register(..., inject: () => ({ store, t }))` 注入一个小 store；组件用 `React.useSyncExternalStore` 跟随 `theme/change`、`locale/change` 重渲染，因此宿主快捷键或设置页改动时，控件里显示的字号不会过期。
- 10–22 px 由宿主 `setFontSize` 校验并写入设置命名空间；23–45 px 的扩展值存 `localStorage`（键 `dsh-chat-font-zoom-ad:text-size`），覆盖层用 `overrideTokens('dsh-chat-font-zoom-ad', { '--dsh-content-font-size': { light, dark } })` 安装，插件卸载时自动移除。
- 宿主 theme 的 presenter 在写 font-size 变量之后才应用 token 覆盖层，所以覆盖值能压过被钉在 22 px 的宿主变量。

MIT License.
