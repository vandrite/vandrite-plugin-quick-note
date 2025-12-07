import { Plugin } from '@vandrite/plugin-api';

interface QuickNoteSettings {
  dailyNoteFolder: string;
  quickNoteFolder: string;
  dateFormat: string;
}

const DEFAULT_SETTINGS: QuickNoteSettings = {
  dailyNoteFolder: 'Journal',
  quickNoteFolder: 'Notes',
  dateFormat: 'YYYY-MM-DD',
};

export default class QuickNotePlugin extends Plugin {
  settings: QuickNoteSettings = DEFAULT_SETTINGS;

  async onload(): Promise<void> {
    // Load settings
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());

    // Command: Create Daily Note
    this.addCommand({
      id: 'quick-note:create-daily',
      name: 'Create Daily Note',
      callback: async () => {
        await this.createDailyNote();
      },
    });

    // Command: Create Quick Note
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

    // Register hotkeys
    this.app.hotkeys.register({
      id: 'quick-note:daily',
      keys: 'Mod+Shift+D',
      context: 'global',
      description: 'Create daily note',
      callback: () => this.createDailyNote(),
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
    this.app.hotkeys.unregister('quick-note:quick');
    this.app.hotkeys.unregister('quick-note:timestamp');
  }

  private formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  async createDailyNote(): Promise<void> {
    const today = new Date();
    const dateStr = this.formatDate(today);
    const fileName = `${dateStr}.md`;
    const folderPath = this.settings.dailyNoteFolder;

    // Create folder if needed
    if (!(await this.app.vault.adapter.exists(folderPath))) {
      await this.app.vault.adapter.mkdir(folderPath);
    }

    const filePath = `${folderPath}/${fileName}`;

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
    const content = `# ${dateStr}\n\n## Tasks\n- [ ] \n\n## Notes\n\n`;
    await this.app.vault.create(filePath, content);

    const files = await this.app.vault.getFiles();
    const file = files.find((f) => f.path === filePath);
    if (file) {
      await this.app.workspace.openFile(file);
    }

    this.app.events.trigger('notice', `Created: ${fileName}`);
  }

  async createQuickNote(): Promise<void> {
    const name = await this.app.modals.prompt({
      title: 'Create Quick Note',
      placeholder: 'Note title...',
      confirmText: 'Create',
    });

    if (!name) return;

    const now = new Date();
    const timestamp = now.toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const fileName = `${name}-${timestamp}.md`;
    const folderPath = this.settings.quickNoteFolder;

    if (!(await this.app.vault.adapter.exists(folderPath))) {
      await this.app.vault.adapter.mkdir(folderPath);
    }

    const filePath = `${folderPath}/${fileName}`;
    const content = `# ${name}\n\nCreated: ${now.toLocaleString()}\n\n`;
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
    const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    this.app.editor.insertText(`**${time}** `);
  }
}
