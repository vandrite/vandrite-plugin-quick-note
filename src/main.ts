import { Plugin } from '@vandrite/plugin-api';

interface QuickNoteSettings {
  dailyNoteFolder: string;
  quickNoteFolder: string;
  dateFormat: string;
  captureTemplate: string;
}

const DEFAULT_SETTINGS: QuickNoteSettings = {
  dailyNoteFolder: 'Daily Notes',
  quickNoteFolder: 'Notes',
  dateFormat: 'YYYY-MM-DD',
  captureTemplate: '- **{time}** {text}',
};

export default class QuickNotePlugin extends Plugin {
  settings: QuickNoteSettings = DEFAULT_SETTINGS;

  async onload(): Promise<void> {
    // Load settings
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());

    // Command: Create/Open Daily Note
    this.addCommand({
      id: 'quick-note:create-daily',
      name: "Open Today's Daily Note",
      callback: async () => {
        await this.openOrCreateDailyNote();
      },
    });

    // Command: Quick Capture to Daily Note
    this.addCommand({
      id: 'quick-note:capture',
      name: 'Quick Capture to Daily Note',
      callback: async () => {
        await this.quickCapture();
      },
    });

    // Command: Create Quick Note (standalone)
    this.addCommand({
      id: 'quick-note:create-quick',
      name: 'Create Quick Note',
      callback: async () => {
        await this.createQuickNote();
      },
    });

    // Command: Insert Timestamp
    this.addCommand({
      id: 'quick-note:insert-timestamp',
      name: 'Insert Timestamp',
      callback: () => {
        this.insertTimestamp();
      },
    });

    // Command: Append to Daily Note
    this.addCommand({
      id: 'quick-note:append-daily',
      name: 'Append to Daily Note',
      callback: async () => {
        await this.appendToDailyNote();
      },
    });

    // Register hotkeys
    this.app.hotkeys.register({
      id: 'quick-note:daily',
      keys: 'Mod+Shift+D',
      context: 'global',
      description: "Open today's daily note",
      callback: () => this.openOrCreateDailyNote(),
    });

    this.app.hotkeys.register({
      id: 'quick-note:capture',
      keys: 'Mod+Shift+C',
      context: 'global',
      description: 'Quick capture to daily note',
      callback: () => this.quickCapture(),
    });

    this.app.hotkeys.register({
      id: 'quick-note:quick',
      keys: 'Mod+Shift+N',
      context: 'global',
      description: 'Create quick note',
      callback: () => this.createQuickNote(),
    });

    this.app.hotkeys.register({
      id: 'quick-note:timestamp',
      keys: 'Mod+Shift+T',
      context: 'editor',
      description: 'Insert timestamp',
      callback: () => this.insertTimestamp(),
    });

    this.app.events.trigger('notice', 'Quick Note plugin loaded!');
  }

  onunload(): void {
    this.app.hotkeys.unregister('quick-note:daily');
    this.app.hotkeys.unregister('quick-note:capture');
    this.app.hotkeys.unregister('quick-note:quick');
    this.app.hotkeys.unregister('quick-note:timestamp');
  }

  private formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private formatDateTime(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  }

  private formatTime(date: Date): string {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  private getDailyNotePath(): string {
    const today = new Date();
    const dateStr = this.formatDate(today);
    return `${this.settings.dailyNoteFolder}/${dateStr}.md`;
  }

  private createDailyNoteContent(date: Date): string {
    const dateTimeStr = this.formatDateTime(date);
    return `---
date: ${dateTimeStr}
---

`;
  }

  async openOrCreateDailyNote(): Promise<void> {
    const folderPath = this.settings.dailyNoteFolder;
    const filePath = this.getDailyNotePath();

    // Create folder if needed
    if (!(await this.app.vault.adapter.exists(folderPath))) {
      await this.app.vault.adapter.mkdir(folderPath);
    }

    // Check if already exists
    if (await this.app.vault.adapter.exists(filePath)) {
      const files = await this.app.vault.getFiles();
      const file = files.find((f) => f.path === filePath);
      if (file) {
        await this.app.workspace.openFile(file);
      }
      return;
    }

    // Create new daily note
    const content = this.createDailyNoteContent(new Date());
    await this.app.vault.create(filePath, content);

    const files = await this.app.vault.getFiles();
    const file = files.find((f) => f.path === filePath);
    if (file) {
      await this.app.workspace.openFile(file);
    }

    this.app.events.trigger('notice', `Created today's daily note`);
  }

  async quickCapture(): Promise<void> {
    const text = await this.app.modals.prompt({
      title: '📝 Quick Capture',
      placeholder: "What's on your mind?",
      confirmText: 'Capture',
    });

    if (!text) return;

    await this.appendTextToDailyNote(text);
    this.app.events.trigger('notice', 'Captured to daily note ✓');
  }

  async appendToDailyNote(): Promise<void> {
    // Get selected text or prompt for text
    let text = '';

    if (this.app.editor.isEditorAvailable()) {
      text = this.app.editor.getSelectedText() || '';
    }

    if (!text) {
      text =
        (await this.app.modals.prompt({
          title: '📝 Append to Daily Note',
          placeholder: 'Enter text to append...',
          confirmText: 'Append',
        })) || '';
    }

    if (!text) return;

    await this.appendTextToDailyNote(text);
    this.app.events.trigger('notice', 'Appended to daily note ✓');
  }

  private async appendTextToDailyNote(text: string): Promise<void> {
    const folderPath = this.settings.dailyNoteFolder;
    const filePath = this.getDailyNotePath();

    // Create folder if needed
    if (!(await this.app.vault.adapter.exists(folderPath))) {
      await this.app.vault.adapter.mkdir(folderPath);
    }

    const now = new Date();
    const timeStr = this.formatTime(now);

    // Format the entry using template
    const entry = this.settings.captureTemplate.replace('{time}', timeStr).replace('{text}', text);

    // Check if file exists
    if (await this.app.vault.adapter.exists(filePath)) {
      // Append to existing file
      const files = await this.app.vault.getFiles();
      const file = files.find((f) => f.path === filePath);
      if (file) {
        const content = await this.app.vault.read(file);
        const newContent = content.trimEnd() + '\n\n' + entry + '\n';
        await this.app.vault.modify(file, newContent);
      }
    } else {
      // Create new file with the entry
      const content = this.createDailyNoteContent(now) + entry + '\n';
      await this.app.vault.create(filePath, content);
    }
  }

  async createQuickNote(): Promise<void> {
    const name = await this.app.modals.prompt({
      title: '📓 Create Quick Note',
      placeholder: 'Note title...',
      confirmText: 'Create',
    });

    if (!name) return;

    const now = new Date();
    const dateStr = this.formatDate(now);
    const timeStr = this.formatTime(now);
    const fileName = `${name}.md`;
    const folderPath = this.settings.quickNoteFolder;

    if (!(await this.app.vault.adapter.exists(folderPath))) {
      await this.app.vault.adapter.mkdir(folderPath);
    }

    const filePath = `${folderPath}/${fileName}`;

    // Check if file already exists
    if (await this.app.vault.adapter.exists(filePath)) {
      this.app.events.trigger('notice', `Note "${name}" already exists`);
      const files = await this.app.vault.getFiles();
      const file = files.find((f) => f.path === filePath);
      if (file) {
        await this.app.workspace.openFile(file);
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

    this.app.events.trigger('notice', `Created: ${fileName}`);
  }

  insertTimestamp(): void {
    if (!this.app.editor.isEditorAvailable()) {
      this.app.events.trigger('notice', 'No editor active');
      return;
    }

    const now = new Date();
    const time = this.formatTime(now);
    this.app.editor.insertText(`**${time}** `);
  }
}
