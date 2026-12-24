// src → dist. dist is committed, so projects can install from git without building.
import { build } from 'esbuild';
import { readFileSync, rmSync } from 'node:fs';

const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url)));
const banner = `/*! Pixel UI ${version}. Includes Fylgja CSS (MIT, fylgja.dev) and fonts under the SIL OFL 1.1. */`;
const common = { bundle: true, minify: true, target: 'esnext', logLevel: 'warning' };

rmSync('dist', { recursive: true, force: true });
await build({ ...common, entryPoints: { ui: 'src/index.css' }, outdir: 'dist', loader: { '.woff2': 'file' }, assetNames: 'fonts/[name]', banner: { css: banner } });
await build({ ...common, entryPoints: ['src/ui.js'], outfile: 'dist/ui.js', format: 'esm', banner: { js: banner } });
await build({ ...common, entryPoints: ['src/ui.js'], outfile: 'dist/ui.global.js', format: 'iife', globalName: 'ui', banner: { js: banner } });
console.log(`Built ${version}`);
