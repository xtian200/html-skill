import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repo = fileURLToPath(new URL('../', import.meta.url));
const scripts = path.join(repo, 'skills/html/scripts');
const sample = path.join(repo, 'examples/reader');
const [command, ...args] = process.argv.slice(2);
const port = args.length ? Number(args[1]) : 4173;
if (!['serve', 'test', 'build'].includes(command) ||
    (args.length && (command !== 'serve' || args.length !== 2 || args[0] !== '--port')) ||
    !Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('用法  npm start [-- --port 4174]  |  npm run build  |  npm test');
  process.exit(1);
}

function run(name, argv, env = {}) {
  const result = spawnSync(process.execPath, [path.join(scripts, name), ...argv], {
    cwd: repo, stdio: 'inherit', env: { ...process.env, ...env }
  });
  if (result.error) throw result.error;
  return result.status === 0;
}

const output = path.join(repo, 'reports');
fs.mkdirSync(output, { recursive: true });
const dir = fs.mkdtempSync(path.join(output, command + '-'));
const base = path.join(sample, 'base.html');
const modes = ['preview', 'personal'];
const pages = new Map([['/base', base]]);
for (const mode of modes) {
  const root = path.join(dir, mode);
  fs.mkdirSync(root);
  const page = path.join(root, 'index.html');
  if (!run('tune.mjs', [mode, base, path.join(sample, 'choices.json'), page])) process.exit(1);
  pages.set('/' + mode, page);
  console.log(mode, pathToFileURL(page).href);
}

if (command === 'test') {
  for (const mode of modes) {
    const report = path.join(dir, mode + '-checks');
    const ok = run('verify.mjs', [
      path.join(dir, mode), 'index.html', report, path.join(sample, 'suite.mjs')
    ], { HTML_READER_MODE: mode, HTML_VERIFY_TOOLS: repo });
    console.log(mode, ok ? '通过' : '未通过或有未验证项', path.join(report, 'report.json'));
    if (!ok) process.exitCode = 1;
  }
}

if (command === 'serve') {
  // Serve only the three named pages, never an arbitrary path on disk.
  pages.set('/', pages.get('/preview'));
  const server = http.createServer((request, response) => {
    const route = request.url.split('?')[0];
    const page = pages.get(route);
    if (!page || request.method !== 'GET') {
      response.writeHead(route === '/favicon.ico' ? 204 : 404).end();
      return;
    }
    response.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store'
    });
    response.end(fs.readFileSync(page));
  });
  server.on('error', error => {
    console.error(error.code === 'EADDRINUSE' ? '端口被占用，可运行 npm start -- --port ' + (port === 4174 ? 4175 : 4174) : error.message);
    process.exitCode = 1;
  });
  server.listen(port, '127.0.0.1', () => {
    const host = 'http://127.0.0.1:' + port;
    console.log('浏览器打开以下任一地址，按 Ctrl+C 停止服务。');
    console.log('比较设计  ' + host + '/\n保留设置  ' + host + '/personal\n基础页面  ' + host + '/base');
  });
}
