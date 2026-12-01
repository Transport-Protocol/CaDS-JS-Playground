// Production build: one minified, content-hashed bundle instead of loading
// Angular, rxjs (~280 files) and the app module by module through SystemJS.
//
// Run after `tsc` (it emits the decorator metadata Angular's JIT needs):
//   npx tsc && node scripts/build.mjs
//
// Output: dist/app.<hash>.js and index.html generated from index.template.html.

import { build } from 'esbuild';
import { readFile, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

// Inline `templateUrl: '../templates/x.html'` as `template: require(...)`, so the
// templates ship inside the bundle instead of 10 extra requests at runtime.
const inlineTemplates = {
  name: 'inline-templates',
  setup(b) {
    b.onLoad({ filter: /[\\/]app[\\/][^\\/]+\.js$/ }, async (args) => {
      const src = await readFile(args.path, 'utf8');
      return {
        contents: src.replace(/templateUrl:\s*(['"])([^'"]+\.html)\1/g, 'template: require($1$2$1)'),
        loader: 'js',
      };
    });
  },
};

await rm(path.join(root, 'dist'), { recursive: true, force: true });

const result = await build({
  absWorkingDir: root,
  stdin: {
    // Order matters: Reflect metadata and zone.js must exist before Angular loads.
    contents: "require('reflect-metadata'); require('zone.js'); require('./app/main.js');",
    resolveDir: root,
    sourcefile: 'entry.js',
  },
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2017'],
  loader: { '.html': 'text' },
  // Bundle tsc's output, not the .ts sources next to it: esbuild does not emit
  // the design:paramtypes metadata Angular's JIT dependency injection reads.
  resolveExtensions: ['.js', '.json'],
  // Angular's ES2015 builds instead of the UMD bundles `main` points to.
  mainFields: ['es2015', 'module', 'main'],
  plugins: [inlineTemplates],
  entryNames: 'app.[hash]',
  outdir: 'dist',
  write: true,
  metafile: true,
  legalComments: 'none',
  logLevel: 'warning',
});

const bundle = Object.keys(result.metafile.outputs).find((f) => f.endsWith('.js'));
const bytes = result.metafile.outputs[bundle].bytes;

const template = await readFile(path.join(root, 'index.template.html'), 'utf8');
if (!template.includes('{{BUNDLE}}') || !template.includes('{{CSS}}')) throw new Error('index.template.html lacks {{BUNDLE}} or {{CSS}}');
// cads.css is cached for 7 days; a content hash in its URL makes changes visible at once.
const css = await readFile(path.join(root, 'css', 'cads.css'));
const cssVersion = createHash('sha256').update(css).digest('hex').slice(0, 10);
await writeFile(
  path.join(root, 'index.html'),
  template.replace('{{BUNDLE}}', '/' + bundle).replace('{{CSS}}', '/css/cads.css?v=' + cssVersion),
);

console.log(`built ${bundle} (${(bytes / 1024).toFixed(0)} KB) and index.html`);
