# Deck homepage

A personal homepage for tasks, daily moments, reminders, content collection, and quick access to notes.

Requires Obsidian 1.7.2 or later. The current interface is primarily in Chinese.

- Collect tasks from existing notes and archive completed tasks.
- Select up to three existing tasks for today. Focus dates are saved in the source Markdown task, and reset visually the next day.
- Pin frequently used notes or folders; pins are stored in the plugin settings. A pinned folder opens a searchable list of its Markdown notes.
- Capture daily moments with titles and images.
- Save web content or pasted text as notes.
- Set reminders and open daily or recent notes.
- Customize module visibility, order, collapse, and density; choose folders for the team updates view.
- Set optional due dates on existing Markdown tasks; filter today, this week, and overdue. Due dates do not create reminders.

Web content extraction makes network requests to the source sites. Existing RSS notes and settings are retained, but feed fetching and sync are disabled. Reminders require the app to be running; mobile background delivery is not guaranteed.

### Installation

Download `main.js`, `manifest.json`, and `styles.css` from the latest release into `.obsidian/plugins/deck-home/`, then enable Deck homepage in Community plugins. Alternatively, use BRAT with this repository URL. To build from source, run `npm ci` and `npm run build`.

## 中文说明

一个面向个人使用的轻量 Obsidian 首页插件。

## 相关链接

- [SEMO Textile 官网](https://www.semotex.cn/)

## 功能

- 今日重点：从现有未完成待办选最多3项，当日有效；原待办不重复创建，完成后释放名额，次日重新选择。
- 常用笔记：置顶任意笔记或文件夹，点击文件夹可搜索其下笔记；取消置顶不删除原文件。置顶使用插件配置存储。
- 自动扫描库内现有 Markdown 待办并汇总；新待办记录创建日期
- 仅“急 / 缓”两级待办，优先级直接用加粗彩色文字呈现；旧待办默认归为“缓”
- 完成待办后移入 `10_已完成待办/已完成待办.md`，记录创建和完成日期，并可在首页查看
- 每日瞬间支持标题/关键词和手机图片，图片自动压缩；归档到文件夹时按“日期-标题”生成笔记，归档到现有笔记时以“时间＋标题”追加
- 优质内容收集：按正文顺序提取文字与段落图片，也可直接粘贴，并保存为独立笔记
- 各输入模块独立保留未保存草稿，保存或刷新其他模块时不会丢失
- 定时提醒，支持每天、每周重复和稍后 10 分钟
- 新建笔记、搜索、命令面板快捷入口；今日日记在顶部
- 最近笔记默认展示最新4条，More / 更多展开全部，Less / 收起恢复默认；长标题和日期自动换行。
- 1.1：模块支持折叠、显示/隐藏、上下排序与恢复布局；紧凑/标准模式跟随 Obsidian 明暗主题，配置保存在插件数据。
- 团队动态：选择指定文件夹，自动显示其中最近修改的4篇笔记，可以展开全部；非作者/未读识别。启用团队动态后，最近笔记排除同一批来源，避免重复展示。隐藏团队动态时恢复全库最近笔记。
- 待办支持可选截止日期，今日到期、本周（至周日）、逾期筛选；同步依赖原 Markdown 笔记同步。独立定时提醒仍保留；截止日期不会触发系统通知。
- 合并重复的今日日记按钮，仅保留顶部入口；不删除原笔记或待办。
- 1.0：移除 RSS 模块和后台订阅刷新。原有 RSS 收藏笔记和订阅文件不删除。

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
