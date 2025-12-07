const fs = require('fs');
const path = require('path');
const archiver = require('archiver');

const manifest = require('../manifest.json');
const version = manifest.version;
const pluginId = manifest.id;

const releaseDir = path.join(__dirname, '..', 'releases');
const zipName = `${pluginId}-${version}.zip`;
const zipPath = path.join(releaseDir, zipName);

if (!fs.existsSync(releaseDir)) {
  fs.mkdirSync(releaseDir, { recursive: true });
}

const output = fs.createWriteStream(zipPath);
const archive = archiver('zip', { zlib: { level: 9 } });

output.on('close', () => {
  console.log(`✅ Created ${zipName} (${archive.pointer()} bytes)`);
  console.log(`📦 Ready to upload to GitHub releases!`);
});

archive.on('error', (err) => {
  throw err;
});

archive.pipe(output);

archive.file('manifest.json', { name: 'manifest.json' });
archive.file('main.js', { name: 'main.js' });
archive.file('README.md', { name: 'README.md' });

archive.finalize();
