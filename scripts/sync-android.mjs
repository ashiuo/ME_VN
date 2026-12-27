import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const androidAssetsDir = path.join(rootDir, 'android', 'app', 'src', 'main', 'assets', 'public');

if (!fs.existsSync(distDir) || !fs.existsSync(path.join(distDir, 'index.html'))) {
  console.error('Error: dist/index.html not found. Run "npm run build" before "npm run android:sync".');
  process.exit(1);
}

fs.rmSync(androidAssetsDir, { recursive: true, force: true });
fs.mkdirSync(androidAssetsDir, { recursive: true });
fs.cpSync(distDir, androidAssetsDir, { recursive: true });

// Ensure copied HTML uses relative asset paths so WebViewAssetLoader resolves them reliably
const indexPath = path.join(androidAssetsDir, 'index.html');
let indexHtml = fs.readFileSync(indexPath, 'utf8');
indexHtml = indexHtml.replace(/(["'])\/assets\//g, '$1./assets/');
fs.writeFileSync(indexPath, indexHtml, 'utf8');

// Verify required runtime assets exist after sync
const requiredFiles = [
  'index.html',
  'assets/aistudio/main_mass-effect-d3f640f0_sillytavern_1ab7a8de.json',
];
for (const rel of requiredFiles) {
  if (!fs.existsSync(path.join(androidAssetsDir, rel))) {
    console.error(`Error: Required runtime asset missing after Android sync: ${rel}`);
    process.exit(1);
  }
}

const imagesDir = path.join(androidAssetsDir, 'src', 'assets', 'images');
if (!fs.existsSync(imagesDir) || fs.readdirSync(imagesDir).length === 0) {
  console.error('Error: Scene image assets missing after Android sync: src/assets/images/');
  process.exit(1);
}

const countFiles = (dir) => {
  let count = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    count += entry.isDirectory() ? countFiles(full) : 1;
  }
  return count;
};

console.log(`Synced ${countFiles(androidAssetsDir)} files from dist/ -> android/app/src/main/assets/public/`);
