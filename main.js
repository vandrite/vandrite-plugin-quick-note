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
  dailyNoteFolder: "Daily Notes",
  quickNoteFolder: "Notes",
  dateFormat: "YYYY-MM-DD",
  captureTemplate: "- **{time}** {text}"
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
      name: "Open Today's Daily Note",
      callback: async () => {
        await this.openOrCreateDailyNote();
      }
    });
    this.addCommand({
      id: "quick-note:capture",
      name: "Quick Capture to Daily Note",
      callback: async () => {
        await this.quickCapture();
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
    this.addCommand({
      id: "quick-note:append-daily",
      name: "Append to Daily Note",
      callback: async () => {
        await this.appendToDailyNote();
      }
    });
    this.app.hotkeys.register({
      id: "quick-note:daily",
      keys: "Mod+Shift+D",
      context: "global",
      description: "Open today's daily note",
      callback: () => this.openOrCreateDailyNote()
    });
    this.app.hotkeys.register({
      id: "quick-note:capture",
      keys: "Mod+Shift+C",
      context: "global",
      description: "Quick capture to daily note",
      callback: () => this.quickCapture()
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
    this.app.hotkeys.unregister("quick-note:capture");
    this.app.hotkeys.unregister("quick-note:quick");
    this.app.hotkeys.unregister("quick-note:timestamp");
  }
  formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  formatDateTime(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  }
  formatTime(date) {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  getDailyNotePath() {
    const today = /* @__PURE__ */ new Date();
    const dateStr = this.formatDate(today);
    return `${this.settings.dailyNoteFolder}/${dateStr}.md`;
  }
  createDailyNoteContent(date) {
    const dateTimeStr = this.formatDateTime(date);
    return `---
date: ${dateTimeStr}
---

`;
  }
  async openOrCreateDailyNote() {
    const folderPath = this.settings.dailyNoteFolder;
    const filePath = this.getDailyNotePath();
    if (!await this.app.vault.adapter.exists(folderPath)) {
      await this.app.vault.adapter.mkdir(folderPath);
    }
    if (await this.app.vault.adapter.exists(filePath)) {
      const files2 = await this.app.vault.getFiles();
      const file2 = files2.find((f) => f.path === filePath);
      if (file2) {
        await this.app.workspace.openFile(file2);
      }
      return;
    }
    const content = this.createDailyNoteContent(/* @__PURE__ */ new Date());
    await this.app.vault.create(filePath, content);
    const files = await this.app.vault.getFiles();
    const file = files.find((f) => f.path === filePath);
    if (file) {
      await this.app.workspace.openFile(file);
    }
    this.app.events.trigger("notice", `Created today's daily note`);
  }
  async quickCapture() {
    const text = await this.app.modals.prompt({
      title: "\u{1F4DD} Quick Capture",
      placeholder: "What's on your mind?",
      confirmText: "Capture"
    });
    if (!text)
      return;
    await this.appendTextToDailyNote(text);
    this.app.events.trigger("notice", "Captured to daily note \u2713");
  }
  async appendToDailyNote() {
    let text = "";
    if (this.app.editor.isEditorAvailable()) {
      text = this.app.editor.getSelectedText() || "";
    }
    if (!text) {
      text = await this.app.modals.prompt({
        title: "\u{1F4DD} Append to Daily Note",
        placeholder: "Enter text to append...",
        confirmText: "Append"
      }) || "";
    }
    if (!text)
      return;
    await this.appendTextToDailyNote(text);
    this.app.events.trigger("notice", "Appended to daily note \u2713");
  }
  async appendTextToDailyNote(text) {
    const folderPath = this.settings.dailyNoteFolder;
    const filePath = this.getDailyNotePath();
    if (!await this.app.vault.adapter.exists(folderPath)) {
      await this.app.vault.adapter.mkdir(folderPath);
    }
    const now = /* @__PURE__ */ new Date();
    const timeStr = this.formatTime(now);
    const entry = this.settings.captureTemplate.replace("{time}", timeStr).replace("{text}", text);
    if (await this.app.vault.adapter.exists(filePath)) {
      const files = await this.app.vault.getFiles();
      const file = files.find((f) => f.path === filePath);
      if (file) {
        const content = await this.app.vault.read(file);
        const newContent = content.trimEnd() + "\n\n" + entry + "\n";
        await this.app.vault.modify(file, newContent);
      }
    } else {
      const content = this.createDailyNoteContent(now) + entry + "\n";
      await this.app.vault.create(filePath, content);
    }
  }
  async createQuickNote() {
    const name = await this.app.modals.prompt({
      title: "\u{1F4D3} Create Quick Note",
      placeholder: "Note title...",
      confirmText: "Create"
    });
    if (!name)
      return;
    const now = /* @__PURE__ */ new Date();
    const dateStr = this.formatDate(now);
    const timeStr = this.formatTime(now);
    const fileName = `${name}.md`;
    const folderPath = this.settings.quickNoteFolder;
    if (!await this.app.vault.adapter.exists(folderPath)) {
      await this.app.vault.adapter.mkdir(folderPath);
    }
    const filePath = `${folderPath}/${fileName}`;
    if (await this.app.vault.adapter.exists(filePath)) {
      this.app.events.trigger("notice", `Note "${name}" already exists`);
      const files2 = await this.app.vault.getFiles();
      const file2 = files2.find((f) => f.path === filePath);
      if (file2) {
        await this.app.workspace.openFile(file2);
      }
      return;
    }
    const content = `---
title: ${name}
created: ${this.formatDateTime(now)}
---

# ${name}

*Created on ${dateStr} at ${timeStr}*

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
    const time = this.formatTime(now);
    this.app.editor.insertText(`**${time}** `);
  }
};
