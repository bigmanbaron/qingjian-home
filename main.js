var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// main.ts
var main_exports = {};
__export(main_exports, {
  default: () => QingjianHomePlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian = require("obsidian");
function reportAsyncError(error) {
  console.error("Deck homepage operation failed", error);
  new import_obsidian.Notice("\u64CD\u4F5C\u672A\u5B8C\u6210\uFF0C\u8BF7\u91CD\u8BD5\u3002\u8BE6\u60C5\u8BF7\u67E5\u770B\u5F00\u53D1\u8005\u63A7\u5236\u53F0\u3002");
}
function asyncEvent(handler) {
  return (event) => {
    void handler(event).catch(reportAsyncError);
  };
}
var VIEW_TYPE = "qingjian-home-view";
var FOCUS_LIMIT = 3;
var MODULES = [
  ["focus", "\u4ECA\u65E5\u91CD\u70B9"],
  ["pins", "\u5E38\u7528\u7B14\u8BB0"],
  ["tasks", "\u5F85\u529E\u6E05\u5355"],
  ["team", "\u56E2\u961F\u52A8\u6001"],
  ["moments", "\u6BCF\u65E5\u77AC\u95F4"],
  ["reminders", "\u5B9A\u65F6\u63D0\u9192"],
  ["quick", "\u5FEB\u6377\u5165\u53E3"],
  ["quality", "\u4F18\u8D28\u5185\u5BB9\u6536\u96C6"],
  ["recent", "\u6700\u8FD1\u7B14\u8BB0"]
];
var MODULE_IDS = MODULES.map(([id]) => id);
var DUE_MARKER = /\s*<!--\s*deck-due:(\d{4}-\d{2}-\d{2})\s*-->\s*$/;
var TASK_META = /\s*<!--\s*qj:(?:urgent|later)(?:\s+created:\d{4}-\d{2}-\d{2})?\s*-->\s*$/;
function validDateKey(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = /* @__PURE__ */ new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(12, 0, 0, 0);
  return year >= 1e3 && dateKey(date) === value;
}
function getDueDate(line) {
  var _a;
  const value = (_a = line.replace(FOCUS_MARKER, "").replace(TASK_META, "").match(DUE_MARKER)) == null ? void 0 : _a[1];
  return validDateKey(value) ? value : void 0;
}
function setDueMarker(line, due) {
  var _a, _b, _c, _d;
  const ending = line.endsWith("\r") ? "\r" : "";
  let raw = ending ? line.slice(0, -1) : line;
  const focus = (_b = (_a = raw.match(FOCUS_MARKER)) == null ? void 0 : _a[0]) != null ? _b : "";
  raw = raw.replace(FOCUS_MARKER, "");
  const meta = (_d = (_c = raw.match(TASK_META)) == null ? void 0 : _c[0]) != null ? _d : "";
  raw = raw.replace(TASK_META, "").replace(DUE_MARKER, "");
  return raw + (due ? ` <!-- deck-due:${due} -->` : "") + meta + focus + ending;
}
function moduleOrder(value) {
  const ids = Array.isArray(value) ? value.filter((v) => MODULE_IDS.includes(v)) : [];
  return [.../* @__PURE__ */ new Set([...ids, ...MODULE_IDS])];
}
function moduleSelection(value) {
  return Array.isArray(value) ? [...new Set(value.filter((v) => MODULE_IDS.includes(v)))] : [];
}
function weekEnd(now) {
  const end = new Date(now);
  end.setDate(end.getDate() + (7 - end.getDay()) % 7);
  return dateKey(end);
}
var FOCUS_MARKER = /\s*<!--\s*deck-focus:(\d{4}-\d{2}-\d{2})\s*-->\s*$/;
var DEFAULT_DATA = {
  schemaVersion: 1,
  tasks: [],
  moments: [],
  reminders: [],
  pinnedPaths: [],
  settings: {
    openOnStartup: true,
    defaultArchivePath: "\u6BCF\u65E5\u77AC\u95F4.md",
    dailyNotesFolder: "\u65E5\u8BB0",
    taskInboxPath: "\u5F85\u529E\u6536\u96C6.md",
    completedTasksPath: "10_\u5DF2\u5B8C\u6210\u5F85\u529E/\u5DF2\u5B8C\u6210\u5F85\u529E.md",
    qualityContentFolder: "11_\u4F18\u8D28\u5185\u5BB9\u6536\u96C6",
    moduleOrder: [...MODULE_IDS],
    hiddenModules: [],
    collapsedModules: [],
    compact: true,
    teamFolders: []
  }
};
function uid() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
function displayTime(timestamp) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(timestamp);
}
function toDateTimeLocal(date) {
  const offset = date.getTimezoneOffset() * 6e4;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}
var NotePicker = class extends import_obsidian.FuzzySuggestModal {
  constructor(app, onChoose, placeholder = "\u9009\u62E9\u5F52\u6863\u7B14\u8BB0\u2026", filter = () => true) {
    super(app);
    this.onChoose = onChoose;
    this.filter = filter;
    this.setPlaceholder(placeholder);
  }
  getItems() {
    return this.app.vault.getAllLoadedFiles().filter((file) => file.path && file.path !== "/" && this.filter(file) && (file instanceof import_obsidian.TFolder || file instanceof import_obsidian.TFile && file.extension === "md")).sort((a, b) => {
      if (a instanceof import_obsidian.TFolder && b instanceof import_obsidian.TFile) return -1;
      if (a instanceof import_obsidian.TFile && b instanceof import_obsidian.TFolder) return 1;
      return a.path.localeCompare(b.path, "zh-CN");
    });
  }
  getItemText(file) {
    return `${file instanceof import_obsidian.TFolder ? "\u6587\u4EF6\u5939" : "\u7B14\u8BB0"} \xB7 ${file.path}`;
  }
  onChooseItem(file) {
    this.onChoose(file);
  }
};
var FocusPicker = class extends import_obsidian.FuzzySuggestModal {
  constructor(app, tasks, choose) {
    super(app);
    this.tasks = tasks;
    this.choose = choose;
    this.setPlaceholder("\u9009\u62E9\u4ECA\u5929\u8981\u505A\u7684\u5F85\u529E\u2026");
  }
  getItems() {
    return this.tasks;
  }
  getItemText(task) {
    return `${task.priority === "urgent" ? "\u6025" : "\u7F13"} \xB7 ${task.text} \xB7 ${task.path}`;
  }
  onChooseItem(task) {
    this.choose(task);
  }
};
var DueDateModal = class extends import_obsidian.Modal {
  constructor(app, task, save) {
    super(app);
    this.task = task;
    this.save = save;
  }
  onOpen() {
    var _a;
    const { contentEl } = this;
    contentEl.empty();
    this.setTitle("\u5F85\u529E\u622A\u6B62\u65E5\u671F");
    contentEl.createEl("p", { text: this.task.text });
    const input = contentEl.createEl("input", { type: "date", attr: { "aria-label": "\u622A\u6B62\u65E5\u671F" } });
    input.value = (_a = this.task.dueDate) != null ? _a : "";
    const buttons = contentEl.createDiv({ cls: "qj-inline-actions" });
    const clear = buttons.createEl("button", { text: "\u6E05\u9664\u622A\u6B62\u65E5" });
    const apply = buttons.createEl("button", { text: "\u4FDD\u5B58", cls: "mod-cta" });
    const commit = async (due) => {
      if (due !== null && !validDateKey(due)) {
        new import_obsidian.Notice("\u8BF7\u9009\u62E9\u6709\u6548\u65E5\u671F");
        return;
      }
      clear.disabled = true;
      apply.disabled = true;
      try {
        await this.save(due);
        this.close();
      } finally {
        clear.disabled = false;
        apply.disabled = false;
      }
    };
    clear.addEventListener("click", asyncEvent(async () => commit(null)));
    apply.addEventListener("click", asyncEvent(async () => commit(input.value || null)));
  }
  onClose() {
    this.contentEl.empty();
  }
};
var QingjianHomeView = class extends import_obsidian.ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.taskFilter = "all";
    this.editLayout = false;
    this.showAllTeam = false;
    this.layoutBusy = false;
    this.showCompletedTasks = false;
    this.showAllRecent = false;
    this.drafts = /* @__PURE__ */ new Map();
    this.plugin = plugin;
  }
  getViewType() {
    return VIEW_TYPE;
  }
  getDisplayText() {
    return "Deck homepage";
  }
  getIcon() {
    return "home";
  }
  async onOpen() {
    this.render();
  }
  render() {
    const root = this.containerEl.children[1];
    root.empty();
    root.addClass("qingjian-home");
    this.renderHeader(root);
    root.toggleClass("qj-compact", this.plugin.data.settings.compact);
    if (this.editLayout) this.renderLayoutEditor(root);
    const grid = root.createDiv({ cls: "qj-grid qj-module-grid" });
    const settings = this.plugin.data.settings;
    const renderers = {
      focus: (p) => this.renderFocus(p),
      pins: (p) => this.renderPins(p),
      tasks: (p) => this.renderTasks(p),
      team: (p) => this.renderTeam(p),
      moments: (p) => this.renderMoments(p),
      reminders: (p) => this.renderReminders(p),
      quick: (p) => this.renderQuickActions(p),
      quality: (p) => this.renderQualityContent(p),
      recent: (p) => this.renderRecent(p)
    };
    for (const id of settings.moduleOrder) {
      if (settings.hiddenModules.includes(id)) continue;
      const wrapper = grid.createDiv({ cls: "qj-module" });
      wrapper.dataset.module = id;
      renderers[id](wrapper);
    }
    if (!grid.children.length) this.emptyState(grid, "\u6240\u6709\u6A21\u5757\u5DF2\u9690\u85CF\uFF0C\u70B9\u51FB\u300C\u5E03\u5C40\u300D\u6062\u590D\u663E\u793A");
  }
  async changeLayout(change) {
    if (this.layoutBusy) return;
    this.layoutBusy = true;
    try {
      change();
      await this.plugin.persist();
    } finally {
      this.layoutBusy = false;
    }
  }
  renderLayoutEditor(root) {
    const settings = this.plugin.data.settings;
    const panel = root.createDiv({ cls: "qj-card qj-layout-editor" });
    panel.createEl("h2", { text: "\u9996\u9875\u5E03\u5C40" });
    const rows = panel.createDiv({ cls: "qj-layout-list" });
    settings.moduleOrder.forEach((id, index) => {
      var _a, _b;
      const row = rows.createDiv({ cls: "qj-layout-row" });
      const name = (_b = (_a = MODULES.find(([key]) => key === id)) == null ? void 0 : _a[1]) != null ? _b : id;
      const toggle = row.createEl("input", { type: "checkbox", attr: { "aria-label": `\u663E\u793A${name}` } });
      toggle.checked = !settings.hiddenModules.includes(id);
      toggle.addEventListener("change", asyncEvent(async () => this.changeLayout(() => {
        settings.hiddenModules = toggle.checked ? settings.hiddenModules.filter((x) => x !== id) : [...settings.hiddenModules, id];
      })));
      row.createSpan({ text: name });
      for (const [offset, label] of [[-1, "\u4E0A\u79FB"], [1, "\u4E0B\u79FB"]]) {
        const button = row.createEl("button", { text: offset < 0 ? "\u2191" : "\u2193", attr: { "aria-label": `${label}${name}` } });
        button.disabled = index + offset < 0 || index + offset >= settings.moduleOrder.length;
        button.addEventListener("click", asyncEvent(async () => this.changeLayout(() => {
          const order = [...settings.moduleOrder];
          const pos = order.indexOf(id);
          if (pos + offset < 0 || pos + offset >= order.length) return;
          [order[pos], order[pos + offset]] = [order[pos + offset], order[pos]];
          settings.moduleOrder = order;
        })));
      }
    });
    const restore = panel.createEl("button", { text: "\u6062\u590D\u9ED8\u8BA4\u5E03\u5C40", cls: "qj-dashboard-add" });
    restore.addEventListener("click", asyncEvent(async () => this.changeLayout(() => {
      settings.moduleOrder = [...MODULE_IDS];
      settings.hiddenModules = [];
      settings.collapsedModules = [];
    })));
  }
  renderHeader(root) {
    const now = /* @__PURE__ */ new Date();
    const hour = now.getHours();
    const greeting = hour < 6 ? "\u591C\u6DF1\u4E86" : hour < 12 ? "\u65E9\u4E0A\u597D" : hour < 18 ? "\u4E0B\u5348\u597D" : "\u665A\u4E0A\u597D";
    const header = root.createDiv({ cls: "qj-header" });
    const title = header.createDiv();
    title.createEl("h1", { text: `${greeting}\uFF0CBaron` });
    title.createEl("p", {
      text: `\u4ECA\u5929\u662F ${new Intl.DateTimeFormat("zh-CN", {
        year: "numeric",
        month: "long",
        day: "numeric",
        weekday: "long"
      }).format(now)}`
    });
    const actions = header.createDiv({ cls: "qj-header-actions" });
    const todayButton = actions.createEl("button", { text: "\u4ECA\u65E5\u65E5\u8BB0", cls: "qj-primary" });
    todayButton.addEventListener("click", asyncEvent(async () => this.plugin.openDailyNote(now)));
    const density = actions.createEl("button", { text: this.plugin.data.settings.compact ? "\u7D27\u51D1" : "\u6807\u51C6", attr: { "aria-label": "\u5207\u6362\u7D27\u51D1\u6A21\u5F0F", "aria-pressed": String(this.plugin.data.settings.compact) } });
    density.addEventListener("click", asyncEvent(async () => this.changeLayout(() => {
      this.plugin.data.settings.compact = !this.plugin.data.settings.compact;
    })));
    const layout = actions.createEl("button", { text: this.editLayout ? "\u5B8C\u6210" : "\u5E03\u5C40", attr: { "aria-expanded": String(this.editLayout) } });
    layout.addEventListener("click", () => {
      this.editLayout = !this.editLayout;
      this.render();
    });
  }
  card(parent, title, subtitle) {
    const card = parent.createDiv({ cls: "qj-card" });
    const heading = card.createDiv({ cls: "qj-card-heading" });
    const text = heading.createDiv();
    text.createEl("h2", { text: title });
    if (subtitle) text.createSpan({ text: subtitle });
    const id = parent.dataset.module;
    const collapsed = !!id && this.plugin.data.settings.collapsedModules.includes(id);
    const body = card.createDiv({ cls: "qj-card-body" });
    body.hidden = collapsed;
    if (id) {
      const collapse = heading.createEl("button", { text: collapsed ? "\u5C55\u5F00" : "\u6536\u8D77", cls: "qj-collapse", attr: {
        "aria-expanded": String(!collapsed),
        "aria-label": `${collapsed ? "\u5C55\u5F00" : "\u6536\u8D77"}${title}`
      } });
      collapse.addEventListener("click", asyncEvent(async () => this.changeLayout(() => {
        const settings = this.plugin.data.settings;
        settings.collapsedModules = collapsed ? settings.collapsedModules.filter((x) => x !== id) : [...settings.collapsedModules, id];
      })));
    }
    return body;
  }
  renderFocus(parent) {
    const today = dateKey(/* @__PURE__ */ new Date());
    const selected = this.plugin.vaultTasks.filter((task) => task.focusDate === today);
    const card = this.card(parent, "\u4ECA\u65E5\u91CD\u70B9", `${Math.min(selected.length, FOCUS_LIMIT)}/${FOCUS_LIMIT} \u9879\u8FDB\u884C\u4E2D`);
    const list = card.createDiv({ cls: "qj-focus-list" });
    if (!selected.length) this.emptyState(list, "\u4ECE\u5F85\u529E\u6E05\u5355\u9009\u62E9\u4ECA\u5929\u6700\u91CD\u8981\u7684\u4E8B\u9879");
    for (const task of selected.slice(0, FOCUS_LIMIT)) {
      const row = list.createDiv({ cls: "qj-dashboard-row qj-focus-row" });
      const check = row.createEl("input", { type: "checkbox" });
      check.setAttr("aria-label", "\u5B8C\u6210\u6B64\u91CD\u70B9\u5F85\u529E");
      check.addEventListener("change", asyncEvent(async () => {
        if (!check.checked) return;
        check.disabled = true;
        try {
          await this.plugin.completeTask(task);
        } finally {
          check.checked = false;
          check.disabled = false;
        }
      }));
      const body = row.createDiv({ cls: "qj-dashboard-body" });
      const link = body.createEl("button", { cls: "qj-dashboard-link", text: task.text });
      link.setAttr("title", task.path);
      link.addEventListener("click", asyncEvent(async () => this.plugin.openTaskSource(task)));
      body.createDiv({ cls: "qj-muted", text: (task.priority === "urgent" ? "\u6025" : "\u7F13") + (task.dueDate ? ` \xB7 \u622A\u6B62 ${task.dueDate}` : "") });
      const remove = row.createEl("button", { cls: "qj-dashboard-action", text: "\u53D6\u6D88" });
      remove.setAttr("aria-label", "\u53D6\u6D88\u4ECA\u65E5\u91CD\u70B9");
      remove.addEventListener("click", asyncEvent(async () => this.plugin.setTaskFocus(task, false)));
    }
    if (selected.length > FOCUS_LIMIT) {
      card.createDiv({ cls: "qj-muted", text: "\u540C\u6B65\u540E\u91CD\u70B9\u8D85\u8FC73\u9879\uFF1B\u53D6\u6D88\u4E00\u9879\u540E\u4F1A\u663E\u793A\u5176\u4F59\u91CD\u70B9\u3002" });
    }
    const choose = card.createEl("button", { cls: "qj-dashboard-add", text: "+ \u9009\u62E9\u5F85\u529E" });
    choose.disabled = selected.length >= FOCUS_LIMIT;
    choose.addEventListener("click", () => {
      const available = this.plugin.vaultTasks.filter((task) => task.focusDate !== dateKey(/* @__PURE__ */ new Date()));
      if (!available.length) {
        new import_obsidian.Notice("\u6CA1\u6709\u5176\u4ED6\u672A\u5B8C\u6210\u5F85\u529E");
        return;
      }
      new FocusPicker(this.app, available, (task) => {
        void this.plugin.setTaskFocus(task, true).catch(reportAsyncError);
      }).open();
    });
  }
  renderPins(parent) {
    const card = this.card(parent, "\u5E38\u7528\u7B14\u8BB0", "\u56FA\u5B9A\u7B14\u8BB0\u6216\u6587\u4EF6\u5939");
    const list = card.createDiv({ cls: "qj-pins-list" });
    if (!this.plugin.data.pinnedPaths.length) this.emptyState(list, "\u6DFB\u52A0\u5E38\u7528\u7B14\u8BB0\u6216\u6587\u4EF6\u5939");
    for (const path of this.plugin.data.pinnedPaths) {
      const row = list.createDiv({ cls: "qj-dashboard-row" });
      const body = row.createDiv({ cls: "qj-dashboard-body" });
      const file = this.app.vault.getAbstractFileByPath(path);
      const label = file instanceof import_obsidian.TFolder ? file.name : file instanceof import_obsidian.TFile ? file.basename : path.split("/").pop() || path;
      const link = body.createEl("button", { cls: "qj-dashboard-link", text: label });
      link.setAttr("title", path);
      link.disabled = !file;
      const parentPath = path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "";
      const typeLabel = file instanceof import_obsidian.TFolder ? "\u6587\u4EF6\u5939" : file ? "\u7B14\u8BB0" : "\u8DEF\u5F84\u4E0D\u5B58\u5728";
      body.createDiv({ cls: "qj-muted", text: parentPath ? `${typeLabel} \xB7 ${parentPath}` : typeLabel });
      link.addEventListener("click", asyncEvent(async () => {
        const current = this.app.vault.getAbstractFileByPath(path);
        if (current instanceof import_obsidian.TFile && current.extension === "md") {
          await this.app.workspace.getLeaf(false).openFile(current);
        } else if (current instanceof import_obsidian.TFolder) {
          const prefix = current.path + "/";
          if (!this.app.vault.getMarkdownFiles().some((note) => note.path.startsWith(prefix))) {
            new import_obsidian.Notice("\u6B64\u6587\u4EF6\u5939\u4E0B\u6682\u65E0\u7B14\u8BB0");
            return;
          }
          new NotePicker(this.app, (note) => {
            if (note instanceof import_obsidian.TFile) void this.app.workspace.getLeaf(false).openFile(note).catch(reportAsyncError);
          }, "\u641C\u7D22\u6B64\u6587\u4EF6\u5939\u5185\u7684\u7B14\u8BB0\u2026", (note) => note instanceof import_obsidian.TFile && note.path.startsWith(prefix)).open();
        } else new import_obsidian.Notice("\u627E\u4E0D\u5230\u6B64\u7B14\u8BB0\u6216\u6587\u4EF6\u5939");
      }));
      const remove = row.createEl("button", { cls: "qj-dashboard-action", text: "\u53D6\u6D88" });
      remove.setAttr("aria-label", "\u53D6\u6D88\u7F6E\u9876");
      remove.addEventListener("click", asyncEvent(async () => this.plugin.removePin(path)));
    }
    const add = card.createEl("button", { cls: "qj-dashboard-add", text: "+ \u6DFB\u52A0\u5E38\u7528\u7B14\u8BB0" });
    add.addEventListener("click", () => {
      new NotePicker(this.app, (file) => {
        void this.plugin.addPin(file.path).catch(reportAsyncError);
      }, "\u9009\u62E9\u8981\u7F6E\u9876\u7684\u7B14\u8BB0\u6216\u6587\u4EF6\u5939\u2026", (file) => !this.plugin.data.pinnedPaths.includes(file.path)).open();
    });
  }
  bindDraft(element, key, fallback = "") {
    var _a;
    element.value = (_a = this.drafts.get(key)) != null ? _a : fallback;
    const remember = () => {
      this.drafts.set(key, element.value);
    };
    element.addEventListener("input", remember);
    element.addEventListener("change", remember);
  }
  clearDraft(...keys) {
    keys.forEach((key) => this.drafts.delete(key));
  }
  renderTasks(parent) {
    const activeCount = this.plugin.vaultTasks.filter((task) => !task.completed).length;
    const card = this.card(parent, "\u5F85\u529E\u6E05\u5355", `${activeCount} \u9879\u672A\u5B8C\u6210`);
    const form = card.createDiv({ cls: "qj-entry-row" });
    const priorityButton = form.createEl("button", { text: "\u6025", cls: "qj-priority qj-urgent" });
    const taskPriority = this.drafts.get("task-priority") === "later" ? "later" : "urgent";
    priorityButton.dataset.priority = taskPriority;
    priorityButton.setText(taskPriority === "urgent" ? "\u6025" : "\u7F13");
    priorityButton.toggleClass("qj-urgent", taskPriority === "urgent");
    priorityButton.toggleClass("qj-later", taskPriority === "later");
    priorityButton.setAttr("aria-label", "\u70B9\u51FB\u5207\u6362\u6025\u7F13");
    priorityButton.addEventListener("click", () => {
      const next = priorityButton.dataset.priority === "urgent" ? "later" : "urgent";
      priorityButton.dataset.priority = next;
      priorityButton.setText(next === "urgent" ? "\u6025" : "\u7F13");
      priorityButton.toggleClass("qj-urgent", next === "urgent");
      priorityButton.toggleClass("qj-later", next === "later");
      this.drafts.set("task-priority", next);
    });
    const input = form.createEl("input", { type: "text", placeholder: "\u6DFB\u52A0\u4E00\u9879\u5F85\u529E\u2026" });
    this.bindDraft(input, "task-text");
    const add = form.createEl("button", { text: "\u6DFB\u52A0", cls: "qj-primary" });
    const deadlineRow = card.createDiv({ cls: "qj-deadline-row" });
    deadlineRow.createSpan({ text: "\u622A\u6B62\u65E5\u671F\uFF08\u53EF\u9009\uFF09", cls: "qj-muted" });
    const deadline = deadlineRow.createEl("input", { type: "date", attr: { "aria-label": "\u65B0\u5F85\u529E\u622A\u6B62\u65E5\u671F" } });
    this.bindDraft(deadline, "task-due");
    const submit = async () => {
      const text = input.value.trim();
      if (!text) return;
      const due = deadline.value || void 0;
      if (due && !validDateKey(due)) {
        new import_obsidian.Notice("\u8BF7\u9009\u62E9\u6709\u6548\u7684\u622A\u6B62\u65E5\u671F");
        return;
      }
      add.disabled = true;
      try {
        await this.plugin.addTask(text, priorityButton.dataset.priority === "later" ? "later" : "urgent", due);
        this.clearDraft("task-text", "task-due");
        this.render();
      } finally {
        add.disabled = false;
      }
    };
    add.addEventListener("click", asyncEvent(async () => {
      if (!add.disabled) await submit();
    }));
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !add.disabled) void submit().catch(reportAsyncError);
    });
    const filters = card.createDiv({ cls: "qj-filters" });
    [{ key: "all", label: "\u5168\u90E8" }, { key: "urgent", label: "\u6025" }, { key: "later", label: "\u7F13" }, { key: "today", label: "\u4ECA\u65E5\u5230\u671F" }, { key: "week", label: "\u672C\u5468" }, { key: "overdue", label: "\u903E\u671F" }].forEach(({ key, label }) => {
      const button = filters.createEl("button", { text: label });
      button.toggleClass("is-active", this.taskFilter === key);
      button.addEventListener("click", () => {
        this.taskFilter = key;
        this.render();
      });
    });
    const list = card.createDiv({ cls: "qj-list" });
    const completedButton = filters.createEl("button", {
      text: this.showCompletedTasks ? "\u6536\u8D77\u5DF2\u5B8C\u6210" : `\u67E5\u770B\u5DF2\u5B8C\u6210\uFF08${this.plugin.completedTasks.length}\uFF09`
    });
    completedButton.addEventListener("click", () => {
      this.showCompletedTasks = !this.showCompletedTasks;
      this.render();
    });
    const today = dateKey(/* @__PURE__ */ new Date());
    const end = weekEnd(/* @__PURE__ */ new Date());
    const tasks = this.plugin.vaultTasks.filter((task) => {
      switch (this.taskFilter) {
        case "all":
          return true;
        case "urgent":
        case "later":
          return task.priority === this.taskFilter;
        case "today":
          return task.dueDate === today;
        case "week":
          return !!task.dueDate && task.dueDate >= today && task.dueDate <= end;
        case "overdue":
          return !!task.dueDate && task.dueDate < today;
      }
    });
    if (!tasks.length) this.emptyState(list, "\u8FD9\u91CC\u5F88\u6E05\u723D\uFF0C\u6682\u65F6\u6CA1\u6709\u5F85\u529E");
    tasks.forEach((task) => {
      const row = list.createDiv({ cls: `qj-list-item${task.completed ? " is-complete" : ""}` });
      const checkbox = row.createEl("input", { type: "checkbox" });
      checkbox.checked = task.completed;
      checkbox.addEventListener("change", asyncEvent(async () => {
        if (checkbox.checked) await this.plugin.completeTask(task);
      }));
      const priority = row.createEl("button", {
        text: task.priority === "urgent" ? "\u6025" : "\u7F13",
        cls: `qj-priority ${task.priority === "urgent" ? "qj-urgent" : "qj-later"}`
      });
      priority.addEventListener("click", asyncEvent(async () => {
        await this.plugin.updateTask(task, { priority: task.priority === "urgent" ? "later" : "urgent" });
      }));
      const body = row.createDiv({ cls: "qj-task-body" });
      const taskText = body.createEl("button", { text: task.text, cls: "qj-item-text qj-task-link" });
      taskText.setAttr("title", `\u6253\u5F00\u6765\u6E90\uFF1A${task.path}`);
      taskText.addEventListener("click", () => void this.plugin.openTaskSource(task));
      body.createDiv({ text: `\u521B\u5EFA ${task.createdDate}${task.focusDate === dateKey(/* @__PURE__ */ new Date()) ? " \xB7 \u4ECA\u65E5\u91CD\u70B9" : ""}`, cls: "qj-muted qj-task-date" });
      const dueButton = body.createEl("button", {
        text: task.dueDate ? `${task.dueDate < today ? "\u903E\u671F" : "\u622A\u6B62"} ${task.dueDate}` : "+ \u622A\u6B62\u65E5\u671F",
        cls: `qj-due-chip${task.dueDate && task.dueDate < today ? " is-overdue" : ""}`
      });
      dueButton.setAttr("aria-label", `\u7F16\u8F91\u622A\u6B62\u65E5\u671F\uFF1A${task.text}`);
      dueButton.addEventListener("click", () => new DueDateModal(this.app, task, (due) => this.plugin.setTaskDue(task, due)).open());
      const remove = row.createEl("button", { text: "\xD7", cls: "qj-icon-button" });
      remove.setAttr("aria-label", "\u5220\u9664\u5F85\u529E");
      remove.addEventListener("click", asyncEvent(async () => {
        await this.plugin.deleteTask(task);
      }));
    });
    if (this.showCompletedTasks) {
      const completedList = card.createDiv({ cls: "qj-completed-list" });
      if (!this.plugin.completedTasks.length) this.emptyState(completedList, "\u8FD8\u6CA1\u6709\u5DF2\u5B8C\u6210\u5F85\u529E");
      this.plugin.completedTasks.forEach((task) => {
        const row = completedList.createDiv({ cls: "qj-list-item is-complete qj-completed-item" });
        row.createSpan({ text: "\u2713", cls: "qj-completed-check" });
        const body = row.createDiv({ cls: "qj-task-body" });
        body.createDiv({ text: task.text, cls: "qj-item-text" });
        body.createDiv({ text: `\u521B\u5EFA ${task.createdDate} \u5B8C\u6210 ${task.completedDate}`, cls: "qj-muted qj-task-date" });
      });
    }
  }
  renderMoments(parent) {
    const card = this.card(parent, "\u6BCF\u65E5\u77AC\u95F4", "\u5148\u8BB0\u4E0B\uFF0C\u518D\u5F52\u6863");
    const titleInput = card.createEl("input", {
      type: "text",
      placeholder: "\u6807\u9898\u6216\u5173\u952E\u8BCD\uFF08\u7528\u4E8E\u4FDD\u5B58\u548C\u67E5\u627E\uFF09",
      cls: "qj-moment-title"
    });
    const textarea = card.createEl("textarea", { placeholder: "\u6B64\u523B\u5728\u60F3\u4EC0\u4E48\uFF1F", cls: "qj-moment-input" });
    this.bindDraft(titleInput, "moment-title");
    this.bindDraft(textarea, "moment-text");
    const imageRow = card.createDiv({ cls: "qj-moment-image-row" });
    const imageInput = imageRow.createEl("input", { type: "file", cls: "qj-moment-image-input" });
    imageInput.accept = "image/*";
    imageInput.multiple = true;
    const addImage = imageRow.createEl("button", { text: "\u6DFB\u52A0\u56FE\u7247" });
    imageRow.createSpan({ text: "\u81EA\u52A8\u538B\u7F29\u540E\u4FDD\u5B58", cls: "qj-muted" });
    addImage.addEventListener("click", () => imageInput.click());
    imageInput.addEventListener("change", asyncEvent(async () => {
      var _a;
      const files = Array.from((_a = imageInput.files) != null ? _a : []);
      if (!files.length) return;
      addImage.disabled = true;
      try {
        const links = await this.plugin.saveMomentImages(files);
        textarea.value = `${textarea.value.trimEnd()}${textarea.value.trim() ? "\n\n" : ""}${links.join("\n")}`;
        this.drafts.set("moment-text", textarea.value);
        new import_obsidian.Notice(`\u5DF2\u6DFB\u52A0 ${links.length} \u5F20\u56FE\u7247`);
      } catch (error) {
        console.error("Deck homepage \u4FDD\u5B58\u56FE\u7247\u5931\u8D25", error);
        new import_obsidian.Notice("\u56FE\u7247\u4FDD\u5B58\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5");
      } finally {
        imageInput.value = "";
        addImage.disabled = false;
      }
    }));
    const controls = card.createDiv({ cls: "qj-entry-row" });
    const pathInput = controls.createEl("input", {
      type: "text",
      placeholder: "\u5F52\u6863\u7B14\u8BB0\u8DEF\u5F84",
      value: this.plugin.data.settings.defaultArchivePath
    });
    this.bindDraft(pathInput, "moment-path", this.plugin.data.settings.defaultArchivePath);
    const choose = controls.createEl("button", { text: "\u9009\u62E9" });
    choose.addEventListener("click", () => {
      new NotePicker(this.app, (file) => {
        pathInput.value = file.path;
        this.drafts.set("moment-path", pathInput.value);
      }).open();
    });
    const save = controls.createEl("button", { text: "\u8BB0\u4E0B", cls: "qj-primary" });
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
    if (!this.plugin.data.moments.length) this.emptyState(list, "\u4ECA\u5929\u8FD8\u6CA1\u6709\u8BB0\u5F55\u77AC\u95F4");
    this.plugin.data.moments.forEach((moment) => {
      const item = list.createDiv({ cls: "qj-moment" });
      const meta = item.createDiv({ cls: "qj-moment-meta" });
      meta.createSpan({ text: displayTime(moment.createdAt) });
      meta.createSpan({ text: `\u2192 ${moment.targetPath}` });
      if (moment.title) item.createDiv({ text: moment.title, cls: "qj-moment-title-text" });
      item.createDiv({ text: moment.text, cls: "qj-moment-text" });
      const actions = item.createDiv({ cls: "qj-inline-actions" });
      const archive = actions.createEl("button", { text: "\u5F52\u6863" });
      archive.addEventListener("click", () => void this.plugin.archiveMoment(moment));
      const remove = actions.createEl("button", { text: "\u5220\u9664" });
      remove.addEventListener("click", asyncEvent(async () => {
        this.plugin.data.moments = this.plugin.data.moments.filter((entry) => entry.id !== moment.id);
        await this.plugin.persist();
      }));
    });
  }
  renderReminders(parent) {
    const pending = this.plugin.data.reminders.filter((reminder) => !reminder.completed);
    const card = this.card(parent, "\u5B9A\u65F6\u63D0\u9192", `${pending.length} \u9879`);
    const textInput = card.createEl("input", { type: "text", placeholder: "\u63D0\u9192\u5185\u5BB9\u2026" });
    this.bindDraft(textInput, "reminder-text");
    const timeRow = card.createDiv({ cls: "qj-entry-row qj-reminder-form" });
    const timeInput = timeRow.createEl("input", { type: "datetime-local" });
    timeInput.value = toDateTimeLocal(new Date(Date.now() + 36e5));
    this.bindDraft(timeInput, "reminder-time", timeInput.value);
    const repeat = timeRow.createEl("select");
    repeat.createEl("option", { text: "\u4E0D\u91CD\u590D", value: "none" });
    repeat.createEl("option", { text: "\u6BCF\u5929", value: "daily" });
    repeat.createEl("option", { text: "\u6BCF\u5468", value: "weekly" });
    this.bindDraft(repeat, "reminder-repeat", "none");
    const add = timeRow.createEl("button", { text: "\u6DFB\u52A0", cls: "qj-primary" });
    add.addEventListener("click", asyncEvent(async () => {
      const text = textInput.value.trim();
      const dueAt = new Date(timeInput.value).getTime();
      if (!text || Number.isNaN(dueAt)) {
        new import_obsidian.Notice("\u8BF7\u586B\u5199\u63D0\u9192\u5185\u5BB9\u548C\u65F6\u95F4");
        return;
      }
      this.plugin.data.reminders.push({ id: uid(), text, dueAt, repeat: repeat.value, completed: false });
      this.clearDraft("reminder-text", "reminder-time", "reminder-repeat");
      await this.plugin.persist();
    }));
    const list = card.createDiv({ cls: "qj-list" });
    if (!pending.length) this.emptyState(list, "\u6682\u65E0\u63D0\u9192");
    pending.sort((a, b) => a.dueAt - b.dueAt).forEach((reminder) => {
      const item = list.createDiv({ cls: `qj-reminder${reminder.dueAt <= Date.now() ? " is-due" : ""}` });
      item.createDiv({ text: reminder.text, cls: "qj-item-text" });
      item.createDiv({ text: `${displayTime(reminder.dueAt)}${reminder.repeat === "daily" ? " \xB7 \u6BCF\u5929" : reminder.repeat === "weekly" ? " \xB7 \u6BCF\u5468" : ""}`, cls: "qj-muted" });
      const actions = item.createDiv({ cls: "qj-inline-actions" });
      const done = actions.createEl("button", { text: "\u5B8C\u6210" });
      done.addEventListener("click", asyncEvent(async () => {
        reminder.completed = true;
        await this.plugin.persist();
      }));
      const snooze = actions.createEl("button", { text: "\u7A0D\u540E 10 \u5206\u949F" });
      snooze.addEventListener("click", asyncEvent(async () => {
        reminder.dueAt = Date.now() + 6e5;
        reminder.lastNotifiedAt = void 0;
        await this.plugin.persist();
      }));
    });
  }
  renderQuickActions(parent) {
    const card = this.card(parent, "\u5FEB\u6377\u5165\u53E3");
    const actions = card.createDiv({ cls: "qj-quick-grid" });
    const items = [
      { label: "\u65B0\u5EFA\u7B14\u8BB0", action: () => void this.plugin.createQuickNote() },
      { label: "\u641C\u7D22", action: () => this.executeCommand("global-search:open") },
      { label: "\u547D\u4EE4\u9762\u677F", action: () => this.executeCommand("command-palette:open") }
    ];
    items.forEach(({ label, action }) => {
      const button = actions.createEl("button", { text: label });
      button.addEventListener("click", action);
    });
  }
  renderQualityContent(parent) {
    const card = this.card(parent, "\u4F18\u8D28\u5185\u5BB9\u6536\u96C6", "\u94FE\u63A5\u63D0\u53D6\uFF0C\u6216\u76F4\u63A5\u7C98\u8D34");
    const linkRow = card.createDiv({ cls: "qj-entry-row" });
    const linkInput = linkRow.createEl("input", { type: "url", placeholder: "\u7C98\u8D34\u6587\u7AE0\u94FE\u63A5\u2026" });
    const extract = linkRow.createEl("button", { text: "\u63D0\u53D6", cls: "qj-primary" });
    const titleInput = card.createEl("input", { type: "text", placeholder: "\u5185\u5BB9\u6807\u9898\u2026", cls: "qj-quality-title" });
    const contentInput = card.createEl("textarea", {
      placeholder: "\u63D0\u53D6\u7ED3\u679C\u4F1A\u663E\u793A\u5728\u8FD9\u91CC\uFF1B\u6CA1\u6709\u94FE\u63A5\u65F6\u53EF\u76F4\u63A5\u7C98\u8D34\u5185\u5BB9\u2026",
      cls: "qj-quality-input"
    });
    this.bindDraft(linkInput, "quality-url");
    this.bindDraft(titleInput, "quality-title");
    this.bindDraft(contentInput, "quality-content");
    const status = card.createDiv({ cls: "qj-muted qj-quality-status" });
    extract.addEventListener("click", asyncEvent(async () => {
      const url = linkInput.value.trim();
      if (!url) {
        new import_obsidian.Notice("\u8BF7\u5148\u8F93\u5165\u94FE\u63A5");
        return;
      }
      extract.disabled = true;
      extract.setText("\u63D0\u53D6\u4E2D\u2026");
      status.setText("\u6B63\u5728\u8BFB\u53D6\u7F51\u9875\u5185\u5BB9");
      try {
        const result = await this.plugin.extractQualityContent(url);
        titleInput.value = result.title;
        contentInput.value = result.content;
        this.drafts.set("quality-title", titleInput.value);
        this.drafts.set("quality-content", contentInput.value);
        status.setText("\u63D0\u53D6\u5B8C\u6210\uFF0C\u53EF\u7EE7\u7EED\u7F16\u8F91\u540E\u4FDD\u5B58");
      } catch (error) {
        console.error("Deck homepage \u63D0\u53D6\u5185\u5BB9\u5931\u8D25", error);
        status.setText("\u63D0\u53D6\u5931\u8D25\uFF0C\u53EF\u76F4\u63A5\u5728\u6587\u672C\u6846\u7C98\u8D34\u5185\u5BB9");
        new import_obsidian.Notice("\u7F51\u9875\u63D0\u53D6\u5931\u8D25\uFF0C\u53EF\u80FD\u9700\u8981\u767B\u5F55\u6216\u5C5E\u4E8E\u52A8\u6001\u9875\u9762");
      } finally {
        extract.disabled = false;
        extract.setText("\u63D0\u53D6");
      }
    }));
    const actions = card.createDiv({ cls: "qj-inline-actions" });
    const save = actions.createEl("button", { text: "\u4FDD\u5B58\u4E3A\u7B14\u8BB0", cls: "qj-primary" });
    save.addEventListener("click", asyncEvent(async () => {
      const content = contentInput.value.trim();
      if (!content) {
        new import_obsidian.Notice("\u8BF7\u5148\u63D0\u53D6\u6216\u7C98\u8D34\u5185\u5BB9");
        return;
      }
      await this.plugin.saveQualityContent(titleInput.value.trim(), content);
    }));
  }
  teamFiles() {
    const folders = this.plugin.data.settings.teamFolders;
    return this.app.vault.getMarkdownFiles().filter((file) => folders.some((folder) => file.path.startsWith(folder + "/"))).sort((a, b) => b.stat.mtime - a.stat.mtime || a.path.localeCompare(b.path));
  }
  renderTeam(parent) {
    var _a, _b;
    const folders = this.plugin.data.settings.teamFolders;
    const files = this.teamFiles();
    const card = this.card(parent, "\u56E2\u961F\u52A8\u6001", "\u6307\u5B9A\u6587\u4EF6\u5939 \xB7 \u6700\u8FD1\u4FEE\u6539");
    const controls = card.createDiv({ cls: "qj-team-sources" });
    for (const folder of folders) {
      const row = controls.createDiv({ cls: "qj-team-source" });
      row.createSpan({ text: folder + (this.app.vault.getAbstractFileByPath(folder) instanceof import_obsidian.TFolder ? "" : "\uFF08\u4E0D\u5B58\u5728\uFF09"), cls: "qj-muted" });
      const remove = row.createEl("button", { text: "\u79FB\u9664", cls: "qj-dashboard-action", attr: { "aria-label": `\u79FB\u9664\u52A8\u6001\u6765\u6E90 ${folder}` } });
      remove.addEventListener("click", asyncEvent(async () => {
        this.plugin.data.settings.teamFolders = this.plugin.data.settings.teamFolders.filter((p) => p !== folder);
        await this.plugin.persist();
      }));
    }
    const choose = controls.createEl("button", { text: "+ \u9009\u62E9\u52A8\u6001\u6587\u4EF6\u5939", cls: "qj-dashboard-add" });
    choose.addEventListener("click", () => new NotePicker(this.app, (file) => {
      if (!(file instanceof import_obsidian.TFolder) || this.plugin.data.settings.teamFolders.includes(file.path)) return;
      this.plugin.data.settings.teamFolders.push(file.path);
      void this.plugin.persist().catch(reportAsyncError);
    }, "\u9009\u62E9\u56E2\u961F\u52A8\u6001\u6587\u4EF6\u5939\u2026", (file) => file instanceof import_obsidian.TFolder && !folders.includes(file.path)).open());
    if (!folders.length) {
      this.emptyState(card, "\u9009\u62E9\u56E2\u961F\u7B80\u62A5\u3001\u9879\u76EE\u7B14\u8BB0\u6240\u5728\u6587\u4EF6\u5939\u540E\u81EA\u52A8\u663E\u793A\u66F4\u65B0");
      return;
    }
    const list = card.createDiv({ cls: "qj-recent qj-team-list" });
    if (!files.length) this.emptyState(list, "\u6240\u9009\u6587\u4EF6\u5939\u6682\u65E0\u7B14\u8BB0");
    for (const file of this.showAllTeam ? files : files.slice(0, 4)) {
      const button = list.createEl("button", { cls: "qj-recent-note" });
      button.setAttr("title", file.path);
      button.createSpan({ text: file.basename, cls: "qj-recent-title" });
      button.createSpan({ text: `${(_b = (_a = file.parent) == null ? void 0 : _a.path) != null ? _b : ""} \xB7 ${displayTime(file.stat.mtime)}`, cls: "qj-recent-time" });
      button.addEventListener("click", asyncEvent(async () => {
        const current = this.app.vault.getAbstractFileByPath(file.path);
        if (current instanceof import_obsidian.TFile) await this.app.workspace.getLeaf(false).openFile(current);
        else new import_obsidian.Notice("\u7B14\u8BB0\u5DF2\u79FB\u52A8\u6216\u5220\u9664");
      }));
    }
    if (files.length > 4) {
      const toggle = card.createEl("button", { cls: "qj-recent-toggle", text: this.showAllTeam ? "Less / \u6536\u8D77" : `More / \u66F4\u591A\uFF08${files.length - 4}\uFF09`, attr: { "aria-expanded": String(this.showAllTeam) } });
      toggle.addEventListener("click", () => {
        this.showAllTeam = !this.showAllTeam;
        this.render();
      });
    } else this.showAllTeam = false;
  }
  renderRecent(parent) {
    const settings = this.plugin.data.settings;
    const separateTeam = !settings.hiddenModules.includes("team") && settings.teamFolders.length > 0;
    const excluded = separateTeam ? new Set(this.teamFiles().map((file) => file.path)) : /* @__PURE__ */ new Set();
    const card = this.card(parent, "\u6700\u8FD1\u7B14\u8BB0", separateTeam ? "\u4E0D\u91CD\u590D\u663E\u793A\u56E2\u961F\u52A8\u6001\u6765\u6E90" : void 0);
    const files = this.app.vault.getMarkdownFiles().filter((file) => !excluded.has(file.path)).sort((a, b) => b.stat.mtime - a.stat.mtime || a.path.localeCompare(b.path));
    const list = card.createDiv({ cls: "qj-recent" });
    const limit = 4;
    if (files.length <= limit) this.showAllRecent = false;
    const renderRows = () => {
      list.empty();
      if (!files.length) this.emptyState(list, "\u6682\u65E0\u7B14\u8BB0");
      for (const file of this.showAllRecent ? files : files.slice(0, limit)) {
        const button = list.createEl("button", { cls: "qj-recent-note" });
        button.setAttr("type", "button");
        button.setAttr("title", file.path);
        button.createSpan({ text: file.basename, cls: "qj-recent-title" });
        button.createSpan({ text: displayTime(file.stat.mtime), cls: "qj-muted qj-recent-time" });
        button.addEventListener("click", asyncEvent(async () => {
          await this.app.workspace.getLeaf(false).openFile(file);
        }));
      }
    };
    renderRows();
    if (files.length > limit) {
      const toggle = card.createEl("button", { cls: "qj-recent-toggle" });
      toggle.setAttr("type", "button");
      const updateToggle = () => {
        toggle.setText(this.showAllRecent ? "Less / \u6536\u8D77" : `More / \u66F4\u591A\uFF08${files.length - limit}\uFF09`);
        toggle.setAttr("aria-expanded", String(this.showAllRecent));
      };
      updateToggle();
      toggle.addEventListener("click", () => {
        const wasExpanded = this.showAllRecent;
        this.showAllRecent = !this.showAllRecent;
        renderRows();
        updateToggle();
        if (wasExpanded) toggle.scrollIntoView({ block: "nearest" });
      });
    }
  }
  emptyState(parent, message) {
    parent.createDiv({ text: message, cls: "qj-empty" });
  }
  executeCommand(id) {
    const app = this.app;
    app.commands.executeCommandById(id);
  }
};
var QingjianSettingTab = class extends import_obsidian.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    new import_obsidian.Setting(containerEl).setName("\u9996\u9875\u8BBE\u7F6E").setHeading();
    new import_obsidian.Setting(containerEl).setName("\u542F\u52A8\u65F6\u6253\u5F00\u9996\u9875").setDesc("\u542F\u52A8\u5E76\u5B8C\u6210\u5E03\u5C40\u540E\u6253\u5F00\u9996\u9875\u3002").addToggle((toggle) => toggle.setValue(this.plugin.data.settings.openOnStartup).onChange(async (value) => {
      this.plugin.data.settings.openOnStartup = value;
      await this.plugin.persist();
    }));
    new import_obsidian.Setting(containerEl).setName("\u65B0\u5F85\u529E\u6536\u96C6\u7B14\u8BB0").setDesc("\u9996\u9875\u65B0\u5EFA\u7684\u5F85\u529E\u4F1A\u5199\u5165\u8FD9\u91CC\uFF1B\u5176\u4ED6\u7B14\u8BB0\u4E2D\u7684\u5F85\u529E\u4E5F\u4F1A\u81EA\u52A8\u6C47\u603B\u3002").addText((text) => text.setValue(this.plugin.data.settings.taskInboxPath).onChange(async (value) => {
      this.plugin.data.settings.taskInboxPath = value.trim() || "\u5F85\u529E\u6536\u96C6.md";
      await this.plugin.persist();
    }));
    new import_obsidian.Setting(containerEl).setName("\u5DF2\u5B8C\u6210\u5F85\u529E\u7B14\u8BB0").setDesc("\u5B8C\u6210\u7684\u5F85\u529E\u4F1A\u4ECE\u539F\u7B14\u8BB0\u79FB\u51FA\uFF0C\u5E76\u5F52\u6863\u5230\u8FD9\u91CC\u3002").addText((text) => text.setValue(this.plugin.data.settings.completedTasksPath).onChange(async (value) => {
      this.plugin.data.settings.completedTasksPath = value.trim() || "10_\u5DF2\u5B8C\u6210\u5F85\u529E/\u5DF2\u5B8C\u6210\u5F85\u529E.md";
      await this.plugin.persist();
    }));
    new import_obsidian.Setting(containerEl).setName("\u9ED8\u8BA4\u77AC\u95F4\u5F52\u6863\u7B14\u8BB0").setDesc("\u4F8B\u5982\uFF1A\u6BCF\u65E5\u77AC\u95F4.md \u6216 \u8BB0\u5F55/\u6BCF\u65E5\u77AC\u95F4.md").addText((text) => text.setValue(this.plugin.data.settings.defaultArchivePath).onChange(async (value) => {
      this.plugin.data.settings.defaultArchivePath = value.trim() || "\u6BCF\u65E5\u77AC\u95F4.md";
      await this.plugin.persist();
    }));
    new import_obsidian.Setting(containerEl).setName("\u4F18\u8D28\u5185\u5BB9\u6587\u4EF6\u5939").setDesc("\u63D0\u53D6\u6216\u7C98\u8D34\u7684\u4F18\u8D28\u5185\u5BB9\u4F1A\u4FDD\u5B58\u5230\u8FD9\u91CC\u3002").addText((text) => text.setValue(this.plugin.data.settings.qualityContentFolder).onChange(async (value) => {
      this.plugin.data.settings.qualityContentFolder = value.trim() || "11_\u4F18\u8D28\u5185\u5BB9\u6536\u96C6";
      await this.plugin.persist();
    }));
    new import_obsidian.Setting(containerEl).setName("\u65E5\u8BB0\u6587\u4EF6\u5939").setDesc("\u65E5\u8BB0\u6587\u4EF6\u540D\u6309\u5E74\u3001\u6708\u3001\u65E5\u547D\u540D\uFF1B\u7559\u7A7A\u5219\u4FDD\u5B58\u5728\u5E93\u6839\u76EE\u5F55\u3002").addText((text) => text.setValue(this.plugin.data.settings.dailyNotesFolder).onChange(async (value) => {
      this.plugin.data.settings.dailyNotesFolder = value.trim();
      await this.plugin.persist();
    }));
  }
};
var QingjianHomePlugin = class extends import_obsidian.Plugin {
  constructor() {
    super(...arguments);
    this.data = structuredClone(DEFAULT_DATA);
    this.vaultTasks = [];
    this.completedTasks = [];
    this.focusBusy = false;
    this.completingTask = false;
    this.focusDay = dateKey(/* @__PURE__ */ new Date());
    this.readingPositions = {};
  }
  async onload() {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j;
    const saved = await this.loadData();
    this.data = {
      ...saved,
      // Preserve legacy RSS configuration for rollback; it is no longer used.
      schemaVersion: (_a = saved == null ? void 0 : saved.schemaVersion) != null ? _a : DEFAULT_DATA.schemaVersion,
      tasks: (_b = saved == null ? void 0 : saved.tasks) != null ? _b : [],
      moments: (_c = saved == null ? void 0 : saved.moments) != null ? _c : [],
      reminders: (_d = saved == null ? void 0 : saved.reminders) != null ? _d : [],
      pinnedPaths: Array.isArray(saved == null ? void 0 : saved.pinnedPaths) ? [...new Set(saved.pinnedPaths.filter((path) => typeof path === "string" && path.length > 0 && path !== "/"))] : [],
      settings: {
        ...DEFAULT_DATA.settings,
        ...(_e = saved == null ? void 0 : saved.settings) != null ? _e : {},
        moduleOrder: moduleOrder((_f = saved == null ? void 0 : saved.settings) == null ? void 0 : _f.moduleOrder),
        hiddenModules: moduleSelection((_g = saved == null ? void 0 : saved.settings) == null ? void 0 : _g.hiddenModules),
        collapsedModules: moduleSelection((_h = saved == null ? void 0 : saved.settings) == null ? void 0 : _h.collapsedModules),
        compact: typeof ((_i = saved == null ? void 0 : saved.settings) == null ? void 0 : _i.compact) === "boolean" ? saved.settings.compact : true,
        teamFolders: Array.isArray((_j = saved == null ? void 0 : saved.settings) == null ? void 0 : _j.teamFolders) ? [...new Set(saved.settings.teamFolders.filter((p) => typeof p === "string" && p.trim() && p !== "/"))] : []
      }
    };
    this.registerView(VIEW_TYPE, (leaf) => new QingjianHomeView(leaf, this));
    this.addRibbonIcon("home", "\u6253\u5F00\u9996\u9875", () => void this.openHome());
    this.addCommand({ id: "open-home", name: "\u6253\u5F00\u9996\u9875", callback: () => void this.openHome() });
    this.addSettingTab(new QingjianSettingTab(this.app, this));
    this.loadReadingPositions();
    this.registerDomEvent(this.app.workspace.containerEl, "scroll", (event) => {
      this.captureReadingPosition(event);
    }, true);
    this.registerEvent(this.app.workspace.on("file-open", (file) => {
      if (file instanceof import_obsidian.TFile) this.scheduleReadingPositionRestore(file.path);
    }));
    this.registerEvent(this.app.workspace.on("active-leaf-change", (leaf) => {
      const view = leaf == null ? void 0 : leaf.view;
      if (view instanceof import_obsidian.MarkdownView && view.file) this.scheduleReadingPositionRestore(view.file.path);
    }));
    this.registerEvent(this.app.vault.on("create", () => this.queueTaskScan()));
    this.registerEvent(this.app.vault.on("modify", () => this.queueTaskScan()));
    this.registerEvent(this.app.vault.on("delete", () => this.queueTaskScan()));
    this.registerEvent(this.app.vault.on("rename", (file, oldPath) => {
      this.queueTaskScan();
      void this.renamePins(file, oldPath).catch(reportAsyncError);
    }));
    this.app.workspace.onLayoutReady(() => {
      void this.initializeHome();
      const view = this.app.workspace.getActiveViewOfType(import_obsidian.MarkdownView);
      if (view == null ? void 0 : view.file) this.scheduleReadingPositionRestore(view.file.path);
    });
    this.reminderTimer = window.setInterval(() => {
      const today = dateKey(/* @__PURE__ */ new Date());
      if (today !== this.focusDay) {
        this.focusDay = today;
        this.refreshViews();
      }
      void this.checkReminders();
    }, 3e4);
    this.registerInterval(this.reminderTimer);
  }
  onunload() {
    if (this.taskScanTimer !== void 0) window.clearTimeout(this.taskScanTimer);
    if (this.readingPositionSaveTimer !== void 0) window.clearTimeout(this.readingPositionSaveTimer);
    if (this.readingPositionRestoreTimer !== void 0) window.clearTimeout(this.readingPositionRestoreTimer);
    this.saveReadingPositions();
  }
  get readingPositionsKey() {
    return `deck-home-reading-positions:${encodeURIComponent(this.app.vault.getName())}`;
  }
  loadReadingPositions() {
    try {
      const saved = window.localStorage.getItem(this.readingPositionsKey);
      this.readingPositions = saved ? JSON.parse(saved) : {};
    } catch (e) {
      this.readingPositions = {};
    }
  }
  captureReadingPosition(event) {
    const target = event.target;
    if (!(target instanceof HTMLElement) || !target.matches(".markdown-preview-view, .cm-scroller")) return;
    const leaf = this.app.workspace.getLeavesOfType("markdown").find((candidate) => {
      const view2 = candidate.view;
      return view2 instanceof import_obsidian.MarkdownView && view2.contentEl.contains(target);
    });
    const view = leaf == null ? void 0 : leaf.view;
    if (!(view instanceof import_obsidian.MarkdownView) || !view.file) return;
    this.readingPositions[view.file.path] = { top: target.scrollTop, updatedAt: Date.now() };
    this.queueReadingPositionsSave();
  }
  scheduleReadingPositionRestore(path) {
    if (this.readingPositionRestoreTimer !== void 0) window.clearTimeout(this.readingPositionRestoreTimer);
    this.readingPositionRestoreTimer = window.setTimeout(() => {
      var _a;
      this.readingPositionRestoreTimer = void 0;
      const position = this.readingPositions[path];
      if (!position) return;
      const leaf = this.app.workspace.getLeavesOfType("markdown").find((candidate) => {
        var _a2;
        const view2 = candidate.view;
        return view2 instanceof import_obsidian.MarkdownView && ((_a2 = view2.file) == null ? void 0 : _a2.path) === path;
      });
      const view = leaf == null ? void 0 : leaf.view;
      if (!(view instanceof import_obsidian.MarkdownView)) return;
      const selector = view.getMode() === "preview" ? ".markdown-preview-view" : ".cm-scroller";
      (_a = view.contentEl.querySelector(selector)) == null ? void 0 : _a.scrollTo({ top: position.top, behavior: "auto" });
    }, 120);
  }
  queueReadingPositionsSave() {
    if (this.readingPositionSaveTimer !== void 0) window.clearTimeout(this.readingPositionSaveTimer);
    this.readingPositionSaveTimer = window.setTimeout(() => {
      this.readingPositionSaveTimer = void 0;
      this.saveReadingPositions();
    }, 300);
  }
  saveReadingPositions() {
    const recent = Object.entries(this.readingPositions).sort(([, left], [, right]) => right.updatedAt - left.updatedAt).slice(0, 500);
    this.readingPositions = Object.fromEntries(recent);
    window.localStorage.setItem(this.readingPositionsKey, JSON.stringify(this.readingPositions));
  }
  async openHome() {
    let leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE)[0];
    if (!leaf) {
      leaf = this.app.workspace.getLeaf(true);
      await leaf.setViewState({ type: VIEW_TYPE, active: true });
    }
    await this.app.workspace.revealLeaf(leaf);
    const today = dateKey(/* @__PURE__ */ new Date());
    if (today !== this.focusDay) {
      this.focusDay = today;
      this.refreshViews();
    }
  }
  async persist() {
    await this.saveData(this.data);
    this.app.workspace.getLeavesOfType(VIEW_TYPE).forEach((leaf) => {
      const view = leaf.view;
      if (view instanceof QingjianHomeView) view.render();
    });
  }
  async addPin(path) {
    const file = this.app.vault.getAbstractFileByPath(path);
    if (!path || path === "/" || !(file instanceof import_obsidian.TFolder || file instanceof import_obsidian.TFile && file.extension === "md")) {
      new import_obsidian.Notice("\u627E\u4E0D\u5230\u53EF\u7F6E\u9876\u7684\u7B14\u8BB0\u6216\u6587\u4EF6\u5939");
      return;
    }
    if (this.data.pinnedPaths.includes(path)) return;
    this.data.pinnedPaths.push(path);
    await this.persist();
  }
  async removePin(path) {
    this.data.pinnedPaths = this.data.pinnedPaths.filter((pin) => pin !== path);
    await this.persist();
  }
  async renamePins(file, oldPath) {
    const next = this.data.pinnedPaths.map((path) => {
      if (path === oldPath) return file.path;
      if (file instanceof import_obsidian.TFolder && path.startsWith(oldPath + "/")) return file.path + path.slice(oldPath.length);
      return path;
    });
    const unique = [...new Set(next)];
    const folders = [...new Set(this.data.settings.teamFolders.map((path) => {
      if (file instanceof import_obsidian.TFolder && (path === oldPath || path.startsWith(oldPath + "/"))) return file.path + path.slice(oldPath.length);
      return path;
    }))];
    if (JSON.stringify(unique) === JSON.stringify(this.data.pinnedPaths) && JSON.stringify(folders) === JSON.stringify(this.data.settings.teamFolders)) return;
    this.data.pinnedPaths = unique;
    this.data.settings.teamFolders = folders;
    await this.persist();
  }
  async setTaskFocus(task, selected) {
    var _a;
    if (this.focusBusy || this.completingTask) {
      new import_obsidian.Notice("\u6B63\u5728\u66F4\u65B0\u5F85\u529E\uFF0C\u8BF7\u7A0D\u5019");
      return;
    }
    this.focusBusy = true;
    try {
      await this.scanVaultTasks();
      const today = dateKey(/* @__PURE__ */ new Date());
      const current = (_a = this.vaultTasks.find((entry) => entry.id === task.id && entry.rawLine === task.rawLine)) != null ? _a : (() => {
        const candidates = this.vaultTasks.filter((entry) => entry.path === task.path && entry.rawLine === task.rawLine);
        return candidates.length === 1 ? candidates[0] : void 0;
      })();
      if (!current) {
        new import_obsidian.Notice("\u5F85\u529E\u5DF2\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9");
        return;
      }
      if (selected && current.focusDate === today) return;
      if (!selected && current.focusDate !== today) return;
      if (selected && this.vaultTasks.filter((entry) => entry.focusDate === today).length >= FOCUS_LIMIT) {
        new import_obsidian.Notice("\u4ECA\u65E5\u91CD\u70B9\u6700\u591A3\u9879");
        return;
      }
      const file = this.app.vault.getAbstractFileByPath(current.path);
      if (!(file instanceof import_obsidian.TFile)) {
        new import_obsidian.Notice("\u5F85\u529E\u6765\u6E90\u5DF2\u4E0D\u5B58\u5728");
        return;
      }
      let updated = false;
      await this.app.vault.process(file, (content) => {
        const lines = content.split("\n");
        const index = this.findTaskLine(lines, current);
        if (index < 0) return content;
        const ending = lines[index].endsWith("\r") ? "\r" : "";
        const base = (ending ? lines[index].slice(0, -1) : lines[index]).replace(FOCUS_MARKER, "");
        lines[index] = (selected ? `${base} <!-- deck-focus:${today} -->` : base) + ending;
        updated = true;
        return lines.join("\n");
      });
      if (!updated) new import_obsidian.Notice("\u5F85\u529E\u5DF2\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9");
      await this.scanVaultTasks();
    } finally {
      this.focusBusy = false;
    }
  }
  async requestSource(url, accept) {
    const attempts = [
      {
        Accept: accept,
        "Cache-Control": "no-cache",
        "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1"
      },
      { Accept: accept },
      {}
    ];
    let lastError;
    for (const headers of attempts) {
      try {
        const response = await (0, import_obsidian.requestUrl)({ url, method: "GET", headers });
        if (response.status >= 400 || !response.text.trim()) throw new Error(`HTTP ${response.status}`);
        return response.text;
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError instanceof Error ? lastError : new Error("\u65E0\u6CD5\u8BBF\u95EE\u6E90\u7AD9");
  }
  async addTask(text, priority, dueDate) {
    if (dueDate && !validDateKey(dueDate)) throw new Error("Invalid due date");
    const path = this.asMarkdownPath(this.data.settings.taskInboxPath);
    const file = await this.getOrCreateFile(path, "# \u5F85\u529E\u6536\u96C6\n");
    const createdDate = dateKey(/* @__PURE__ */ new Date());
    await this.app.vault.process(file, (content) => content + (content.includes("\r\n") ? "\r\n" : "\n") + `- [ ] ${text.replace(/\n/g, " ")}\uFF08\u521B\u5EFA\uFF1A${createdDate}\uFF09${dueDate ? ` <!-- deck-due:${dueDate} -->` : ""} <!-- qj:${priority} created:${createdDate} -->`);
    await this.scanVaultTasks();
  }
  async setTaskDue(task, due) {
    if (due !== null && !validDateKey(due)) throw new Error("Invalid due date");
    if (this.focusBusy || this.completingTask) {
      new import_obsidian.Notice("\u6B63\u5728\u66F4\u65B0\u5F85\u529E\uFF0C\u8BF7\u7A0D\u5019");
      return;
    }
    this.focusBusy = true;
    try {
      await this.changeTaskLine(task, (line) => setDueMarker(line, due));
    } finally {
      this.focusBusy = false;
    }
  }
  async updateTask(task, changes) {
    await this.changeTaskLine(task, (line) => {
      var _a;
      const ending = line.endsWith("\r") ? "\r" : "";
      const raw = ending ? line.slice(0, -1) : line;
      const focus = (_a = raw.match(FOCUS_MARKER)) == null ? void 0 : _a[1];
      let next = raw.replace(FOCUS_MARKER, "");
      if (changes.priority) {
        next = next.replace(/\s*<!--\s*qj:(?:urgent|later)(?:\s+created:\d{4}-\d{2}-\d{2})?\s*-->\s*$/, "");
        next += ` <!-- qj:${changes.priority} created:${task.createdDate} -->`;
      }
      return (focus ? `${next} <!-- deck-focus:${focus} -->` : next) + ending;
    });
  }
  async completeTask(task) {
    if (this.completingTask || this.focusBusy) {
      new import_obsidian.Notice("\u6B63\u5728\u66F4\u65B0\u5F85\u529E\uFF0C\u8BF7\u7A0D\u5019");
      return;
    }
    this.completingTask = true;
    try {
      const source = this.app.vault.getAbstractFileByPath(task.path);
      if (!(source instanceof import_obsidian.TFile)) {
        new import_obsidian.Notice("\u627E\u4E0D\u5230\u5F85\u529E\u7684\u6765\u6E90\u7B14\u8BB0");
        return;
      }
      const original = await this.app.vault.read(source);
      if (this.findTaskLine(original.split("\n"), task) < 0) {
        new import_obsidian.Notice("\u5F85\u529E\u5DF2\u5B8C\u6210\u6216\u6765\u6E90\u5185\u5BB9\u5DF2\u53D8\u5316\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5");
        await this.scanVaultTasks();
        return;
      }
      const completedDate = dateKey(/* @__PURE__ */ new Date());
      const path = this.asMarkdownPath(this.data.settings.completedTasksPath);
      const file = await this.getOrCreateFile(path, "# \u5DF2\u5B8C\u6210\u5F85\u529E\n");
      await this.app.vault.process(file, (content) => content + (content.includes("\r\n") ? "\r\n" : "\n") + `- [x] ${task.text.replace(/\n/g, " ")}${task.dueDate ? `\uFF08\u622A\u6B62\uFF1A${task.dueDate}\uFF09` : ""}\uFF08\u521B\u5EFA\uFF1A${task.createdDate}\uFF1B\u5B8C\u6210\uFF1A${completedDate}\uFF09`);
      try {
        const removed = await this.changeTaskLine(task, () => null);
        if (removed) new import_obsidian.Notice(`\u5DF2\u5F52\u6863\u5230 ${path}`);
        else new import_obsidian.Notice("\u5DF2\u5199\u5165\u5F52\u6863\uFF0C\u4F46\u539F\u5F85\u529E\u53D1\u751F\u53D8\u5316\uFF1B\u8BF7\u68C0\u67E5\u6765\u6E90\u53CA\u5F52\u6863\uFF0C\u907F\u514D\u91CD\u590D\u64CD\u4F5C\u3002", 8e3);
      } catch (error) {
        new import_obsidian.Notice("\u5DF2\u5199\u5165\u5F52\u6863\uFF0C\u4F46\u79FB\u9664\u6765\u6E90\u672A\u786E\u8BA4\uFF1B\u8BF7\u68C0\u67E5\u6765\u6E90\u53CA\u5F52\u6863\uFF0C\u907F\u514D\u91CD\u590D\u64CD\u4F5C\u3002", 8e3);
        throw error;
      }
    } finally {
      this.completingTask = false;
    }
  }
  async deleteTask(task) {
    await this.changeTaskLine(task, () => null);
  }
  async openTaskSource(task) {
    const file = this.app.vault.getAbstractFileByPath(task.path);
    if (!(file instanceof import_obsidian.TFile)) return;
    const leaf = this.app.workspace.getLeaf(false);
    await leaf.openFile(file, { eState: { line: task.lineNumber } });
  }
  async archiveMoment(moment) {
    var _a;
    const created = new Date(moment.createdAt);
    const date = dateKey(created);
    const time = created.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false });
    const title = ((_a = moment.title) == null ? void 0 : _a.trim()) || "\u77AC\u95F4";
    const target = (0, import_obsidian.normalizePath)((moment.targetPath || this.data.settings.defaultArchivePath).trim());
    let path;
    if (target.toLowerCase().endsWith(".md")) {
      path = this.asMarkdownPath(target);
      const file = await this.getOrCreateFile(path, "# \u6BCF\u65E5\u77AC\u95F4\n");
      await this.app.vault.append(file, `
## ${date} ${time} \xB7 ${title}

${moment.text.trim()}
`);
    } else {
      const safeTitle = title.replace(/[\\/:*?"<>|]/g, "-").trim() || "\u77AC\u95F4";
      path = this.asMarkdownPath(`${target}/${date}-${safeTitle}`);
      const existing = this.app.vault.getAbstractFileByPath(path);
      if (existing instanceof import_obsidian.TFile) {
        await this.app.vault.append(existing, `

---

\u521B\u5EFA\u65F6\u95F4\uFF1A${date} ${time}

${moment.text.trim()}
`);
      } else {
        await this.getOrCreateFile(path, `# ${title}

\u521B\u5EFA\u65F6\u95F4\uFF1A${date} ${time}

${moment.text.trim()}
`);
      }
    }
    this.data.moments = this.data.moments.filter((entry) => entry.id !== moment.id);
    await this.persist();
    new import_obsidian.Notice(`\u5DF2\u5F52\u6863\u5230 ${path}`);
  }
  async saveMomentImages(files) {
    const now = /* @__PURE__ */ new Date();
    const folder = (0, import_obsidian.normalizePath)(`_assets/\u6BCF\u65E5\u77AC\u95F4/${dateKey(now)}`);
    let current = "";
    for (const part of folder.split("/")) {
      current = current ? `${current}/${part}` : part;
      if (!this.app.vault.getAbstractFileByPath(current)) await this.app.vault.createFolder(current);
    }
    const links = [];
    for (const [index, file] of files.entries()) {
      const safeName = file.name.replace(/[\\/:*?"<>|]/g, "-").trim() || `\u56FE\u7247-${index + 1}`;
      const dot = safeName.lastIndexOf(".");
      const base = dot > 0 ? safeName.slice(0, dot) : safeName;
      const originalExtension = dot > 0 ? safeName.slice(dot) : ".jpg";
      const compressed = await this.compressMomentImage(file, originalExtension);
      const stamp = `${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}${String(now.getSeconds()).padStart(2, "0")}`;
      let path = (0, import_obsidian.normalizePath)(`${folder}/${stamp}-${base}${compressed.extension}`);
      let suffix = 2;
      while (this.app.vault.getAbstractFileByPath(path)) {
        path = (0, import_obsidian.normalizePath)(`${folder}/${stamp}-${base}-${suffix}${compressed.extension}`);
        suffix += 1;
      }
      await this.app.vault.createBinary(path, compressed.data);
      links.push(`![[${path}]]`);
    }
    return links;
  }
  async compressMomentImage(file, originalExtension) {
    const original = await file.arrayBuffer();
    if (!file.type.startsWith("image/")) return { data: original, extension: originalExtension };
    const objectUrl = URL.createObjectURL(file);
    try {
      const image = await new Promise((resolve, reject) => {
        const element = new Image();
        element.onload = () => resolve(element);
        element.onerror = () => reject(new Error("\u65E0\u6CD5\u8BFB\u53D6\u56FE\u7247"));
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
      let best = null;
      for (const quality of [0.92, 0.88, 0.84, 0.8, 0.76, 0.72]) {
        const candidate = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
        if (!candidate || candidate.size >= file.size) continue;
        if (!best || Math.abs(candidate.size - targetSize) < Math.abs(best.size - targetSize)) best = candidate;
      }
      if (!best) return { data: original, extension: originalExtension };
      return { data: await best.arrayBuffer(), extension: ".jpg" };
    } catch (e) {
      return { data: original, extension: originalExtension };
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }
  async extractQualityContent(rawUrl) {
    var _a, _b;
    const url = new URL(rawUrl);
    if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("\u4E0D\u652F\u6301\u7684\u94FE\u63A5\u534F\u8BAE");
    const source = await this.requestSource(url.toString(), "text/html, application/xhtml+xml, */*");
    const document = new DOMParser().parseFromString(source, "text/html");
    document.querySelectorAll("script, style, noscript, nav, footer, header, form, button, svg, iframe").forEach((element) => element.remove());
    document.querySelectorAll("a[href]").forEach((link) => {
      const href = link.getAttribute("href");
      if (!href) return;
      try {
        link.setAttribute("href", new URL(href, url).toString());
      } catch (e) {
        link.removeAttribute("href");
      }
    });
    const article = document.querySelector("article, main, [role='main'], .post-content, .entry-content, .article-content") || document.body;
    if (!article) throw new Error("\u7F51\u9875\u6CA1\u6709\u53EF\u63D0\u53D6\u5185\u5BB9");
    const extractedImages = [];
    article.querySelectorAll("img").forEach((image, index) => {
      var _a2, _b2, _c, _d;
      const srcset = image.getAttribute("data-srcset") || image.getAttribute("srcset") || ((_b2 = (_a2 = image.closest("picture")) == null ? void 0 : _a2.querySelector("source[data-srcset], source[srcset]")) == null ? void 0 : _b2.getAttribute("data-srcset")) || ((_d = (_c = image.closest("picture")) == null ? void 0 : _c.querySelector("source[srcset]")) == null ? void 0 : _d.getAttribute("srcset"));
      const srcsetSource = srcset == null ? void 0 : srcset.split(",").map((candidate) => candidate.trim().split(/\s+/)[0]).filter(Boolean).pop();
      const source2 = image.getAttribute("data-original") || image.getAttribute("data-lazy-src") || image.getAttribute("data-src") || srcsetSource || image.getAttribute("src");
      if (!source2 || /^(data|blob):/i.test(source2)) {
        image.remove();
        return;
      }
      try {
        const absoluteSource = new URL(source2, url).toString();
        const alt = (image.getAttribute("alt") || image.getAttribute("title") || "\u56FE\u7247").replace(/[\\[\]]/g, "").trim() || "\u56FE\u7247";
        const token = `QJEXTRACTEDIMAGE${index}TOKEN`;
        extractedImages.push({ token, markdown: `![${alt}](<${absoluteSource}>)` });
        image.replaceWith(document.createTextNode(`

${token}

`));
      } catch (e) {
        image.remove();
      }
    });
    const title = ((_b = (_a = document.querySelector("meta[property='og:title']")) == null ? void 0 : _a.getAttribute("content")) == null ? void 0 : _b.trim()) || document.title.trim() || "\u672A\u547D\u540D\u5185\u5BB9";
    let markdown = (0, import_obsidian.htmlToMarkdown)(article);
    extractedImages.forEach(({ token, markdown: imageMarkdown }) => {
      markdown = markdown.split(token).join(imageMarkdown);
    });
    markdown = markdown.replace(/\n{3,}/g, "\n\n").trim();
    if (!markdown) throw new Error("\u7F51\u9875\u6B63\u6587\u4E3A\u7A7A");
    return {
      title,
      content: `> \u6765\u6E90\uFF1A[${url.hostname}](${url.toString()})

${markdown}`
    };
  }
  async saveQualityContent(rawTitle, content) {
    const now = /* @__PURE__ */ new Date();
    const title = rawTitle || `\u4F18\u8D28\u5185\u5BB9-${dateKey(now)}`;
    const safeTitle = title.replace(/[\\/:*?"<>|]/g, "-").trim() || `\u4F18\u8D28\u5185\u5BB9-${dateKey(now)}`;
    const folder = (0, import_obsidian.normalizePath)(this.data.settings.qualityContentFolder.trim() || "11_\u4F18\u8D28\u5185\u5BB9\u6536\u96C6");
    let path = this.asMarkdownPath(`${folder}/${safeTitle}`);
    if (this.app.vault.getAbstractFileByPath(path)) {
      const time = `${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}${String(now.getSeconds()).padStart(2, "0")}`;
      path = this.asMarkdownPath(`${folder}/${safeTitle}-${time}`);
    }
    const file = await this.getOrCreateFile(path, `# ${title}

${content}
`);
    new import_obsidian.Notice(`\u5DF2\u4FDD\u5B58\u5230 ${path}`);
    await this.app.workspace.getLeaf(false).openFile(file);
  }
  async openDailyNote(date) {
    const folder = this.data.settings.dailyNotesFolder.trim();
    const path = this.asMarkdownPath(folder ? `${folder}/${dateKey(date)}` : dateKey(date));
    const file = await this.getOrCreateFile(path, `# ${dateKey(date)}

`);
    await this.app.workspace.getLeaf(false).openFile(file);
  }
  async createQuickNote() {
    const now = /* @__PURE__ */ new Date();
    const stamp = `${dateKey(now)}-${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}${String(now.getSeconds()).padStart(2, "0")}`;
    const file = await this.getOrCreateFile(`\u672A\u547D\u540D-${stamp}.md`, "");
    await this.app.workspace.getLeaf(false).openFile(file);
  }
  async checkReminders() {
    const now = Date.now();
    let changed = false;
    for (const reminder of this.data.reminders) {
      if (reminder.completed || reminder.dueAt > now) continue;
      if (reminder.lastNotifiedAt && (reminder.repeat === "none" || now - reminder.lastNotifiedAt < 6e4)) continue;
      new import_obsidian.Notice(`\u63D0\u9192\uFF1A${reminder.text}`, 1e4);
      reminder.lastNotifiedAt = now;
      changed = true;
      if (reminder.repeat !== "none") {
        const step = reminder.repeat === "daily" ? 864e5 : 6048e5;
        while (reminder.dueAt <= now) reminder.dueAt += step;
        reminder.lastNotifiedAt = void 0;
      }
    }
    if (changed) await this.persist();
  }
  async initializeHome() {
    await this.migrateLegacyTasks();
    await this.scanVaultTasks();
    if (this.data.settings.openOnStartup) await this.openHome();
    await this.checkReminders();
  }
  queueTaskScan() {
    if (this.taskScanTimer !== void 0) window.clearTimeout(this.taskScanTimer);
    this.taskScanTimer = window.setTimeout(() => void this.scanVaultTasks(), 500);
  }
  async scanVaultTasks() {
    const found = [];
    const completed = [];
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
        var _a;
        if (/^\s*(```|~~~)/.test(rawLine)) {
          insideCodeFence = !insideCodeFence;
          return;
        }
        if (insideCodeFence) return;
        const taskLine = rawLine.endsWith("\r") ? rawLine.slice(0, -1) : rawLine;
        const match = taskLine.match(/^\s*[-*+]\s+\[([ xX])\]\s+(.+)$/);
        if (!match) return;
        if (match[1].toLowerCase() === "x") return;
        const focusDate = (_a = rawLine.match(FOCUS_MARKER)) == null ? void 0 : _a[1];
        const metadata = rawLine.match(/<!--\s*qj:(urgent|later)(?:\s+created:(\d{4}-\d{2}-\d{2}))?\s*-->/);
        const priority = (metadata == null ? void 0 : metadata[1]) === "urgent" ? "urgent" : "later";
        const dueDate = getDueDate(rawLine);
        const withoutMetadata = match[2].replace(FOCUS_MARKER, "").replace(TASK_META, "").replace(DUE_MARKER, "").trim();
        const visibleDate = withoutMetadata.match(/（创建：(\d{4}-\d{2}-\d{2})）\s*$/);
        const createdDate = (metadata == null ? void 0 : metadata[2]) || (visibleDate == null ? void 0 : visibleDate[1]) || dateKey(new Date(file.stat.ctime));
        const text = withoutMetadata.replace(/\s*（创建：\d{4}-\d{2}-\d{2}）\s*$/, "").trim();
        found.push({
          id: `${file.path}:${lineNumber}`,
          text,
          priority,
          completed: false,
          path: file.path,
          lineNumber,
          rawLine,
          createdDate,
          focusDate,
          dueDate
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
  async migrateLegacyTasks() {
    if (!this.data.tasks.length) return;
    const path = this.asMarkdownPath(this.data.settings.taskInboxPath);
    const file = await this.getOrCreateFile(path, "# \u5F85\u529E\u6536\u96C6\n");
    const lines = this.data.tasks.map((task) => {
      const createdDate = dateKey(new Date(task.createdAt));
      return `- [${task.completed ? "x" : " "}] ${task.text.replace(/\n/g, " ")}\uFF08\u521B\u5EFA\uFF1A${createdDate}\uFF09 <!-- qj:${task.priority} created:${createdDate} -->`;
    });
    await this.app.vault.append(file, `
${lines.join("\n")}
`);
    this.data.tasks = [];
    await this.saveData(this.data);
  }
  findTaskLine(lines, task) {
    if (lines[task.lineNumber] === task.rawLine) return task.lineNumber;
    const matches = lines.map((line, index) => line === task.rawLine ? index : -1).filter((index) => index >= 0);
    return matches.length === 1 ? matches[0] : -1;
  }
  async changeTaskLine(task, transform) {
    const file = this.app.vault.getAbstractFileByPath(task.path);
    if (!(file instanceof import_obsidian.TFile)) {
      new import_obsidian.Notice("\u627E\u4E0D\u5230\u5F85\u529E\u7684\u6765\u6E90\u7B14\u8BB0");
      return false;
    }
    let changed = false;
    await this.app.vault.process(file, (content) => {
      const lines = content.split("\n");
      const index = this.findTaskLine(lines, task);
      if (index < 0) return content;
      const next = transform(lines[index]);
      if (next === null) lines.splice(index, 1);
      else lines[index] = next;
      changed = true;
      return lines.join("\n");
    });
    if (!changed) new import_obsidian.Notice("\u6765\u6E90\u5185\u5BB9\u5DF2\u53D8\u5316\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5");
    await this.scanVaultTasks();
    return changed;
  }
  refreshViews() {
    this.app.workspace.getLeavesOfType(VIEW_TYPE).forEach((leaf) => {
      const view = leaf.view;
      if (view instanceof QingjianHomeView) view.render();
    });
  }
  asMarkdownPath(path) {
    const trimmed = path.trim().replace(/^\/+/, "");
    return (0, import_obsidian.normalizePath)(trimmed.toLowerCase().endsWith(".md") ? trimmed : `${trimmed}.md`);
  }
  async getOrCreateFile(path, initialContent) {
    const existing = this.app.vault.getAbstractFileByPath(path);
    if (existing instanceof import_obsidian.TFile) return existing;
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
};
