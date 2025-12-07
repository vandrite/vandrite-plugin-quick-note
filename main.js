"use strict";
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

// src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => QuickNotePlugin
});
module.exports = __toCommonJS(main_exports);
var import_plugin_api = require("@vandrite/plugin-api");
var DEFAULT_SETTINGS = {
  dailyNoteFolder: "Journal",
  quickNoteFolder: "Notes",
  dateFormat: "YYYY-MM-DD"
};
var QuickNotePlugin = class extends import_plugin_api.Plugin {
  constructor() {
    super(...arguments);
    this.settings = DEFAULT_SETTINGS;
  }
  async onload() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
    this.addCommand({
      id: "quick-note:create-daily",
      name: "Create Daily Note",
      callback: async () => {
        await this.createDailyNote();
      }
    });
    this.addCommand({
      id: "quick-note:create-quick",
      name: "Create Quick Note",
      callback: async () => {
        await this.createQuickNote();
      }
    });
    this.addCommand({
      id: "quick-note:insert-timestamp",
      name: "Insert Timestamp",
      callback: () => {
        this.insertTimestamp();
      }
    });
    this.app.hotkeys.register({
      id: "quick-note:daily",
      keys: "Mod+Shift+D",
      context: "global",
      description: "Create daily note",
      callback: () => this.createDailyNote()
    });
    this.app.hotkeys.register({
      id: "quick-note:quick",
      keys: "Mod+Shift+N",
      context: "global",
      description: "Create quick note",
      callback: () => this.createQuickNote()
    });
    this.app.hotkeys.register({
      id: "quick-note:timestamp",
      keys: "Mod+Shift+T",
      context: "editor",
      description: "Insert timestamp",
      callback: () => this.insertTimestamp()
    });
    this.app.events.trigger("notice", "Quick Note plugin loaded!");
  }
  onunload() {
    this.app.hotkeys.unregister("quick-note:daily");
    this.app.hotkeys.unregister("quick-note:quick");
    this.app.hotkeys.unregister("quick-note:timestamp");
  }
  formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  async createDailyNote() {
    const today = /* @__PURE__ */ new Date();
    const dateStr = this.formatDate(today);
    const fileName = `${dateStr}.md`;
    const folderPath = this.settings.dailyNoteFolder;
    if (!await this.app.vault.adapter.exists(folderPath)) {
      await this.app.vault.adapter.mkdir(folderPath);
    }
    const filePath = `${folderPath}/${fileName}`;
    if (await this.app.vault.adapter.exists(filePath)) {
      const files2 = await this.app.vault.getFiles();
      const file2 = files2.find((f) => f.path === filePath);
      if (file2) {
        await this.app.workspace.openFile(file2);
      }
      return;
    }
    const content = `# ${dateStr}

## Tasks
- [ ] 

## Notes

`;
    await this.app.vault.create(filePath, content);
    const files = await this.app.vault.getFiles();
    const file = files.find((f) => f.path === filePath);
    if (file) {
      await this.app.workspace.openFile(file);
    }
    this.app.events.trigger("notice", `Created: ${fileName}`);
  }
  async createQuickNote() {
    const name = await this.app.modals.prompt({
      title: "Create Quick Note",
      placeholder: "Note title...",
      confirmText: "Create"
    });
    if (!name)
      return;
    const now = /* @__PURE__ */ new Date();
    const timestamp = now.toISOString().replace(/[:.]/g, "-").slice(0, 19);
    const fileName = `${name}-${timestamp}.md`;
    const folderPath = this.settings.quickNoteFolder;
    if (!await this.app.vault.adapter.exists(folderPath)) {
      await this.app.vault.adapter.mkdir(folderPath);
    }
    const filePath = `${folderPath}/${fileName}`;
    const content = `# ${name}

Created: ${now.toLocaleString()}

`;
    await this.app.vault.create(filePath, content);
    const files = await this.app.vault.getFiles();
    const file = files.find((f) => f.path === filePath);
    if (file) {
      await this.app.workspace.openFile(file);
    }
    this.app.events.trigger("notice", `Created: ${fileName}`);
  }
  insertTimestamp() {
    if (!this.app.editor.isEditorAvailable()) {
      this.app.events.trigger("notice", "No editor active");
      return;
    }
    const now = /* @__PURE__ */ new Date();
    const time = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    this.app.editor.insertText(`**${time}** `);
  }
};
