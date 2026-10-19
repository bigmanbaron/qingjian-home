import {
  App,
  Component,
  FuzzySuggestModal,
  htmlToMarkdown,
  ItemView,
  MarkdownView,
  MarkdownRenderer,
  Modal,
  Notice,
  Plugin,
  PluginSettingTab,
  Setting,
  TAbstractFile,
  TFile,
  TFolder,
  WorkspaceLeaf,
  normalizePath,
  requestUrl
} from "obsidian";

function reportAsyncError(error: unknown): void {
  console.error("Deck homepage operation failed", error);
  new Notice("操作未完成，请重试。详情请查看开发者控制台。");
}

function asyncEvent<T extends Event>(handler: (event: T) => Promise<void>): (event: T) => void {
  return (event) => { void handler(event).catch(reportAsyncError); };
}

const VIEW_TYPE = "qingjian-home-view";

type Priority = "urgent" | "later";
type Repeat = "none" | "daily" | "weekly";
type RssCategory = "seo" | "geo" | "technology" | "news" | "business" | "fashion" | "books" | "humanities" | "psychology" | "social" | "other";

const RSS_CATEGORIES: Array<{ id: RssCategory; label: string }> = [
  { id: "seo", label: "SEO" },
  { id: "geo", label: "GEO" },
  { id: "technology", label: "科技" },
  { id: "news", label: "新闻" },
  { id: "business", label: "商业" },
  { id: "fashion", label: "时尚" },
  { id: "books", label: "新书书评" },
  { id: "humanities", label: "人文" },
  { id: "psychology", label: "心理" },
  { id: "social", label: "X 热门" },
  { id: "other", label: "其他" }
];

const LEGACY_RSS_CATEGORIES: RssCategory[] = ["technology", "news", "business", "fashion", "other"];

interface CuratedRssSource {
  id: string;
  title: string;
  category: RssCategory;
  description: string;
  url?: string;
  rssHubPath?: string;
}

const CURATED_RSS_SOURCES: CuratedRssSource[] = [
  { id: "google-search-central", title: "Google Search Central", category: "seo", description: "Google 官方搜索与 SEO 更新", url: "https://developers.google.com/search/blog/feed.xml" },
  { id: "search-engine-journal", title: "Search Engine Journal", category: "seo", description: "SEO、搜索营销与行业动态", url: "https://www.searchenginejournal.com/feed/" },
  { id: "geo-news", title: "GEO / AI Search", category: "geo", description: "生成式引擎优化与 AI 搜索资讯", url: "https://news.google.com/rss/search?q=%22generative%20engine%20optimization%22%20OR%20%22AI%20search%20optimization%22&hl=en-US&gl=US&ceid=US:en" },
  { id: "ars-technica", title: "Ars Technica", category: "technology", description: "科技、科学与数码趋势", url: "https://feeds.arstechnica.com/arstechnica/index" },
  { id: "techcrunch", title: "TechCrunch", category: "technology", description: "科技公司与创业动态", url: "https://techcrunch.com/feed/" },
  { id: "the-verge", title: "The Verge", category: "technology", description: "消费科技与互联网文化", url: "https://www.theverge.com/rss/index.xml" },
  { id: "bbc-world", title: "BBC World", category: "news", description: "全球新闻", url: "https://feeds.bbci.co.uk/news/world/rss.xml" },
  { id: "npr-world", title: "NPR World", category: "news", description: "国际新闻与深度报道", url: "https://feeds.npr.org/1004/rss.xml" },
  { id: "bbc-business", title: "BBC Business", category: "business", description: "商业与经济新闻", url: "https://feeds.bbci.co.uk/news/business/rss.xml" },
  { id: "guardian-fashion", title: "The Guardian Fashion", category: "fashion", description: "时尚产业与趋势", url: "https://www.theguardian.com/fashion/rss" },
  { id: "fashionista", title: "Fashionista", category: "fashion", description: "时尚商业与品牌动态", url: "https://fashionista.com/.rss/full/" },
  { id: "literary-hub", title: "Literary Hub", category: "books", description: "新书、书评与文学动态", url: "https://lithub.com/feed/" },
  { id: "aeon", title: "Aeon", category: "humanities", description: "哲学、文化、社会与思想长文", url: "https://aeon.co/feed.rss" },
  { id: "psychology-today", title: "Psychology Today", category: "psychology", description: "心理学知识与生活实践", url: "https://www.psychologytoday.com/us/front/feed" },
  { id: "x-trends", title: "X 热门趋势", category: "social", description: "需要支持 X 接口的第三方 RSSHub 实例", rssHubPath: "/twitter/trends/1" }
];

interface HomeTask {
  id: string;
  text: string;
  priority: Priority;
  completed: boolean;
  createdAt: number;
}

interface VaultTask {
  id: string;
  text: string;
  priority: Priority;
  completed: boolean;
  path: string;
  lineNumber: number;
  rawLine: string;
  createdDate: string;
}

interface CompletedTask {
  text: string;
  createdDate: string;
  completedDate: string;
}

interface Moment {
  id: string;
  title?: string;
  text: string;
  createdAt: number;
  targetPath: string;
}

interface HomeReminder {
  id: string;
  text: string;
  dueAt: number;
  repeat: Repeat;
  completed: boolean;
  lastNotifiedAt?: number;
}

interface RssFeed {
  id: string;
  title: string;
  url: string;
  category: RssCategory;
  lastUpdatedAt?: number;
}

interface RssArticle {
  id: string;
  feedId: string;
  feedTitle: string;
  title: string;
  link: string;
  publishedAt: number;
  summary: string;
  read: boolean;
  saved: boolean;
  content?: string;
}

interface HomeSettings {
  openOnStartup: boolean;
  defaultArchivePath: string;
  dailyNotesFolder: string;
  taskInboxPath: string;
  completedTasksPath: string;
  qualityContentFolder: string;
  rssFavoritesFolder: string;
  rssFeedsPath: string;
}

interface HomeData {
  schemaVersion: number;
  tasks: HomeTask[];
  moments: Moment[];
  reminders: HomeReminder[];
  rssFeeds: RssFeed[];
  rssArticles: RssArticle[];
  dismissedRssLinks: string[];
  selectedRssCategories: RssCategory[];
  settings: HomeSettings;
}

interface ReadingPosition {
  top: number;
  updatedAt: number;
}

const DEFAULT_DATA: HomeData = {
  schemaVersion: 1,
  tasks: [],
  moments: [],
  reminders: [],
  rssFeeds: [],
  rssArticles: [],
  dismissedRssLinks: [],
  selectedRssCategories: RSS_CATEGORIES.map(({ id }) => id),
  settings: {
    openOnStartup: true,
    defaultArchivePath: "每日瞬间.md",
    dailyNotesFolder: "日记",
    taskInboxPath: "待办收集.md",
    completedTasksPath: "10_已完成待办/已完成待办.md",
    qualityContentFolder: "11_优质内容收集",
    rssFavoritesFolder: "12_RSS收藏",
    rssFeedsPath: "13_RSS订阅/订阅列表.md"
  }
};

function uid(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function isRssCategory(value: unknown): value is RssCategory {
  return RSS_CATEGORIES.some(({ id }) => id === value);
}

function inferRssCategory(title: string, url: string): RssCategory {
  const value = `${title} ${url}`.toLowerCase();
  if (/generative.engine.optimization|\bgeo\b|ai.search.optimization/.test(value)) return "geo";
  if (/search.engine|search.central|\bseo\b|webmaster/.test(value)) return "seo";
  if (/twitter|x\.com|social.media|trends/.test(value)) return "social";
  if (/psychology|mental.health|behavior|cognitive/.test(value)) return "psychology";
  if (/literary|book.review|\bbooks?\b|publishing/.test(value)) return "books";
  if (/humanit|philosophy|culture|history|society|aeon/.test(value)) return "humanities";
  if (/fashion|style|vogue|textile|apparel|clothing|garment/.test(value)) return "fashion";
  if (/technology|\btech\b|science|artificial.intelligence|\bai\b|computer|software|gadget|wired|theverge/.test(value)) return "technology";
  if (/business|finance|financial|market|econom|money|invest|stock|commerce/.test(value)) return "business";
  if (/news|world|politic|current|guardian|nytimes|\bnyt\b|\bnpr\b|bbc|reuters/.test(value)) return "news";
  return "other";
}

function rssCategoryLabel(category: RssCategory): string {
  return RSS_CATEGORIES.find(({ id }) => id === category)?.label ?? "其他";
}

function dateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function displayTime(timestamp: number): string {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(timestamp);
}

function toDateTimeLocal(date: Date): string {
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

class NotePicker extends FuzzySuggestModal<TAbstractFile> {
  private onChoose: (file: TAbstractFile) => void;

  constructor(app: App, onChoose: (file: TAbstractFile) => void) {
    super(app);
    this.onChoose = onChoose;
    this.setPlaceholder("选择归档笔记…");
  }

  getItems(): TAbstractFile[] {
    return this.app.vault.getAllLoadedFiles()
      .filter((file) => file.path && (file instanceof TFolder || (file instanceof TFile && file.extension === "md")))
      .sort((a, b) => {
        if (a instanceof TFolder && b instanceof TFile) return -1;
        if (a instanceof TFile && b instanceof TFolder) return 1;
        return a.path.localeCompare(b.path, "zh-CN");
      });
  }

  getItemText(file: TAbstractFile): string {
    return `${file instanceof TFolder ? "文件夹" : "笔记"} · ${file.path}`;
  }

  onChooseItem(file: TAbstractFile): void {
    this.onChoose(file);
  }
}

class RssReaderModal extends Modal {
  private plugin: QingjianHomePlugin;
  private article: RssArticle;
  private onSaved?: () => void;
  private renderComponent?: Component;

  constructor(app: App, plugin: QingjianHomePlugin, article: RssArticle, onSaved?: () => void) {
    super(app);
    this.plugin = plugin;
    this.article = article;
    this.onSaved = onSaved;
  }

  onOpen(): void {
    this.renderComponent?.unload();
    this.renderComponent = new Component();
    this.renderComponent.load();
    this.modalEl.addClass("qj-rss-reader-modal");
    this.titleEl.setText(this.article.title);
    const meta = this.contentEl.createDiv({ cls: "qj-muted qj-rss-reader-meta" });
    meta.setText(`${this.article.feedTitle} · ${displayTime(this.article.publishedAt)}`);
    const actions = this.contentEl.createDiv({ cls: "qj-inline-actions qj-rss-reader-actions" });
    const original = actions.createEl("button", { text: "打开原文" });
    original.addEventListener("click", () => window.open(this.article.link, "_blank", "noopener,noreferrer"));
    const save = actions.createEl("button", { text: this.article.saved ? "已收藏" : "收藏", cls: "qj-primary" });
    save.disabled = this.article.saved;
    save.addEventListener("click", asyncEvent(async () => {
      await this.plugin.saveRssArticle(this.article);
      save.setText("已收藏");
      save.disabled = true;
      this.onSaved?.();
    }));
    const reader = this.contentEl.createDiv({ cls: "qj-rss-reader-content" });
    reader.createDiv({ text: "正在读取完整内容…", cls: "qj-empty" });
    void this.loadContent(reader, this.renderComponent).catch(reportAsyncError);
  }

  onClose(): void {
    this.renderComponent?.unload();
    this.renderComponent = undefined;
    this.contentEl.empty();
  }

  private async loadContent(container: HTMLElement, component: Component): Promise<void> {
    const content = await this.plugin.getRssArticleContent(this.article);
    if (this.renderComponent !== component) return;
    container.empty();
    await MarkdownRenderer.render(this.app, content, container, "", component);
    // A renderer may finish after the modal closes; unload its late children too.
    if (this.renderComponent !== component) component.unload();
  }
}

class RssFeedModal extends Modal {
  private plugin: QingjianHomePlugin;
  private feed: RssFeed;

  constructor(app: App, plugin: QingjianHomePlugin, feed: RssFeed) {
    super(app);
    this.plugin = plugin;
    this.feed = feed;
  }

  onOpen(): void {
    this.modalEl.addClass("qj-rss-feed-modal");
    this.titleEl.setText(this.feed.title);
    if (this.plugin.data.rssArticles.some((article) => article.feedId === this.feed.id)) {
      this.renderArticles();
    } else {
      this.contentEl.createDiv({ text: "正在从源站读取文章…", cls: "qj-empty" });
      void this.plugin.refreshRssFeed(this.feed.id, false).then(() => this.renderArticles());
    }
  }

  private renderArticles(): void {
    this.contentEl.empty();
    const toolbar = this.contentEl.createDiv({ cls: "qj-rss-feed-modal-toolbar" });
    toolbar.createDiv({ text: this.feed.url, cls: "qj-muted qj-rss-feed-url" });
    const refresh = toolbar.createEl("button", { text: "刷新" });
    refresh.addEventListener("click", asyncEvent(async () => {
      refresh.disabled = true;
      refresh.setText("刷新中…");
      await this.plugin.refreshRssFeed(this.feed.id);
      this.renderArticles();
    }));
    const list = this.contentEl.createDiv({ cls: "qj-rss-feed-articles" });
    const articles = this.plugin.data.rssArticles
      .filter((article) => article.feedId === this.feed.id)
      .sort((a, b) => b.publishedAt - a.publishedAt);
    if (!articles.length) list.createDiv({ text: "这个订阅源暂时没有文章", cls: "qj-empty" });
    articles.forEach((article) => {
      const row = list.createDiv({ cls: `qj-rss-feed-article${article.read ? " is-read" : ""}` });
      const articleLink = row.createDiv({ cls: "qj-rss-feed-article-open" });
      articleLink.setAttr("role", "button");
      articleLink.tabIndex = 0;
      articleLink.createSpan({ text: article.title, cls: "qj-rss-feed-article-title" });
      articleLink.createSpan({ text: displayTime(article.publishedAt), cls: "qj-muted" });
      articleLink.addEventListener("click", () => void this.plugin.openRssArticle(article, () => this.renderArticles()));
      articleLink.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") void this.plugin.openRssArticle(article, () => this.renderArticles());
      });
      const remove = row.createEl("button", { text: "×", cls: "qj-rss-feed-article-remove" });
      remove.setAttr("aria-label", `删除 ${article.title}`);
      remove.addEventListener("click", asyncEvent(async () => {
        await this.plugin.dismissRssArticle(article);
        this.renderArticles();
      }));
    });
  }
}

class RssCategoryModal extends Modal {
  private plugin: QingjianHomePlugin;

  constructor(app: App, plugin: QingjianHomePlugin) {
    super(app);
    this.plugin = plugin;
  }

  onOpen(): void {
    this.modalEl.addClass("qj-rss-category-modal");
    this.titleEl.setText("订阅源分类");
    this.contentEl.createDiv({ text: "为每个订阅源选择分类，首页会按已勾选分类均衡展示最新文章。", cls: "qj-muted" });
    const list = this.contentEl.createDiv({ cls: "qj-rss-category-list" });
    if (!this.plugin.data.rssFeeds.length) {
      list.createDiv({ text: "尚未添加订阅源", cls: "qj-empty" });
      return;
    }
    this.plugin.data.rssFeeds.forEach((feed) => {
      const row = list.createDiv({ cls: "qj-rss-category-row" });
      row.createDiv({ text: feed.title, cls: "qj-rss-category-title" });
      const select = row.createEl("select");
      RSS_CATEGORIES.forEach(({ id, label }) => select.createEl("option", { text: label, value: id }));
      select.value = feed.category;
      select.addEventListener("change", () => {
        if (isRssCategory(select.value)) void this.plugin.updateRssFeedCategory(feed.id, select.value);
      });
    });
  }
}

class CuratedRssModal extends Modal {
  private plugin: QingjianHomePlugin;

  constructor(app: App, plugin: QingjianHomePlugin) {
    super(app);
    this.plugin = plugin;
  }

  onOpen(): void {
    this.modalEl.addClass("qj-rss-curated-modal");
    this.titleEl.setText("内置 RSS 源库");
    this.contentEl.createDiv({ text: "勾选需要的内容源。已订阅的源不会重复添加。", cls: "qj-muted" });

    const rssHubRow = this.contentEl.createDiv({ cls: "qj-rsshub-row" });
    rssHubRow.createDiv({ text: "RSSHub 地址（仅用于 X 热门）", cls: "qj-rsshub-label" });
    const rssHubInput = rssHubRow.createEl("input", { type: "url", value: "https://rsshub.app" });
    rssHubInput.setAttr("aria-label", "RSSHub 地址");

    const selected = new Set<string>();
    const list = this.contentEl.createDiv({ cls: "qj-rss-curated-list" });
    CURATED_RSS_SOURCES.forEach((source) => {
      const subscribed = source.url !== undefined && this.plugin.data.rssFeeds.some((feed) => feed.url === source.url);
      const row = list.createEl("label", { cls: "qj-rss-curated-row" });
      const checkbox = row.createEl("input", { type: "checkbox" });
      checkbox.disabled = subscribed;
      checkbox.checked = subscribed;
      checkbox.addEventListener("change", () => {
        if (checkbox.checked) selected.add(source.id);
        else selected.delete(source.id);
      });
      const text = row.createDiv({ cls: "qj-rss-curated-text" });
      const heading = text.createDiv({ cls: "qj-rss-curated-title" });
      heading.createSpan({ text: source.title });
      heading.createSpan({ text: rssCategoryLabel(source.category), cls: "qj-rss-curated-category" });
      text.createDiv({ text: subscribed ? `${source.description} · 已订阅` : source.description, cls: "qj-muted" });
    });

    const actions = this.contentEl.createDiv({ cls: "qj-inline-actions qj-rss-curated-actions" });
    const add = actions.createEl("button", { text: "添加所选", cls: "qj-primary" });
    add.addEventListener("click", asyncEvent(async () => {
      if (!selected.size) {
        new Notice("请先勾选内容源");
        return;
      }
      add.disabled = true;
      add.setText("添加中…");
      await this.plugin.addCuratedRssSources([...selected], rssHubInput.value.trim());
      this.close();
    }));
  }
}

class QingjianHomeView extends ItemView {
  plugin: QingjianHomePlugin;
  private taskFilter: "all" | Priority = "all";
  private showCompletedTasks = false;
  private drafts = new Map<string, string>();

  constructor(leaf: WorkspaceLeaf, plugin: QingjianHomePlugin) {
    super(leaf);
    this.plugin = plugin;
  }

  getViewType(): string {
    return VIEW_TYPE;
  }

  getDisplayText(): string {
    return "Deck homepage";
  }

  getIcon(): string {
    return "home";
  }

  async onOpen(): Promise<void> {
    this.render();
    if (this.plugin.data.rssFeeds.length) void this.plugin.refreshAllRssFeeds(false);
  }

  render(): void {
    const root = this.containerEl.children[1] as HTMLElement;
    root.empty();
    root.addClass("qingjian-home");

    this.renderHeader(root);
    this.renderRss(root);
    const grid = root.createDiv({ cls: "qj-grid" });
    const main = grid.createDiv({ cls: "qj-column qj-column-main" });
    const side = grid.createDiv({ cls: "qj-column qj-column-side" });

    const modules = [
      { column: main, render: () => this.renderTasks(main) },
      { column: main, render: () => this.renderMoments(main) },
      { column: side, render: () => this.renderReminders(side) },
      { column: side, render: () => this.renderQuickActions(side) },
      { column: side, render: () => this.renderQualityContent(side) },
      { column: side, render: () => this.renderRecent(side) }
    ];
    modules.forEach((module) => module.render());
  }

  private renderHeader(root: HTMLElement): void {
    const now = new Date();
    const hour = now.getHours();
    const greeting = hour < 6 ? "夜深了" : hour < 12 ? "早上好" : hour < 18 ? "下午好" : "晚上好";
    const header = root.createDiv({ cls: "qj-header" });
    const title = header.createDiv();
    title.createEl("h1", { text: `${greeting}，Baron` });
    title.createEl("p", {
      text: `今天是 ${new Intl.DateTimeFormat("zh-CN", {
        year: "numeric",
        month: "long",
        day: "numeric",
        weekday: "long"
      }).format(now)}`
    });
    const todayButton = header.createEl("button", { text: "打开今日日记", cls: "qj-primary" });
    todayButton.addEventListener("click", () => void this.plugin.openDailyNote(now));
  }

  private card(parent: HTMLElement, title: string, subtitle?: string): HTMLElement {
    const card = parent.createDiv({ cls: "qj-card" });
    const heading = card.createDiv({ cls: "qj-card-heading" });
    const text = heading.createDiv();
    text.createEl("h2", { text: title });
    if (subtitle) text.createSpan({ text: subtitle });
    return card;
  }

  private renderRss(parent: HTMLElement): void {
    const unreadCount = this.plugin.data.rssArticles.filter((article) => !article.read).length;
    const card = this.card(parent, "最新新闻集合", `${unreadCount} 篇未读 · 首页显示8条`);
    card.addClass("qj-rss-card");

    const addRow = card.createDiv({ cls: "qj-entry-row qj-rss-add" });
    const feedInput = addRow.createEl("input", { type: "url", placeholder: "粘贴 RSS / Atom 订阅地址…" });
    this.bindDraft(feedInput, "rss-feed-url");
    const addButton = addRow.createEl("button", { text: "订阅", cls: "qj-primary" });
    addButton.addEventListener("click", asyncEvent(async () => {
      const url = feedInput.value.trim();
      if (!url) return;
      addButton.disabled = true;
      addButton.setText("读取中…");
      try {
        await this.plugin.addRssFeed(url);
        this.clearDraft("rss-feed-url");
      } finally {
        addButton.disabled = false;
        addButton.setText("订阅");
      }
    }));

    const categoryFilters = card.createDiv({ cls: "qj-filters qj-rss-category-filters" });
    const selectedCategories = new Set(this.plugin.data.selectedRssCategories);
    RSS_CATEGORIES.forEach(({ id, label }) => {
      const button = categoryFilters.createEl("button", { text: label });
      button.toggleClass("is-active", selectedCategories.has(id));
      button.setAttr("aria-pressed", selectedCategories.has(id) ? "true" : "false");
      button.addEventListener("click", () => void this.plugin.toggleRssCategory(id));
    });

    const toolbar = card.createDiv({ cls: "qj-rss-toolbar" });
    const feeds = toolbar.createDiv({ cls: "qj-rss-feeds" });
    if (!this.plugin.data.rssFeeds.length) feeds.createSpan({ text: "尚未添加订阅源", cls: "qj-muted" });
    this.plugin.data.rssFeeds.forEach((feed) => {
      const chip = feeds.createDiv({ cls: "qj-rss-feed-chip" });
      const open = chip.createEl("button", { text: feed.title, cls: "qj-rss-feed-open" });
      open.setAttr("title", `查看 ${feed.title} 的全部文章 · 分类：${rssCategoryLabel(feed.category)}`);
      open.addEventListener("click", () => this.plugin.openRssFeed(feed));
      const remove = chip.createEl("button", { text: "×", cls: "qj-rss-feed-remove" });
      remove.setAttr("aria-label", `删除订阅 ${feed.title}`);
      remove.addEventListener("click", () => void this.plugin.removeRssFeed(feed.id));
    });
    const manageCategories = toolbar.createEl("button", { text: "管理分类" });
    manageCategories.disabled = !this.plugin.data.rssFeeds.length;
    manageCategories.addEventListener("click", () => this.plugin.openRssCategoryManager());
    const curatedSources = toolbar.createEl("button", { text: "内置源库" });
    curatedSources.addEventListener("click", () => this.plugin.openCuratedRssLibrary());
    const refresh = toolbar.createEl("button", { text: "刷新全部" });
    refresh.disabled = !this.plugin.data.rssFeeds.length;
    refresh.addEventListener("click", asyncEvent(async () => {
      refresh.disabled = true;
      refresh.setText("刷新中…");
      await this.plugin.refreshAllRssFeeds();
    }));

    const list = card.createDiv({ cls: "qj-rss-list" });
    const articles = this.selectRssHomeArticles();
    if (!articles.length) {
      this.emptyState(list, selectedCategories.size ? "订阅后，最新文章会显示在这里" : "请至少勾选一个新闻分类");
    }
    articles.forEach((article) => {
      const row = list.createDiv({ cls: `qj-rss-item${article.read ? " is-read" : ""}` });
      const body = row.createDiv({ cls: "qj-rss-body" });
      const title = body.createDiv({ text: article.title, cls: "qj-rss-title" });
      title.setAttr("role", "button");
      title.tabIndex = 0;
      title.addEventListener("click", () => void this.plugin.openRssArticle(article));
      title.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") void this.plugin.openRssArticle(article);
      });
      body.createDiv({
        text: `${article.feedTitle} · ${displayTime(article.publishedAt)}`,
        cls: "qj-muted qj-rss-meta"
      });
      if (article.summary) body.createDiv({ text: article.summary, cls: "qj-rss-summary" });
      const actions = row.createDiv({ cls: "qj-inline-actions qj-rss-actions" });
      const read = actions.createEl("button", { text: article.read ? "标为未读" : "标为已读" });
      read.addEventListener("click", () => void this.plugin.toggleRssRead(article));
      const save = actions.createEl("button", { text: article.saved ? "已收藏" : "收藏" });
      save.disabled = article.saved;
      save.addEventListener("click", () => void this.plugin.saveRssArticle(article));
      const remove = actions.createEl("button", { text: "×", cls: "qj-rss-home-remove" });
      remove.setAttr("aria-label", `删除 ${article.title}`);
      remove.addEventListener("click", () => void this.plugin.dismissRssArticle(article));
    });
  }

  private selectRssHomeArticles(): RssArticle[] {
    const selectedCategories = this.plugin.data.selectedRssCategories;
    const feedsById = new Map(this.plugin.data.rssFeeds.map((feed) => [feed.id, feed]));
    const buckets = selectedCategories.map((category) => this.plugin.data.rssArticles
      .filter((article) => feedsById.get(article.feedId)?.category === category)
      .sort((left, right) => right.publishedAt - left.publishedAt));
    const selected: RssArticle[] = [];
    let index = 0;
    while (selected.length < 8) {
      let added = false;
      for (const bucket of buckets) {
        const article = bucket[index];
        if (!article) continue;
        selected.push(article);
        added = true;
        if (selected.length === 8) break;
      }
      if (!added) break;
      index += 1;
    }
    return selected;
  }

  private bindDraft(
    element: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
    key: string,
    fallback = ""
  ): void {
    element.value = this.drafts.get(key) ?? fallback;
    const remember = (): void => {
      this.drafts.set(key, element.value);
    };
    element.addEventListener("input", remember);
    element.addEventListener("change", remember);
  }

  private clearDraft(...keys: string[]): void {
    keys.forEach((key) => this.drafts.delete(key));
  }

  private renderTasks(parent: HTMLElement): void {
    const activeCount = this.plugin.vaultTasks.filter((task) => !task.completed).length;
    const card = this.card(parent, "待办清单", `${activeCount} 项未完成`);
    const form = card.createDiv({ cls: "qj-entry-row" });
    const priorityButton = form.createEl("button", { text: "急", cls: "qj-priority qj-urgent" });
    const taskPriority = this.drafts.get("task-priority") === "later" ? "later" : "urgent";
    priorityButton.dataset.priority = taskPriority;
    priorityButton.setText(taskPriority === "urgent" ? "急" : "缓");
    priorityButton.toggleClass("qj-urgent", taskPriority === "urgent");
    priorityButton.toggleClass("qj-later", taskPriority === "later");
    priorityButton.setAttr("aria-label", "点击切换急缓");
    priorityButton.addEventListener("click", () => {
      const next = priorityButton.dataset.priority === "urgent" ? "later" : "urgent";
      priorityButton.dataset.priority = next;
      priorityButton.setText(next === "urgent" ? "急" : "缓");
      priorityButton.toggleClass("qj-urgent", next === "urgent");
      priorityButton.toggleClass("qj-later", next === "later");
      this.drafts.set("task-priority", next);
    });
    const input = form.createEl("input", { type: "text", placeholder: "添加一项待办…" });
    this.bindDraft(input, "task-text");
    const add = form.createEl("button", { text: "添加", cls: "qj-primary" });
    const submit = async (): Promise<void> => {
      const text = input.value.trim();
      if (!text) return;
      this.clearDraft("task-text");
      await this.plugin.addTask(text, priorityButton.dataset.priority === "later" ? "later" : "urgent");
    };
    add.addEventListener("click", () => void submit());
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") void submit();
    });

    const filters = card.createDiv({ cls: "qj-filters" });
    ([{ key: "all", label: "全部" }, { key: "urgent", label: "急" }, { key: "later", label: "缓" }] as const).forEach(({ key, label }) => {
      const button = filters.createEl("button", { text: label });
      button.toggleClass("is-active", this.taskFilter === key);
      button.addEventListener("click", () => {
        this.taskFilter = key;
        this.render();
      });
    });

    const list = card.createDiv({ cls: "qj-list" });
    const completedButton = filters.createEl("button", {
      text: this.showCompletedTasks ? "收起已完成" : `查看已完成（${this.plugin.completedTasks.length}）`
    });
    completedButton.addEventListener("click", () => {
      this.showCompletedTasks = !this.showCompletedTasks;
      this.render();
    });

    const tasks = this.plugin.vaultTasks.filter((task) => this.taskFilter === "all" || task.priority === this.taskFilter);
    if (!tasks.length) this.emptyState(list, "这里很清爽，暂时没有待办");
    tasks.forEach((task) => {
      const row = list.createDiv({ cls: `qj-list-item${task.completed ? " is-complete" : ""}` });
      const checkbox = row.createEl("input", { type: "checkbox" });
      checkbox.checked = task.completed;
      checkbox.addEventListener("change", asyncEvent(async () => {
        if (checkbox.checked) await this.plugin.completeTask(task);
      }));
      const priority = row.createEl("button", {
        text: task.priority === "urgent" ? "急" : "缓",
        cls: `qj-priority ${task.priority === "urgent" ? "qj-urgent" : "qj-later"}`
      });
      priority.addEventListener("click", asyncEvent(async () => {
        await this.plugin.updateTask(task, { priority: task.priority === "urgent" ? "later" : "urgent" });
      }));
      const body = row.createDiv({ cls: "qj-task-body" });
      const taskText = body.createEl("button", { text: task.text, cls: "qj-item-text qj-task-link" });
      taskText.setAttr("title", `打开来源：${task.path}`);
      taskText.addEventListener("click", () => void this.plugin.openTaskSource(task));
      body.createDiv({ text: `创建 ${task.createdDate}`, cls: "qj-muted qj-task-date" });
      const remove = row.createEl("button", { text: "×", cls: "qj-icon-button" });
      remove.setAttr("aria-label", "删除待办");
      remove.addEventListener("click", asyncEvent(async () => {
        await this.plugin.deleteTask(task);
      }));
    });

    if (this.showCompletedTasks) {
      const completedList = card.createDiv({ cls: "qj-completed-list" });
      if (!this.plugin.completedTasks.length) this.emptyState(completedList, "还没有已完成待办");
      this.plugin.completedTasks.forEach((task) => {
        const row = completedList.createDiv({ cls: "qj-list-item is-complete qj-completed-item" });
        row.createSpan({ text: "✓", cls: "qj-completed-check" });
        const body = row.createDiv({ cls: "qj-task-body" });
        body.createDiv({ text: task.text, cls: "qj-item-text" });
        body.createDiv({ text: `创建 ${task.createdDate} 完成 ${task.completedDate}`, cls: "qj-muted qj-task-date" });
      });
    }
  }

  private renderMoments(parent: HTMLElement): void {
    const card = this.card(parent, "每日瞬间", "先记下，再归档");
    const titleInput = card.createEl("input", {
      type: "text",
      placeholder: "标题或关键词（用于保存和查找）",
      cls: "qj-moment-title"
    });
    const textarea = card.createEl("textarea", { placeholder: "此刻在想什么？", cls: "qj-moment-input" });
    this.bindDraft(titleInput, "moment-title");
    this.bindDraft(textarea, "moment-text");
    const imageRow = card.createDiv({ cls: "qj-moment-image-row" });
    const imageInput = imageRow.createEl("input", { type: "file", cls: "qj-moment-image-input" });
    imageInput.accept = "image/*";
    imageInput.multiple = true;
    const addImage = imageRow.createEl("button", { text: "添加图片" });
    imageRow.createSpan({ text: "自动压缩后保存", cls: "qj-muted" });
    addImage.addEventListener("click", () => imageInput.click());
    imageInput.addEventListener("change", asyncEvent(async () => {
      const files = Array.from(imageInput.files ?? []);
      if (!files.length) return;
      addImage.disabled = true;
      try {
        const links = await this.plugin.saveMomentImages(files);
        textarea.value = `${textarea.value.trimEnd()}${textarea.value.trim() ? "\n\n" : ""}${links.join("\n")}`;
        this.drafts.set("moment-text", textarea.value);
        new Notice(`已添加 ${links.length} 张图片`);
      } catch (error) {
        console.error("Deck homepage 保存图片失败", error);
        new Notice("图片保存失败，请重试");
      } finally {
        imageInput.value = "";
        addImage.disabled = false;
      }
    }));
    const controls = card.createDiv({ cls: "qj-entry-row" });
    const pathInput = controls.createEl("input", {
      type: "text",
      placeholder: "归档笔记路径",
      value: this.plugin.data.settings.defaultArchivePath
    });
    this.bindDraft(pathInput, "moment-path", this.plugin.data.settings.defaultArchivePath);
    const choose = controls.createEl("button", { text: "选择" });
    choose.addEventListener("click", () => {
      new NotePicker(this.app, (file) => {
        pathInput.value = file.path;
        this.drafts.set("moment-path", pathInput.value);
      }).open();
    });
    const save = controls.createEl("button", { text: "记下", cls: "qj-primary" });
    save.addEventListener("click", asyncEvent(async () => {
      const text = textarea.value.trim();
      if (!text) return;
      this.plugin.data.moments.unshift({
        id: uid(),
        title: titleInput.value.trim(),
        text,
        createdAt: Date.now(),
        targetPath: pathInput.value.trim() || this.plugin.data.settings.defaultArchivePath
      });
      this.clearDraft("moment-title", "moment-text", "moment-path");
      await this.plugin.persist();
    }));

    const list = card.createDiv({ cls: "qj-list" });
    if (!this.plugin.data.moments.length) this.emptyState(list, "今天还没有记录瞬间");
    this.plugin.data.moments.forEach((moment) => {
      const item = list.createDiv({ cls: "qj-moment" });
      const meta = item.createDiv({ cls: "qj-moment-meta" });
      meta.createSpan({ text: displayTime(moment.createdAt) });
      meta.createSpan({ text: `→ ${moment.targetPath}` });
      if (moment.title) item.createDiv({ text: moment.title, cls: "qj-moment-title-text" });
      item.createDiv({ text: moment.text, cls: "qj-moment-text" });
      const actions = item.createDiv({ cls: "qj-inline-actions" });
      const archive = actions.createEl("button", { text: "归档" });
      archive.addEventListener("click", () => void this.plugin.archiveMoment(moment));
      const remove = actions.createEl("button", { text: "删除" });
      remove.addEventListener("click", asyncEvent(async () => {
        this.plugin.data.moments = this.plugin.data.moments.filter((entry) => entry.id !== moment.id);
        await this.plugin.persist();
      }));
    });
  }

  private renderReminders(parent: HTMLElement): void {
    const pending = this.plugin.data.reminders.filter((reminder) => !reminder.completed);
    const card = this.card(parent, "定时提醒", `${pending.length} 项`);
    const textInput = card.createEl("input", { type: "text", placeholder: "提醒内容…" });
    this.bindDraft(textInput, "reminder-text");
    const timeRow = card.createDiv({ cls: "qj-entry-row qj-reminder-form" });
    const timeInput = timeRow.createEl("input", { type: "datetime-local" });
    timeInput.value = toDateTimeLocal(new Date(Date.now() + 3_600_000));
    this.bindDraft(timeInput, "reminder-time", timeInput.value);
    const repeat = timeRow.createEl("select");
    repeat.createEl("option", { text: "不重复", value: "none" });
    repeat.createEl("option", { text: "每天", value: "daily" });
    repeat.createEl("option", { text: "每周", value: "weekly" });
    this.bindDraft(repeat, "reminder-repeat", "none");
    const add = timeRow.createEl("button", { text: "添加", cls: "qj-primary" });
    add.addEventListener("click", asyncEvent(async () => {
      const text = textInput.value.trim();
      const dueAt = new Date(timeInput.value).getTime();
      if (!text || Number.isNaN(dueAt)) {
        new Notice("请填写提醒内容和时间");
        return;
      }
      this.plugin.data.reminders.push({ id: uid(), text, dueAt, repeat: repeat.value as Repeat, completed: false });
      this.clearDraft("reminder-text", "reminder-time", "reminder-repeat");
      await this.plugin.persist();
    }));

    const list = card.createDiv({ cls: "qj-list" });
    if (!pending.length) this.emptyState(list, "暂无提醒");
    pending.sort((a, b) => a.dueAt - b.dueAt).forEach((reminder) => {
      const item = list.createDiv({ cls: `qj-reminder${reminder.dueAt <= Date.now() ? " is-due" : ""}` });
      item.createDiv({ text: reminder.text, cls: "qj-item-text" });
      item.createDiv({ text: `${displayTime(reminder.dueAt)}${reminder.repeat === "daily" ? " · 每天" : reminder.repeat === "weekly" ? " · 每周" : ""}`, cls: "qj-muted" });
      const actions = item.createDiv({ cls: "qj-inline-actions" });
      const done = actions.createEl("button", { text: "完成" });
      done.addEventListener("click", asyncEvent(async () => {
        reminder.completed = true;
        await this.plugin.persist();
      }));
      const snooze = actions.createEl("button", { text: "稍后 10 分钟" });
      snooze.addEventListener("click", asyncEvent(async () => {
        reminder.dueAt = Date.now() + 600_000;
        reminder.lastNotifiedAt = undefined;
        await this.plugin.persist();
      }));
    });
  }

  private renderQuickActions(parent: HTMLElement): void {
    const card = this.card(parent, "快捷入口");
    const actions = card.createDiv({ cls: "qj-quick-grid" });
    const items = [
      { label: "新建笔记", action: () => void this.plugin.createQuickNote() },
      { label: "今日日记", action: () => void this.plugin.openDailyNote(new Date()) },
      { label: "搜索", action: () => this.executeCommand("global-search:open") },
      { label: "命令面板", action: () => this.executeCommand("command-palette:open") }
    ];
    items.forEach(({ label, action }) => {
      const button = actions.createEl("button", { text: label });
      button.addEventListener("click", action);
    });
  }

  private renderQualityContent(parent: HTMLElement): void {
    const card = this.card(parent, "优质内容收集", "链接提取，或直接粘贴");
    const linkRow = card.createDiv({ cls: "qj-entry-row" });
    const linkInput = linkRow.createEl("input", { type: "url", placeholder: "粘贴文章链接…" });
    const extract = linkRow.createEl("button", { text: "提取", cls: "qj-primary" });
    const titleInput = card.createEl("input", { type: "text", placeholder: "内容标题…", cls: "qj-quality-title" });
    const contentInput = card.createEl("textarea", {
      placeholder: "提取结果会显示在这里；没有链接时可直接粘贴内容…",
      cls: "qj-quality-input"
    });
    this.bindDraft(linkInput, "quality-url");
    this.bindDraft(titleInput, "quality-title");
    this.bindDraft(contentInput, "quality-content");
    const status = card.createDiv({ cls: "qj-muted qj-quality-status" });

    extract.addEventListener("click", asyncEvent(async () => {
      const url = linkInput.value.trim();
      if (!url) {
        new Notice("请先输入链接");
        return;
      }
      extract.disabled = true;
      extract.setText("提取中…");
      status.setText("正在读取网页内容");
      try {
        const result = await this.plugin.extractQualityContent(url);
        titleInput.value = result.title;
        contentInput.value = result.content;
        this.drafts.set("quality-title", titleInput.value);
        this.drafts.set("quality-content", contentInput.value);
        status.setText("提取完成，可继续编辑后保存");
      } catch (error) {
        console.error("Deck homepage 提取内容失败", error);
        status.setText("提取失败，可直接在文本框粘贴内容");
        new Notice("网页提取失败，可能需要登录或属于动态页面");
      } finally {
        extract.disabled = false;
        extract.setText("提取");
      }
    }));

    const actions = card.createDiv({ cls: "qj-inline-actions" });
    const save = actions.createEl("button", { text: "保存为笔记", cls: "qj-primary" });
    save.addEventListener("click", asyncEvent(async () => {
      const content = contentInput.value.trim();
      if (!content) {
        new Notice("请先提取或粘贴内容");
        return;
      }
      await this.plugin.saveQualityContent(titleInput.value.trim(), content);
    }));
  }

  private renderRecent(parent: HTMLElement): void {
    const card = this.card(parent, "最近笔记");
    const files = this.app.vault.getMarkdownFiles().sort((a, b) => b.stat.mtime - a.stat.mtime).slice(0, 5);
    const list = card.createDiv({ cls: "qj-recent" });
    if (!files.length) this.emptyState(list, "暂无笔记");
    files.forEach((file) => {
      const button = list.createEl("button");
      button.createSpan({ text: file.basename });
      button.createSpan({ text: displayTime(file.stat.mtime), cls: "qj-muted" });
      button.addEventListener("click", () => void this.app.workspace.getLeaf(false).openFile(file));
    });
  }

  private emptyState(parent: HTMLElement, message: string): void {
    parent.createDiv({ text: message, cls: "qj-empty" });
  }

  private executeCommand(id: string): void {
    const app = this.app as App & { commands: { executeCommandById: (commandId: string) => boolean } };
    app.commands.executeCommandById(id);
  }
}

class QingjianSettingTab extends PluginSettingTab {
  plugin: QingjianHomePlugin;

  constructor(app: App, plugin: QingjianHomePlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    new Setting(containerEl).setName("首页设置").setHeading();

    new Setting(containerEl)
      .setName("启动时打开首页")
      .setDesc("启动并完成布局后打开首页。")
      .addToggle((toggle) => toggle
        .setValue(this.plugin.data.settings.openOnStartup)
        .onChange(async (value) => {
          this.plugin.data.settings.openOnStartup = value;
          await this.plugin.persist();
        }));

    new Setting(containerEl)
      .setName("新待办收集笔记")
      .setDesc("首页新建的待办会写入这里；其他笔记中的待办也会自动汇总。")
      .addText((text) => text
        .setValue(this.plugin.data.settings.taskInboxPath)
        .onChange(async (value) => {
          this.plugin.data.settings.taskInboxPath = value.trim() || "待办收集.md";
          await this.plugin.persist();
        }));

    new Setting(containerEl)
      .setName("已完成待办笔记")
      .setDesc("完成的待办会从原笔记移出，并归档到这里。")
      .addText((text) => text
        .setValue(this.plugin.data.settings.completedTasksPath)
        .onChange(async (value) => {
          this.plugin.data.settings.completedTasksPath = value.trim() || "10_已完成待办/已完成待办.md";
          await this.plugin.persist();
        }));

    new Setting(containerEl)
      .setName("默认瞬间归档笔记")
      .setDesc("例如：每日瞬间.md 或 记录/每日瞬间.md")
      .addText((text) => text
        .setValue(this.plugin.data.settings.defaultArchivePath)
        .onChange(async (value) => {
          this.plugin.data.settings.defaultArchivePath = value.trim() || "每日瞬间.md";
          await this.plugin.persist();
        }));

    new Setting(containerEl)
      .setName("优质内容文件夹")
      .setDesc("提取或粘贴的优质内容会保存到这里。")
      .addText((text) => text
        .setValue(this.plugin.data.settings.qualityContentFolder)
        .onChange(async (value) => {
          this.plugin.data.settings.qualityContentFolder = value.trim() || "11_优质内容收集";
          await this.plugin.persist();
        }));

    new Setting(containerEl)
      .setName("RSS 收藏文件夹")
      .setDesc("首页收藏的 RSS 文章会保存到这里。")
      .addText((text) => text
        .setValue(this.plugin.data.settings.rssFavoritesFolder)
        .onChange(async (value) => {
          this.plugin.data.settings.rssFavoritesFolder = value.trim() || "12_RSS收藏";
          await this.plugin.ensureRssFavoritesFolder();
          await this.plugin.persist();
        }));

    new Setting(containerEl)
      .setName("RSS 订阅同步文件")
      .setDesc("订阅地址保存在 Markdown 文件中，用于 Windows 和 iOS 同步。")
      .addText((text) => text
        .setValue(this.plugin.data.settings.rssFeedsPath)
        .onChange(async (value) => {
          this.plugin.data.settings.rssFeedsPath = value.trim() || "13_RSS订阅/订阅列表.md";
          await this.plugin.writeRssFeedsFile();
          await this.plugin.persist();
        }));

    new Setting(containerEl)
      .setName("日记文件夹")
      .setDesc("日记文件名按年、月、日命名；留空则保存在库根目录。")
      .addText((text) => text
        .setValue(this.plugin.data.settings.dailyNotesFolder)
        .onChange(async (value) => {
          this.plugin.data.settings.dailyNotesFolder = value.trim();
          await this.plugin.persist();
        }));
  }
}

export default class QingjianHomePlugin extends Plugin {
  data: HomeData = structuredClone(DEFAULT_DATA);
  vaultTasks: VaultTask[] = [];
  completedTasks: CompletedTask[] = [];
  private reminderTimer?: number;
  private taskScanTimer?: number;
  private rssSyncTimer?: number;
  private rssConfigTimer?: number;
  private rssSyncInFlight = false;
  private writingRssFeeds = false;
  private readingPositions: Record<string, ReadingPosition> = {};
  private readingPositionSaveTimer?: number;
  private readingPositionRestoreTimer?: number;

  async onload(): Promise<void> {
    const saved = (await this.loadData()) as Partial<HomeData> | null;
    this.data = {
      schemaVersion: saved?.schemaVersion ?? DEFAULT_DATA.schemaVersion,
      tasks: saved?.tasks ?? [],
      moments: saved?.moments ?? [],
      reminders: saved?.reminders ?? [],
      rssFeeds: (saved?.rssFeeds ?? []).map((feed) => ({
        ...feed,
        category: isRssCategory(feed.category) ? feed.category : inferRssCategory(feed.title, feed.url)
      })),
      rssArticles: [],
      dismissedRssLinks: saved?.dismissedRssLinks ?? [],
      selectedRssCategories: this.normalizeSelectedRssCategories(saved?.selectedRssCategories),
      settings: { ...DEFAULT_DATA.settings, ...(saved?.settings ?? {}) }
    };

    this.registerView(VIEW_TYPE, (leaf) => new QingjianHomeView(leaf, this));
    this.addRibbonIcon("home", "打开首页", () => void this.openHome());
    this.addCommand({ id: "open-home", name: "打开首页", callback: () => void this.openHome() });
    this.addSettingTab(new QingjianSettingTab(this.app, this));
    this.loadReadingPositions();

    this.registerDomEvent(this.app.workspace.containerEl, "scroll", (event) => {
      this.captureReadingPosition(event);
    }, true);
    this.registerEvent(this.app.workspace.on("file-open", (file) => {
      if (file instanceof TFile) this.scheduleReadingPositionRestore(file.path);
    }));
    this.registerEvent(this.app.workspace.on("active-leaf-change", (leaf) => {
      const view = leaf?.view;
      if (view instanceof MarkdownView && view.file) this.scheduleReadingPositionRestore(view.file.path);
    }));

    this.registerEvent(this.app.vault.on("create", (file) => {
      this.queueTaskScan();
      this.queueRssFeedSync(file);
    }));
    this.registerEvent(this.app.vault.on("modify", (file) => {
      this.queueTaskScan();
      this.queueRssFeedSync(file);
    }));
    this.registerEvent(this.app.vault.on("delete", () => this.queueTaskScan()));
    this.registerEvent(this.app.vault.on("rename", (file) => {
      this.queueTaskScan();
      this.queueRssFeedSync(file);
    }));

    this.app.workspace.onLayoutReady(() => {
      void this.initializeHome();
      const view = this.app.workspace.getActiveViewOfType(MarkdownView);
      if (view?.file) this.scheduleReadingPositionRestore(view.file.path);
    });
    this.reminderTimer = window.setInterval(() => void this.checkReminders(), 30_000);
    this.registerInterval(this.reminderTimer);
    this.rssConfigTimer = window.setInterval(() => void this.pollRssFeedsFromVault(), 5_000);
    this.registerInterval(this.rssConfigTimer);
  }

  onunload(): void {
    if (this.taskScanTimer !== undefined) window.clearTimeout(this.taskScanTimer);
    if (this.rssSyncTimer !== undefined) window.clearTimeout(this.rssSyncTimer);
    if (this.readingPositionSaveTimer !== undefined) window.clearTimeout(this.readingPositionSaveTimer);
    if (this.readingPositionRestoreTimer !== undefined) window.clearTimeout(this.readingPositionRestoreTimer);
    this.saveReadingPositions();
  }

  private get readingPositionsKey(): string {
    return `deck-home-reading-positions:${encodeURIComponent(this.app.vault.getName())}`;
  }

  private loadReadingPositions(): void {
    try {
      const saved = window.localStorage.getItem(this.readingPositionsKey);
      this.readingPositions = saved ? JSON.parse(saved) as Record<string, ReadingPosition> : {};
    } catch {
      this.readingPositions = {};
    }
  }

  private captureReadingPosition(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLElement) || !target.matches(".markdown-preview-view, .cm-scroller")) return;
    const leaf = this.app.workspace.getLeavesOfType("markdown").find((candidate) => {
      const view = candidate.view;
      return view instanceof MarkdownView && view.contentEl.contains(target);
    });
    const view = leaf?.view;
    if (!(view instanceof MarkdownView) || !view.file) return;
    this.readingPositions[view.file.path] = { top: target.scrollTop, updatedAt: Date.now() };
    this.queueReadingPositionsSave();
  }

  private scheduleReadingPositionRestore(path: string): void {
    if (this.readingPositionRestoreTimer !== undefined) window.clearTimeout(this.readingPositionRestoreTimer);
    this.readingPositionRestoreTimer = window.setTimeout(() => {
      this.readingPositionRestoreTimer = undefined;
      const position = this.readingPositions[path];
      if (!position) return;
      const leaf = this.app.workspace.getLeavesOfType("markdown").find((candidate) => {
        const view = candidate.view;
        return view instanceof MarkdownView && view.file?.path === path;
      });
      const view = leaf?.view;
      if (!(view instanceof MarkdownView)) return;
      const selector = view.getMode() === "preview" ? ".markdown-preview-view" : ".cm-scroller";
      view.contentEl.querySelector<HTMLElement>(selector)?.scrollTo({ top: position.top, behavior: "auto" });
    }, 120);
  }

  private queueReadingPositionsSave(): void {
    if (this.readingPositionSaveTimer !== undefined) window.clearTimeout(this.readingPositionSaveTimer);
    this.readingPositionSaveTimer = window.setTimeout(() => {
      this.readingPositionSaveTimer = undefined;
      this.saveReadingPositions();
    }, 300);
  }

  private saveReadingPositions(): void {
    const recent = Object.entries(this.readingPositions)
      .sort(([, left], [, right]) => right.updatedAt - left.updatedAt)
      .slice(0, 500);
    this.readingPositions = Object.fromEntries(recent);
    window.localStorage.setItem(this.readingPositionsKey, JSON.stringify(this.readingPositions));
  }

  async openHome(): Promise<void> {
    let leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE)[0];
    const alreadyOpen = Boolean(leaf);
    if (!leaf) {
      leaf = this.app.workspace.getLeaf(true);
      await leaf.setViewState({ type: VIEW_TYPE, active: true });
    }
    await this.app.workspace.revealLeaf(leaf);
    if (alreadyOpen && this.data.rssFeeds.length) void this.refreshAllRssFeeds(false);
  }

  async persist(): Promise<void> {
    await this.saveData({ ...this.data, rssArticles: [] });
    this.app.workspace.getLeavesOfType(VIEW_TYPE).forEach((leaf) => {
      const view = leaf.view;
      if (view instanceof QingjianHomeView) view.render();
    });
  }

  async addRssFeed(rawUrl: string): Promise<void> {
    let url: URL;
    try {
      url = new URL(rawUrl);
      if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("unsupported protocol");
    } catch {
      new Notice("请输入有效的 RSS 地址");
      return;
    }
    if (this.data.rssFeeds.some((feed) => feed.url === url.toString())) {
      new Notice("这个订阅源已经添加");
      return;
    }
    try {
      const parsed = await this.fetchRssFeed(url.toString());
      const title = parsed.title || url.hostname;
      const feed: RssFeed = {
        id: uid(),
        title,
        url: url.toString(),
        category: inferRssCategory(title, url.toString()),
        lastUpdatedAt: Date.now()
      };
      this.data.rssFeeds.unshift(feed);
      this.mergeRssArticles(feed, parsed.articles);
      await this.writeRssFeedsFile();
      await this.persist();
      new Notice(`已订阅 ${feed.title}`);
    } catch (error) {
      console.error("Deck homepage 读取 RSS 失败", error);
      new Notice("无法读取该订阅源，请检查地址");
    }
  }

  private normalizeSelectedRssCategories(saved: unknown): RssCategory[] {
    if (!Array.isArray(saved)) return [...DEFAULT_DATA.selectedRssCategories];
    const categories = [...new Set(saved.filter(isRssCategory))];
    const usedAllLegacyCategories = categories.length === LEGACY_RSS_CATEGORIES.length
      && LEGACY_RSS_CATEGORIES.every((category) => categories.includes(category));
    return usedAllLegacyCategories ? [...DEFAULT_DATA.selectedRssCategories] : categories;
  }

  openCuratedRssLibrary(): void {
    new CuratedRssModal(this.app, this).open();
  }

  async addCuratedRssSources(sourceIds: string[], rssHubBase: string): Promise<void> {
    const sources = CURATED_RSS_SOURCES.filter((source) => sourceIds.includes(source.id));
    let added = 0;
    const failed: string[] = [];
    for (const source of sources) {
      let rawUrl = source.url;
      if (source.rssHubPath) {
        try {
          const base = new URL(rssHubBase);
          if (base.protocol !== "http:" && base.protocol !== "https:") throw new Error("unsupported protocol");
          rawUrl = `${base.toString().replace(/\/$/, "")}${source.rssHubPath}`;
        } catch {
          failed.push(source.title);
          continue;
        }
      }
      if (!rawUrl || this.data.rssFeeds.some((feed) => feed.url === rawUrl)) continue;
      try {
        const parsed = await this.fetchRssFeed(rawUrl);
        const feed: RssFeed = {
          id: uid(),
          title: parsed.title || source.title,
          url: rawUrl,
          category: source.category,
          lastUpdatedAt: Date.now()
        };
        this.data.rssFeeds.unshift(feed);
        this.mergeRssArticles(feed, parsed.articles);
        added += 1;
      } catch (error) {
        console.error(`Deck homepage 读取内置 RSS 失败：${source.title}`, error);
        failed.push(source.title);
      }
    }
    if (added) {
      await this.writeRssFeedsFile();
      await this.persist();
    }
    if (failed.length) {
      new Notice(`已添加 ${added} 个；以下源不可用：${failed.join("、")}。X 热门请更换支持 X 接口的 RSSHub。`, 8000);
    } else {
      new Notice(`已添加 ${added} 个内置订阅源`);
    }
  }

  async removeRssFeed(feedId: string): Promise<void> {
    this.data.rssFeeds = this.data.rssFeeds.filter((feed) => feed.id !== feedId);
    this.data.rssArticles = this.data.rssArticles.filter((article) => article.feedId !== feedId);
    await this.writeRssFeedsFile();
    await this.persist();
  }

  async toggleRssCategory(category: RssCategory): Promise<void> {
    const selected = new Set(this.data.selectedRssCategories);
    if (selected.has(category)) selected.delete(category);
    else selected.add(category);
    this.data.selectedRssCategories = RSS_CATEGORIES
      .map(({ id }) => id)
      .filter((id) => selected.has(id));
    await this.persist();
  }

  openRssCategoryManager(): void {
    new RssCategoryModal(this.app, this).open();
  }

  async updateRssFeedCategory(feedId: string, category: RssCategory): Promise<void> {
    const feed = this.data.rssFeeds.find((entry) => entry.id === feedId);
    if (!feed || feed.category === category) return;
    feed.category = category;
    await this.writeRssFeedsFile();
    await this.persist();
  }

  openRssFeed(feed: RssFeed): void {
    new RssFeedModal(this.app, this, feed).open();
  }

  async refreshRssFeed(feedId: string, notify = true): Promise<void> {
    const feed = this.data.rssFeeds.find((entry) => entry.id === feedId);
    if (!feed) return;
    try {
      const parsed = await this.fetchRssFeed(feed.url);
      feed.title = parsed.title || feed.title;
      feed.lastUpdatedAt = Date.now();
      this.mergeRssArticles(feed, parsed.articles);
      await this.writeRssFeedsFile();
      await this.persist();
      if (notify) new Notice(`已刷新 ${feed.title}`);
    } catch (error) {
      console.error(`Deck homepage 刷新 RSS 失败：${feed.url}`, error);
      if (notify) new Notice("刷新失败，请稍后重试");
    }
  }

  async refreshAllRssFeeds(notify = true): Promise<void> {
    let success = 0;
    for (const feed of this.data.rssFeeds) {
      try {
        const parsed = await this.fetchRssFeed(feed.url);
        feed.title = parsed.title || feed.title;
        feed.lastUpdatedAt = Date.now();
        this.mergeRssArticles(feed, parsed.articles);
        success += 1;
      } catch (error) {
        console.error(`Deck homepage 刷新 RSS 失败：${feed.url}`, error);
      }
    }
    await this.persist();
    if (notify) new Notice(success === this.data.rssFeeds.length ? "RSS 已刷新" : `已刷新 ${success}/${this.data.rssFeeds.length} 个订阅源`);
  }

  async toggleRssRead(article: RssArticle): Promise<void> {
    article.read = !article.read;
    await this.persist();
  }

  async dismissRssArticle(article: RssArticle): Promise<void> {
    if (!this.data.dismissedRssLinks.includes(article.link)) this.data.dismissedRssLinks.push(article.link);
    this.data.rssArticles = this.data.rssArticles.filter((entry) => entry.id !== article.id);
    await this.persist();
  }

  async openRssArticle(article: RssArticle, onSaved?: () => void): Promise<void> {
    article.read = true;
    new RssReaderModal(this.app, this, article, onSaved).open();
    this.refreshViews();
  }

  async getRssArticleContent(article: RssArticle): Promise<string> {
    if (article.content?.trim()) return article.content;
    try {
      const extracted = await this.extractQualityContent(article.link);
      article.content = extracted.content;
      return article.content;
    } catch (error) {
      console.warn("Deck homepage 无法读取 RSS 完整正文，改用订阅内容", error);
      return `> 完整正文暂时无法提取，可点击“打开原文”阅读。\n\n${article.summary || "该订阅源没有提供文章摘要。"}`;
    }
  }

  async saveRssArticle(article: RssArticle): Promise<void> {
    if (article.saved) return;
    const content = await this.getRssArticleContent(article);
    const folder = normalizePath(this.data.settings.rssFavoritesFolder.trim() || "12_RSS收藏");
    const safeTitle = article.title.replace(/[\\/:*?"<>|]/g, "-").trim() || "RSS文章";
    let path = this.asMarkdownPath(`${folder}/${dateKey(new Date(article.publishedAt))}-${safeTitle}`);
    if (this.app.vault.getAbstractFileByPath(path)) path = this.asMarkdownPath(`${folder}/${dateKey(new Date())}-${safeTitle}-${Date.now()}`);
    const file = await this.getOrCreateFile(path, `# ${article.title}\n\n${content}\n`);
    article.saved = true;
    article.read = true;
    if (!this.data.dismissedRssLinks.includes(article.link)) this.data.dismissedRssLinks.push(article.link);
    this.data.rssArticles = this.data.rssArticles.filter((entry) => entry.id !== article.id);
    await this.persist();
    new Notice(`已收藏到 ${path}`);
    await this.app.workspace.getLeaf(false).openFile(file);
  }

  async ensureRssFavoritesFolder(): Promise<void> {
    const folder = normalizePath(this.data.settings.rssFavoritesFolder.trim() || "12_RSS收藏");
    let current = "";
    for (const part of folder.split("/").filter(Boolean)) {
      current = current ? `${current}/${part}` : part;
      if (!this.app.vault.getAbstractFileByPath(current)) await this.app.vault.createFolder(current);
    }
  }

  async writeRssFeedsFile(): Promise<void> {
    const path = this.asMarkdownPath(this.data.settings.rssFeedsPath || "13_RSS订阅/订阅列表.md");
    const lines = [
      "# RSS订阅",
      "",
      "> 此文件由 Deck homepage 管理，用于在 Windows 与 iOS 之间同步订阅地址。",
      "",
      ...this.data.rssFeeds.map((feed) => {
        const label = feed.title.replace(/[[\]]/g, "").trim() || feed.url;
        const metadata = encodeURIComponent(JSON.stringify({
          id: feed.id,
          title: feed.title,
          url: feed.url,
          category: feed.category
        }));
        return `- [${label}](${feed.url}) <!-- qj-rss-feed:${metadata} -->`;
      }),
      ""
    ];
    const content = lines.join("\n");
    this.writingRssFeeds = true;
    try {
      const file = await this.getOrCreateFile(path, content);
      if (await this.app.vault.read(file) !== content) await this.app.vault.modify(file, content);
    } finally {
      this.writingRssFeeds = false;
    }
  }

  private async syncRssFeedsFromVault(refreshAfter = true): Promise<void> {
    if (this.writingRssFeeds) return;
    const path = this.asMarkdownPath(this.data.settings.rssFeedsPath || "13_RSS订阅/订阅列表.md");
    const file = this.app.vault.getAbstractFileByPath(path);
    if (!(file instanceof TFile)) {
      if (this.data.rssFeeds.length) await this.writeRssFeedsFile();
      return;
    }
    const content = await this.app.vault.read(file);
    const parsed: RssFeed[] = [];
    for (const match of content.matchAll(/<!--\s*qj-rss-feed:([^\s]+)\s*-->/g)) {
      try {
        const value = JSON.parse(decodeURIComponent(match[1])) as Partial<RssFeed>;
        if (!value.id || !value.url || !value.title) continue;
        const url = new URL(value.url);
        if (url.protocol !== "http:" && url.protocol !== "https:") continue;
        parsed.push({
          id: value.id,
          title: value.title,
          url: url.toString(),
          category: isRssCategory(value.category) ? value.category : inferRssCategory(value.title, url.toString())
        });
      } catch {
        // Ignore malformed lines and keep reading the remaining subscriptions.
      }
    }
    const before = JSON.stringify(this.data.rssFeeds.map(({ id, title, url, category }) => ({ id, title, url, category })));
    const after = JSON.stringify(parsed);
    if (before === after) return;
    this.data.rssFeeds = parsed;
    const feedIds = new Set(parsed.map((feed) => feed.id));
    this.data.rssArticles = this.data.rssArticles.filter((article) => feedIds.has(article.feedId));
    await this.saveData(this.data);
    if (refreshAfter && parsed.length) await this.refreshAllRssFeeds(false);
    else this.refreshViews();
  }

  private queueRssFeedSync(file: TAbstractFile): void {
    if (this.writingRssFeeds) return;
    const path = this.asMarkdownPath(this.data.settings.rssFeedsPath || "13_RSS订阅/订阅列表.md");
    if (file.path !== path) return;
    if (this.rssSyncTimer !== undefined) window.clearTimeout(this.rssSyncTimer);
    this.rssSyncTimer = window.setTimeout(() => void this.pollRssFeedsFromVault(), 400);
  }

  private async pollRssFeedsFromVault(): Promise<void> {
    if (this.rssSyncInFlight) return;
    this.rssSyncInFlight = true;
    try {
      await this.syncRssFeedsFromVault();
    } finally {
      this.rssSyncInFlight = false;
    }
  }

  private async fetchRssFeed(url: string): Promise<{ title: string; articles: Array<Omit<RssArticle, "id" | "feedId" | "feedTitle" | "read" | "saved">> }> {
    const source = await this.requestSource(url, "application/rss+xml, application/atom+xml, application/xml, text/xml, */*");
    const document = new DOMParser().parseFromString(source, "application/xml");
    if (document.querySelector("parsererror")) throw new Error("invalid feed xml");
    const channel = document.querySelector("channel");
    const feedTitle = (channel?.querySelector("title")?.textContent || document.querySelector("feed > title")?.textContent || "").trim();
    const nodes = Array.from(document.querySelectorAll("item, entry"));
    const articles = nodes.map((node) => {
      const title = (node.querySelector("title")?.textContent || "未命名文章").trim();
      const atomLink = Array.from(node.querySelectorAll("link")).find((link) => !link.getAttribute("rel") || link.getAttribute("rel") === "alternate");
      const rawLink = (atomLink?.getAttribute("href") || node.querySelector("link")?.textContent || node.querySelector("guid")?.textContent || "").trim();
      let link = "";
      try {
        link = new URL(rawLink, url).toString();
      } catch {
        link = "";
      }
      const dateText = node.querySelector("pubDate, published, updated, date")?.textContent?.trim() || "";
      const parsedDate = Date.parse(dateText);
      const rawSummary = node.getElementsByTagName("content:encoded")[0]?.textContent
        || node.querySelector("content, description, summary")?.textContent
        || "";
      const html = new DOMParser().parseFromString(rawSummary, "text/html");
      const summary = (html.body.textContent || "").replace(/\s+/g, " ").trim().slice(0, 240);
      return { title, link, publishedAt: Number.isNaN(parsedDate) ? Date.now() : parsedDate, summary };
    }).filter((article) => article.link);
    if (!nodes.length) throw new Error("feed has no articles");
    return { title: feedTitle, articles };
  }

  private mergeRssArticles(
    feed: RssFeed,
    incoming: Array<Omit<RssArticle, "id" | "feedId" | "feedTitle" | "read" | "saved">>
  ): void {
    incoming.forEach((entry) => {
      if (this.data.dismissedRssLinks.includes(entry.link)) return;
      const existing = this.data.rssArticles.find((article) => article.link === entry.link);
      if (existing) {
        existing.title = entry.title;
        existing.summary = entry.summary;
        existing.feedTitle = feed.title;
        if (entry.publishedAt) existing.publishedAt = entry.publishedAt;
        return;
      }
      this.data.rssArticles.push({
        ...entry,
        id: uid(),
        feedId: feed.id,
        feedTitle: feed.title,
        read: false,
        saved: false
      });
    });
    this.data.rssArticles = this.data.rssArticles
      .sort((a, b) => b.publishedAt - a.publishedAt)
      .slice(0, 120);
  }

  private async requestSource(url: string, accept: string): Promise<string> {
    const attempts: Array<Record<string, string>> = [
      {
        Accept: accept,
        "Cache-Control": "no-cache",
        "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1"
      },
      { Accept: accept },
      {}
    ];
    let lastError: unknown;
    for (const headers of attempts) {
      try {
        const response = await requestUrl({ url, method: "GET", headers });
        if (response.status >= 400 || !response.text.trim()) throw new Error(`HTTP ${response.status}`);
        return response.text;
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError instanceof Error ? lastError : new Error("无法访问源站");
  }

  async addTask(text: string, priority: Priority): Promise<void> {
    const path = this.asMarkdownPath(this.data.settings.taskInboxPath);
    const file = await this.getOrCreateFile(path, "# 待办收集\n");
    const createdDate = dateKey(new Date());
    await this.app.vault.append(file, `\n- [ ] ${text.replace(/\n/g, " ")}（创建：${createdDate}） <!-- qj:${priority} created:${createdDate} -->`);
    await this.scanVaultTasks();
  }

  async updateTask(task: VaultTask, changes: { priority?: Priority }): Promise<void> {
    await this.changeTaskLine(task, (line) => {
      let next = line;
      if (changes.priority) {
        next = next.replace(/\s*<!--\s*qj:(?:urgent|later)(?:\s+created:\d{4}-\d{2}-\d{2})?\s*-->\s*$/, "");
        next += ` <!-- qj:${changes.priority} created:${task.createdDate} -->`;
      }
      return next;
    });
  }

  async completeTask(task: VaultTask): Promise<void> {
    const completedDate = dateKey(new Date());
    const path = this.asMarkdownPath(this.data.settings.completedTasksPath);
    const file = await this.getOrCreateFile(path, "# 已完成待办\n");
    await this.app.vault.append(
      file,
      `\n- [x] ${task.text.replace(/\n/g, " ")}（创建：${task.createdDate}；完成：${completedDate}）`
    );
    await this.changeTaskLine(task, () => null);
    new Notice(`已归档到 ${path}`);
  }

  async deleteTask(task: VaultTask): Promise<void> {
    await this.changeTaskLine(task, () => null);
  }

  async openTaskSource(task: VaultTask): Promise<void> {
    const file = this.app.vault.getAbstractFileByPath(task.path);
    if (!(file instanceof TFile)) return;
    const leaf = this.app.workspace.getLeaf(false);
    await leaf.openFile(file, { eState: { line: task.lineNumber } });
  }

  async archiveMoment(moment: Moment): Promise<void> {
    const created = new Date(moment.createdAt);
    const date = dateKey(created);
    const time = created.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false });
    const title = moment.title?.trim() || "瞬间";
    const target = normalizePath((moment.targetPath || this.data.settings.defaultArchivePath).trim());
    let path: string;
    if (target.toLowerCase().endsWith(".md")) {
      path = this.asMarkdownPath(target);
      const file = await this.getOrCreateFile(path, "# 每日瞬间\n");
      await this.app.vault.append(file, `\n## ${date} ${time} · ${title}\n\n${moment.text.trim()}\n`);
    } else {
      const safeTitle = title.replace(/[\\/:*?"<>|]/g, "-").trim() || "瞬间";
      path = this.asMarkdownPath(`${target}/${date}-${safeTitle}`);
      const existing = this.app.vault.getAbstractFileByPath(path);
      if (existing instanceof TFile) {
        await this.app.vault.append(existing, `\n\n---\n\n创建时间：${date} ${time}\n\n${moment.text.trim()}\n`);
      } else {
        await this.getOrCreateFile(path, `# ${title}\n\n创建时间：${date} ${time}\n\n${moment.text.trim()}\n`);
      }
    }
    this.data.moments = this.data.moments.filter((entry) => entry.id !== moment.id);
    await this.persist();
    new Notice(`已归档到 ${path}`);
  }

  async saveMomentImages(files: File[]): Promise<string[]> {
    const now = new Date();
    const folder = normalizePath(`_assets/每日瞬间/${dateKey(now)}`);
    let current = "";
    for (const part of folder.split("/")) {
      current = current ? `${current}/${part}` : part;
      if (!this.app.vault.getAbstractFileByPath(current)) await this.app.vault.createFolder(current);
    }
    const links: string[] = [];
    for (const [index, file] of files.entries()) {
      const safeName = file.name.replace(/[\\/:*?"<>|]/g, "-").trim() || `图片-${index + 1}`;
      const dot = safeName.lastIndexOf(".");
      const base = dot > 0 ? safeName.slice(0, dot) : safeName;
      const originalExtension = dot > 0 ? safeName.slice(dot) : ".jpg";
      const compressed = await this.compressMomentImage(file, originalExtension);
      const stamp = `${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}${String(now.getSeconds()).padStart(2, "0")}`;
      let path = normalizePath(`${folder}/${stamp}-${base}${compressed.extension}`);
      let suffix = 2;
      while (this.app.vault.getAbstractFileByPath(path)) {
        path = normalizePath(`${folder}/${stamp}-${base}-${suffix}${compressed.extension}`);
        suffix += 1;
      }
      await this.app.vault.createBinary(path, compressed.data);
      links.push(`![[${path}]]`);
    }
    return links;
  }

  private async compressMomentImage(file: File, originalExtension: string): Promise<{ data: ArrayBuffer; extension: string }> {
    const original = await file.arrayBuffer();
    if (!file.type.startsWith("image/")) return { data: original, extension: originalExtension };
    const objectUrl = URL.createObjectURL(file);
    try {
      const image = await new Promise<HTMLImageElement>((resolve, reject) => {
        const element = new Image();
        element.onload = () => resolve(element);
        element.onerror = () => reject(new Error("无法读取图片"));
        element.src = objectUrl;
      });
      const scale = Math.min(1, 2560 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = createEl("canvas");
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext("2d");
      if (!context) return { data: original, extension: originalExtension };
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const targetSize = file.size * 0.4;
      let best: Blob | null = null;
      for (const quality of [0.92, 0.88, 0.84, 0.8, 0.76, 0.72]) {
        const candidate = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
        if (!candidate || candidate.size >= file.size) continue;
        if (!best || Math.abs(candidate.size - targetSize) < Math.abs(best.size - targetSize)) best = candidate;
      }
      if (!best) return { data: original, extension: originalExtension };
      return { data: await best.arrayBuffer(), extension: ".jpg" };
    } catch {
      return { data: original, extension: originalExtension };
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  async extractQualityContent(rawUrl: string): Promise<{ title: string; content: string }> {
    const url = new URL(rawUrl);
    if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("不支持的链接协议");
    const source = await this.requestSource(url.toString(), "text/html, application/xhtml+xml, */*");
    const document = new DOMParser().parseFromString(source, "text/html");
    document.querySelectorAll("script, style, noscript, nav, footer, header, form, button, svg, iframe")
      .forEach((element) => element.remove());
    document.querySelectorAll("a[href]").forEach((link) => {
      const href = link.getAttribute("href");
      if (!href) return;
      try {
        link.setAttribute("href", new URL(href, url).toString());
      } catch {
        link.removeAttribute("href");
      }
    });
    const article = document.querySelector("article, main, [role='main'], .post-content, .entry-content, .article-content") || document.body;
    if (!article) throw new Error("网页没有可提取内容");
    const extractedImages: Array<{ token: string; markdown: string }> = [];
    article.querySelectorAll("img").forEach((image, index) => {
      const srcset = image.getAttribute("data-srcset") || image.getAttribute("srcset")
        || image.closest("picture")?.querySelector("source[data-srcset], source[srcset]")?.getAttribute("data-srcset")
        || image.closest("picture")?.querySelector("source[srcset]")?.getAttribute("srcset");
      const srcsetSource = srcset?.split(",").map((candidate) => candidate.trim().split(/\s+/)[0]).filter(Boolean).pop();
      const source = image.getAttribute("data-original")
        || image.getAttribute("data-lazy-src")
        || image.getAttribute("data-src")
        || srcsetSource
        || image.getAttribute("src");
      if (!source || /^(data|blob):/i.test(source)) {
        image.remove();
        return;
      }
      try {
        const absoluteSource = new URL(source, url).toString();
        const alt = (image.getAttribute("alt") || image.getAttribute("title") || "图片")
          .replace(/[\\[\]]/g, "").trim() || "图片";
        const token = `QJEXTRACTEDIMAGE${index}TOKEN`;
        extractedImages.push({ token, markdown: `![${alt}](<${absoluteSource}>)` });
        image.replaceWith(document.createTextNode(`\n\n${token}\n\n`));
      } catch {
        image.remove();
      }
    });
    const title = document.querySelector("meta[property='og:title']")?.getAttribute("content")?.trim()
      || document.title.trim()
      || "未命名内容";
    let markdown = htmlToMarkdown(article as HTMLElement);
    extractedImages.forEach(({ token, markdown: imageMarkdown }) => {
      markdown = markdown.split(token).join(imageMarkdown);
    });
    markdown = markdown.replace(/\n{3,}/g, "\n\n").trim();
    if (!markdown) throw new Error("网页正文为空");
    return {
      title,
      content: `> 来源：[${url.hostname}](${url.toString()})\n\n${markdown}`
    };
  }

  async saveQualityContent(rawTitle: string, content: string): Promise<void> {
    const now = new Date();
    const title = rawTitle || `优质内容-${dateKey(now)}`;
    const safeTitle = title.replace(/[\\/:*?"<>|]/g, "-").trim() || `优质内容-${dateKey(now)}`;
    const folder = normalizePath(this.data.settings.qualityContentFolder.trim() || "11_优质内容收集");
    let path = this.asMarkdownPath(`${folder}/${safeTitle}`);
    if (this.app.vault.getAbstractFileByPath(path)) {
      const time = `${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}${String(now.getSeconds()).padStart(2, "0")}`;
      path = this.asMarkdownPath(`${folder}/${safeTitle}-${time}`);
    }
    const file = await this.getOrCreateFile(path, `# ${title}\n\n${content}\n`);
    new Notice(`已保存到 ${path}`);
    await this.app.workspace.getLeaf(false).openFile(file);
  }

  async openDailyNote(date: Date): Promise<void> {
    const folder = this.data.settings.dailyNotesFolder.trim();
    const path = this.asMarkdownPath(folder ? `${folder}/${dateKey(date)}` : dateKey(date));
    const file = await this.getOrCreateFile(path, `# ${dateKey(date)}\n\n`);
    await this.app.workspace.getLeaf(false).openFile(file);
  }

  async createQuickNote(): Promise<void> {
    const now = new Date();
    const stamp = `${dateKey(now)}-${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}${String(now.getSeconds()).padStart(2, "0")}`;
    const file = await this.getOrCreateFile(`未命名-${stamp}.md`, "");
    await this.app.workspace.getLeaf(false).openFile(file);
  }

  private async checkReminders(): Promise<void> {
    const now = Date.now();
    let changed = false;
    for (const reminder of this.data.reminders) {
      if (reminder.completed || reminder.dueAt > now) continue;
      if (reminder.lastNotifiedAt && (reminder.repeat === "none" || now - reminder.lastNotifiedAt < 60_000)) continue;
      new Notice(`提醒：${reminder.text}`, 10_000);
      reminder.lastNotifiedAt = now;
      changed = true;
      if (reminder.repeat !== "none") {
        const step = reminder.repeat === "daily" ? 86_400_000 : 604_800_000;
        while (reminder.dueAt <= now) reminder.dueAt += step;
        reminder.lastNotifiedAt = undefined;
      }
    }
    if (changed) await this.persist();
  }

  private async initializeHome(): Promise<void> {
    await this.ensureRssFavoritesFolder();
    await this.syncRssFeedsFromVault(false);
    if (this.data.rssFeeds.length) await this.refreshAllRssFeeds(false);
    await this.migrateLegacyTasks();
    await this.scanVaultTasks();
    if (this.data.settings.openOnStartup) await this.openHome();
    await this.checkReminders();
  }

  private queueTaskScan(): void {
    if (this.taskScanTimer !== undefined) window.clearTimeout(this.taskScanTimer);
    this.taskScanTimer = window.setTimeout(() => void this.scanVaultTasks(), 500);
  }

  private async scanVaultTasks(): Promise<void> {
    const found: VaultTask[] = [];
    const completed: CompletedTask[] = [];
    const completedPath = this.asMarkdownPath(this.data.settings.completedTasksPath);
    for (const file of this.app.vault.getMarkdownFiles()) {
      const content = await this.app.vault.cachedRead(file);
      if (file.path === completedPath) {
        content.split("\n").forEach((rawLine) => {
          const match = rawLine.match(/^\s*[-*+]\s+\[[xX]\]\s+(.+?)（创建：(\d{4}-\d{2}-\d{2})；完成：(\d{4}-\d{2}-\d{2})）\s*$/);
          if (match) completed.push({ text: match[1].trim(), createdDate: match[2], completedDate: match[3] });
        });
        continue;
      }
      let insideCodeFence = false;
      content.split("\n").forEach((rawLine, lineNumber) => {
        if (/^\s*(```|~~~)/.test(rawLine)) {
          insideCodeFence = !insideCodeFence;
          return;
        }
        if (insideCodeFence) return;
        const match = rawLine.match(/^\s*[-*+]\s+\[([ xX])\]\s+(.+)$/);
        if (!match) return;
        if (match[1].toLowerCase() === "x") return;
        const metadata = rawLine.match(/<!--\s*qj:(urgent|later)(?:\s+created:(\d{4}-\d{2}-\d{2}))?\s*-->/);
        const priority: Priority = metadata?.[1] === "urgent" ? "urgent" : "later";
        const withoutMetadata = match[2].replace(/\s*<!--\s*qj:(?:urgent|later)(?:\s+created:\d{4}-\d{2}-\d{2})?\s*-->\s*$/, "").trim();
        const visibleDate = withoutMetadata.match(/（创建：(\d{4}-\d{2}-\d{2})）\s*$/);
        const createdDate = metadata?.[2] || visibleDate?.[1] || dateKey(new Date(file.stat.ctime));
        const text = withoutMetadata.replace(/\s*（创建：\d{4}-\d{2}-\d{2}）\s*$/, "").trim();
        found.push({
          id: `${file.path}:${lineNumber}`,
          text,
          priority,
          completed: false,
          path: file.path,
          lineNumber,
          rawLine,
          createdDate
        });
      });
    }
    this.vaultTasks = found.sort((a, b) => {
      if (a.priority !== b.priority) return a.priority === "urgent" ? -1 : 1;
      return a.path.localeCompare(b.path, "zh-CN");
    });
    this.completedTasks = completed.sort((a, b) => b.completedDate.localeCompare(a.completedDate));
    this.refreshViews();
  }

  private async migrateLegacyTasks(): Promise<void> {
    if (!this.data.tasks.length) return;
    const path = this.asMarkdownPath(this.data.settings.taskInboxPath);
    const file = await this.getOrCreateFile(path, "# 待办收集\n");
    const lines = this.data.tasks.map((task) => {
      const createdDate = dateKey(new Date(task.createdAt));
      return `- [${task.completed ? "x" : " "}] ${task.text.replace(/\n/g, " ")}（创建：${createdDate}） <!-- qj:${task.priority} created:${createdDate} -->`;
    });
    await this.app.vault.append(file, `\n${lines.join("\n")}\n`);
    this.data.tasks = [];
    await this.saveData(this.data);
  }

  private async changeTaskLine(task: VaultTask, transform: (line: string) => string | null): Promise<void> {
    const file = this.app.vault.getAbstractFileByPath(task.path);
    if (!(file instanceof TFile)) {
      new Notice("找不到待办的来源笔记");
      return;
    }
    const content = await this.app.vault.read(file);
    const lines = content.split("\n");
    let index = task.lineNumber;
    if (lines[index] !== task.rawLine) index = lines.indexOf(task.rawLine);
    if (index < 0) {
      new Notice("来源内容已变化，请稍后重试");
      await this.scanVaultTasks();
      return;
    }
    const next = transform(lines[index]);
    if (next === null) lines.splice(index, 1);
    else lines[index] = next;
    await this.app.vault.modify(file, lines.join("\n"));
    await this.scanVaultTasks();
  }

  private refreshViews(): void {
    this.app.workspace.getLeavesOfType(VIEW_TYPE).forEach((leaf) => {
      const view = leaf.view;
      if (view instanceof QingjianHomeView) view.render();
    });
  }

  private asMarkdownPath(path: string): string {
    const trimmed = path.trim().replace(/^\/+/, "");
    return normalizePath(trimmed.toLowerCase().endsWith(".md") ? trimmed : `${trimmed}.md`);
  }

  private async getOrCreateFile(path: string, initialContent: string): Promise<TFile> {
    const existing = this.app.vault.getAbstractFileByPath(path);
    if (existing instanceof TFile) return existing;
    const parts = path.split("/");
    if (parts.length > 1) {
      let current = "";
      for (const folder of parts.slice(0, -1)) {
        current = current ? `${current}/${folder}` : folder;
        if (!this.app.vault.getAbstractFileByPath(current)) await this.app.vault.createFolder(current);
      }
    }
    return this.app.vault.create(path, initialContent);
  }
}
