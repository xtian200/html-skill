import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(new URL('../skills/html/', import.meta.url));
const home = path.resolve(process.env.CODEX_HOME || path.join(os.homedir(), '.codex'));
const parent = path.join(home, 'skills');
const target = path.join(parent, 'html');

// Only install a complete skill. In particular, never copy reports or npm dependencies.
for (const file of ['SKILL.md', 'scripts/tune.mjs', 'scripts/verify.mjs', 'references/verification.md']) {
  if (!fs.statSync(path.join(source, file)).isFile()) throw Error('缺少文件 ' + file);
}
if (target.startsWith(source)) throw Error('请把 CODEX_HOME 设在技能源码目录之外。');
fs.mkdirSync(parent, { recursive: true });
try {
  fs.mkdirSync(target);
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
  console.error('目标已存在，未写入任何技能文件。', target);
  console.error('如果已经安装，可直接在 Codex 输入 $html。更新前请将旧目录移到 skills 之外备份。');
  process.exit(1);
}
for (const entry of ['scripts', 'references', 'SKILL.md']) {
  fs.cpSync(path.join(source, entry), path.join(target, entry), {
    recursive: true, force: false, errorOnExist: true
  });
}
console.log('已安装到', target);
console.log('在 Codex 新对话中输入 $html 和网页需求。若列表未刷新，请重启 Codex。');
