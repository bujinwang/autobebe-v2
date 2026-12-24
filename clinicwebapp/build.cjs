'use strict';
const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');
const watch = process.argv.includes('--watch');
if (watch && fs.existsSync('.env.local')) process.loadEnvFile('.env.local');
const mode = watch ? 'development' : 'production';
const env = require('node:util').parseEnv(fs.readFileSync(watch ? '.env' : '.env.production', 'utf8'));
const api = (watch && process.env.REACT_APP_API_URL) || env.REACT_APP_API_URL;
const out = path.join(__dirname, 'build');
const template = fs.readFileSync('public/index.html','utf8').replaceAll('%PUBLIC_URL%', '');
if (!api || (!watch && api !== 'https://api.autobebesys.com/api')) throw new Error('Incorrect API origin');
const html = {
  name: 'site-html',
  setup(build) {
    build.onEnd(({ errors, metafile }) => {
      if (errors.length) return;
      const files = Object.entries(metafile.outputs);
      const [main, entry] = files.find(([, file]) => file.entryPoint === 'src/index.tsx');
      const bundle = files.filter(([file]) => file.endsWith('.js')).map(([file]) => fs.readFileSync(file, 'utf8')).join('\n');
      for (const marker of ['Ask about a project', '/api/project-chat', 'Start DeepSeek chat', api]) {
        if (!bundle.includes(marker)) throw new Error('Missing required website feature: ' + marker);
      }
      const url = file => '/' + path.relative(out, file).split(path.sep).join('/');
      const tags = '<link rel="stylesheet" href="' + url(entry.cssBundle) + '">' +
        '<script type="module" src="' + url(main) + '"></script>';
      fs.writeFileSync(path.join(out, 'index.html'), template.replace('</head>', tags + '</head>'));
    });
  },
};
async function run() {
  fs.rmSync(out, { recursive: true, force: true });
  fs.cpSync('public', out, {recursive:true});
  const options = {
    entryPoints: ['src/index.tsx'], bundle: true, splitting: true, format: 'esm',
    platform: 'browser', target: ['es2020'], outdir: out, minify: !watch, metafile: true,
    entryNames: 'static/js/main.[hash]', chunkNames: 'static/js/[name].[hash]',
    assetNames: 'static/media/[name].[hash]', publicPath: '/', legalComments: 'external',
    loader: { '.woff2': 'file', '.woff': 'file', '.webp': 'file', '.svg': 'file' },
    define: { 'process.env.NODE_ENV': JSON.stringify(mode), 'process.env.REACT_APP_API_URL': JSON.stringify(api) },
    plugins: [html], logLevel: 'info',
  };
  if (!watch) return esbuild.build(options);
  const ctx = await esbuild.context(options);
  await ctx.rebuild();
  await ctx.watch();
  require('./server').listen(Number(process.env.PORT || env.PORT || 3001), '127.0.0.1');
}
run().catch(error => { console.error(error.message); process.exitCode = 1; });
