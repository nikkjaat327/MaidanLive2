import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const colorsFile = path.join(rootDir, 'src', 'theme', 'colors.ts');
const colorsText = fs.readFileSync(colorsFile, 'utf8');
const colorBlockMatch = colorsText.match(/COLORS\s*=\s*\{([\s\S]*?)\}/);
if (!colorBlockMatch) {
  console.error('ERROR: Could not parse COLORS tokens from src/theme/colors.ts');
  process.exit(1);
}
const validColors = new Set([...colorBlockMatch[1].matchAll(/(\w+)\s*:/g)].map((m) => m[1]));

const files = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      files.push(full);
    }
  }
}

walk(path.join(rootDir, 'app'));
walk(path.join(rootDir, 'src'));

const errors = [];
const bannedPatterns = [
  { regex: /@ts-ignore\b/, message: 'Avoid @ts-ignore; fix the underlying type error.' },
  { regex: /@ts-nocheck\b/, message: 'Avoid @ts-nocheck; keep strict TypeScript enabled.' },
  { regex: /\bwindow\.alert\s*\(/, message: 'Use in-app modal/banner instead of window.alert().' },
  { regex: /\bwindow\.open\s*\(/, message: 'Use Linking.openURL() instead of window.open().' },
];

for (const file of files) {
  const rel = path.relative(rootDir, file).replace(/\\/g, '/');
  const txt = fs.readFileSync(file, 'utf8');

  for (const match of txt.matchAll(/from\s+['"](\.[^'"]+)['"]/g)) {
    const target = match[1];
    const base = path.resolve(path.dirname(file), target);
    const exists = ['', '.ts', '.tsx', '.js', '.jsx', '/index.ts', '/index.tsx'].some((ext) =>
      fs.existsSync(base + ext)
    );
    if (!exists) {
      errors.push(`${rel}: Broken relative import "${target}"`);
    }
  }

  for (const match of txt.matchAll(/COLORS\.(\w+)/g)) {
    if (!validColors.has(match[1])) {
      errors.push(`${rel}: Unknown theme token "COLORS.${match[1]}"`);
    }
  }

  for (const rule of bannedPatterns) {
    if (rule.regex.test(txt)) {
      errors.push(`${rel}: ${rule.message}`);
    }
  }
}

if (errors.length > 0) {
  console.error(`Mobile lint failed with ${errors.length} issue(s):`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(`Mobile lint passed (${files.length} TS/TSX files checked, 0 issues).`);
