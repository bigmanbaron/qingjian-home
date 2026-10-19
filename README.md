# Deck homepage

A personal homepage for RSS reading, tasks, daily moments, reminders, content collection, and quick access to notes.

Requires Obsidian 1.7.2 or later. The current interface is primarily in Chinese.

- Read RSS feeds and save selected articles as Markdown notes.
- Collect tasks from existing notes and archive completed tasks.
- Capture daily moments with titles and images.
- Save web content or pasted text as notes.
- Set reminders and open daily or recent notes.

Feed URLs are stored in a Markdown note for syncing with your vault. Fetching feeds and extracting web content makes network requests to the source sites. News content is saved only when you choose to save it. Reminders require the app to be running; mobile background delivery is not guaranteed.

### Installation

Download `main.js`, `manifest.json`, and `styles.css` from the latest release into `.obsidian/plugins/deck-home/`, then enable Deck homepage in Community plugins. Alternatively, use BRAT with this repository URL. To build from source, run `npm ci` and `npm run build`.

## 中文说明

一个面向个人使用的轻量 Obsidian 首页插件。

## 相关链接

- [SEMO Textile 官网](https://www.semotex.cn/)

## 功能

- 首页顶部最新新闻集合：可勾选科技、新闻、商业、时尚和其他分类，均衡显示所选分类最新8条文章；订阅源分类可手动调整
- RSS订阅地址写入 `13_RSS订阅/订阅列表.md`，可随普通笔记在 Windows 与 iOS 间同步；文章仅在收藏后写入 `12_RSS收藏`
- 自动扫描库内现有 Markdown 待办并汇总；新待办记录创建日期
- 仅“急 / 缓”两级待办，优先级直接用加粗彩色文字呈现；旧待办默认归为“缓”
- 完成待办后移入 `10_已完成待办/已完成待办.md`，记录创建和完成日期，并可在首页查看
- 每日瞬间支持标题/关键词和手机图片，图片自动压缩；归档到文件夹时按“日期-标题”生成笔记，归档到现有笔记时以“时间＋标题”追加
- 优质内容收集：按正文顺序提取文字与段落图片，也可直接粘贴，并保存为独立笔记
- 各输入模块独立保留未保存草稿，保存或刷新其他模块时不会丢失
- 定时提醒，支持每天、每周重复和稍后 10 分钟
- 新建笔记、今日日记、搜索、命令面板快捷入口
- 最近笔记

## 本地安装

1. 执行 `npm install` 和 `npm run build`
2. 将 `manifest.json`、`main.js`、`styles.css` 复制到库内 `.obsidian/plugins/deck-home/`
3. 在 Obsidian 的社区插件设置中启用“Deck homepage”

## 使用 BRAT 安装

1. 在 Obsidian 社区插件中安装并启用 BRAT
2. 在 BRAT 中选择 **Add a beta plugin**
3. 输入本仓库地址，选择最新版并安装
4. 回到社区插件列表启用“Deck homepage”

提醒依赖 Obsidian 正在运行；移动端系统关闭 Obsidian 后无法保证后台提醒。
