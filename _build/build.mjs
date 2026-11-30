import { build } from 'esbuild';
const common = { bundle: true, minify: true, target: ['es2019'], legalComments: 'eof', logLevel: 'info' };
await build({ ...common, entryPoints: ['src/cine.js'], outfile: '../js/cine.js', format: 'esm', target: ['es2020'] });
await build({ ...common, entryPoints: ['src/motion.js'], outfile: '../js/motion.js', format: 'iife' });
