import { build } from 'esbuild';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.join(root, 'dist');
await mkdir(outDir, { recursive: true });

await build({
  entryPoints: [path.join(root, 'src/renderer/app.js')],
  bundle: true,
  minify: false,
  sourcemap: true,
  format: 'iife',
  platform: 'browser',
  target: ['chrome136'],
  outfile: path.join(outDir, 'renderer.js'),
  define: {
    'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV ?? 'production')
  }
});

for (const file of ['index.html', 'styles.css']) {
  await cp(path.join(root, 'src/renderer', file), path.join(outDir, file));
}

const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
await writeFile(path.join(outDir, 'version.json'), JSON.stringify({ version: pkg.version }, null, 2));
console.log(`Renderer built at ${outDir}`);
