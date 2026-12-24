// Keeps CSS, docs and examples in step, and dist in step with src.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';

const read = (dir, ext) => readdirSync(dir).filter((f) => ext.test(f)).map((f) => readFileSync(`${dir}/${f}`, 'utf8')).join('\n');
const names = (text, re) => new Set([...text.matchAll(re)].map((m) => m[1]));
const defined = names(read('src', /\.css$/), /\.(ui-[a-z-]+)/g);
const inHtml = (html) => new Set([...html.matchAll(/class(?:Name)?=["'`]([^"'`]+)/g)].flatMap((m) => m[1].match(/ui-[a-z-]+/g) ?? []));
const docs = inHtml(readFileSync('index.html', 'utf8'));
const used = new Set([...docs, ...inHtml(read('examples', /\.(html|js)$/))]);

const problems = [
  ...[...used].filter((c) => !defined.has(c)).map((c) => `used but not defined: ${c}`),
  ...[...defined].filter((c) => !docs.has(c) && c !== 'ui-toast').map((c) => `not shown in index.html: ${c}`),
];
const snapshot = () => ['ui.css', 'ui.js', 'ui.global.js'].map((f) => readFileSync(`dist/${f}`, 'utf8')).join();
const before = snapshot();
execFileSync('node', ['scripts/build.mjs']);
if (snapshot() !== before) problems.push('dist was out of date (rebuilt now, commit it)');

if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`${defined.size} classes, all documented. dist is up to date.`);
