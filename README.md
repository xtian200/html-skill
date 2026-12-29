# HTML Skill for Codex

用 `$html` 创建网页、优化已有 HTML，或只读审查页面。先把默认页面做好，再按需要加字号、配色或列表疏密等调节。可以让读者保留设置，也可以只在设计预览里试选，最后导出干净的单文件 HTML。

**[在线试用四个案例](https://xtian200.github.io/html-skill/)** · [安装到 Codex](#安装到-codex) · [常用指令](#常用指令)

## 先试用，再对比

无需安装 Codex。打开[阅读页演示](https://xtian200.github.io/html-skill/#read)，分别点三张卡片下的「打开这份定稿」，看看哪些文件带出了作者的随手记。想自己调字号和配色，点「自己调一调」，再选「亲自试用」。

[![同一篇文章下载后重新打开，A 和 B 带出了测试笔记，C 保留夜间大字并清空了笔记。点击进入演示](docs/comparison.png)](https://xtian200.github.io/html-skill/#read)

| 直接进入案例 | 试试这个操作 | 这次看到了什么 |
| --- | --- | --- |
| [创建网页 · 考研阅读看板](https://xtian200.github.io/html-skill/#study) | 完成第一项，再切换到长标题 | C 的推荐卡直接显示已读 65%，长编号也能换行 |
| [实时调节 · 科普阅读页](https://xtian200.github.io/html-skill/#read) | 写一句示例笔记，切到夜间大字，下载后重开 | 三版都保留样式，只有 C 没把笔记写入定稿 |
| [优化网页 · 日常开支簿](https://xtian200.github.io/html-skill/#ledger) | 在只允许正数的账本里查看一笔负数支出 | A、B 继续合计，C 暂停写入并提醒核对 |
| [只读审查 · 团购结算页](https://xtian200.github.io/html-skill/#audit) | 对照失败、重试和成功截图，打开三份审查报告 | 三版都发现了主要问题，C 还列出了恢复流程中缺少的证据 |

**请只输入示例数据。** A 和 B 的阅读定稿会保留试写的笔记。离线使用时，右键[单文件演示](https://raw.githubusercontent.com/xtian200/html-skill/main/docs/index.html)，选择「链接另存为」，保存为 `html-skill-demo.html` 后双击打开（约 13 MB）。

同一模型、同一题面，每组各生成一次。A 未使用 Skill，B 使用旧版说明，C 使用 v1.0.0 说明。浏览器测试由统一脚本执行。结果仅代表这批样本，点击演示中的「怎么测的」可查看方法与限制。

## 快速开始

**已经装好？** 在 Codex 对话框里输入下面这段话，把文件名和需求换成自己的即可。

```text
$html 做一个中文阅读页，保存为 reading.html。先做好默认排版，
再给我一个独立预览，可以调正文字号、切换两套配色、恢复默认和下载定稿。
定稿不要带调节面板。请实测键盘操作和手机布局，告诉我哪些检查没有完成。
```

| 你想做什么 | 从哪里开始 |
| --- | --- |
| 在 Codex 中使用 | [安装一次](#安装到-codex)，然后在对话框输入 `$html` 和需求 |
| 先看看滑块和定稿效果 | 在完整仓库根目录执行 [`npm start`](#运行网页演示) |
| 检查示例有没有坏 | 安装测试依赖后执行 [`npm test`](#浏览器验收) |

![同一篇海岸手记在浏览器中的两种预览，左侧为纸白标准字号，右侧为夜海大字](docs/reader.png)

*《海岸手记》实际浏览器截图。左边是默认样式，右边只改变正文大小和阅读配色。*

## 安装到 Codex

三种方式选一种。装好后新建 Codex 对话，输入 `$html`。如果技能列表还没刷新，请重启 Codex。日常调用不需要启动本地服务器。

### 在 Codex 对话框直接安装

如果 Codex 提供 `$skill-installer`，可复制下面的请求。安装时需要能访问 GitHub。

```text
$skill-installer 请从 https://github.com/xtian200/html-skill/tree/main/skills/html 安装 html 技能。
```

### 下载技能包

从 [Releases](https://github.com/xtian200/html-skill/releases) 下载 `html-skill.zip`，解压后将整个 `html` 文件夹放进 Codex 的技能目录。安装后的入口应位于以下位置。

| 系统 | 默认入口 |
| --- | --- |
| Windows | `%USERPROFILE%\.codex\skills\html\SKILL.md` |
| macOS / Linux | `~/.codex/skills/html/SKILL.md` |
| 自定义 `CODEX_HOME` | `$CODEX_HOME/skills/html/SKILL.md` |

保留同级的 `scripts` 和 `references`。如果要运行仓库演示和自测，请下载[完整源码](https://github.com/xtian200/html-skill/archive/refs/heads/main.zip)或克隆仓库。

### 用终端安装

在装有 Git 和 Node.js 的电脑上运行。建议使用 Node.js 22.12 或更新版本。安装脚本只复制技能目录，不安装 npm 依赖，也不会覆盖同名技能。

```sh
git clone https://github.com/xtian200/html-skill.git
cd html-skill
npm run install:skill
```

更新时先把现有 `html` 目录移到 `skills` 目录之外备份。若使用 Git 克隆，可运行 `git pull --ff-only`，再执行 `npm run install:skill`。卸载时移走该技能目录即可，已生成的网页可以保留。

## 常用指令

在 Codex 对话框输入。下面的文件名都是示例。处理已有文件时，先打开对应工作区。

**创建新网页**

```text
$html 新建一个离线可用的晨读清单，支持搜索、勾选和进度统计。
只给任务列表加一个紧凑开关，切换时保留搜索词、勾选、字号和点击区域。
```

**优化已有页面**

```text
$html 优化 expenses.html 的手机布局和键盘操作。
保留现有 localStorage 键、账本结构和删除确认。不要增加外观面板。
测试新增、刷新、取消删除和存储写入失败后的恢复。
```

**只读审查**

```text
$html 只审查 checkout.html，不改项目文件。用测试数据复现错误和重试。
请按严重程度列出问题、复现步骤、用户影响、截图和修复建议。
未实际运行的检查标为未验证，所有测试输出放在项目之外。
```

**选好后导出，或让读者长期使用**

```text
$html 给 article.html 做独立预览，比较两套配色和三档正文字号。
保持原文件不变，选好后可下载去掉设置面板的定稿。
```

```text
$html 让读者在使用时能随时调整正文字号。把设置放在页眉并默认收起，
记住偏好，提供恢复默认。存储不可用时仍能在本次阅读中调整。
```

## 运行网页演示

在完整仓库根目录执行。演示只用 Node.js 内置模块，首次试用可以跳过 `npm ci`。

```sh
npm start
```

保持终端开启，在浏览器访问以下任一地址。按 `Ctrl+C` 停止服务。若默认端口被占用，使用 `npm start -- --port 4174` 并按终端打印的地址访问。

| 页面 | 试一试 |
| --- | --- |
| [设计预览](http://127.0.0.1:4173/) | 展开「比较设计」，输入随手记，拖动字号或单击加减，选「夜海」，再下载定稿 |
| [个人设置](http://127.0.0.1:4173/personal) | 展开「显示设置」，切换选项，刷新检查偏好，再恢复默认 |
| [无面板对照](http://127.0.0.1:4173/base) | 对照正文位置、首屏内容及视觉层级 |

也可以执行 `npm run build`，直接打开终端列出的两个 HTML 文件。每次运行生成新的 `reports/` 子目录。双击本地文件时，各浏览器对偏好存储的处理可能不同。

**预览和定稿的数据边界**　预览调节应保留当前输入。下载时使用原始模板和选中样式，示例不会把临时笔记、已读状态或设计面板打包进定稿。请单独保存需要留存的笔记。

## 给自己的 HTML 加调节

已有单文件页面可参考 [HTML 模板](examples/reader/base.html) 和 [选项配置](examples/reader/choices.json)。在表单外留一个空的 `<div id="display-tools"></div>`，给目标区域设置唯一 ID，样式使用配置中对应的 CSS 变量。配置的默认档从 0 开始。

```sh
node skills/html/scripts/tune.mjs preview examples/reader/base.html examples/reader/choices.json preview.html
node skills/html/scripts/tune.mjs personal examples/reader/base.html examples/reader/choices.json personal.html
```

选择新的输出文件名。生成器遇到同名文件会停止。普通 HTML 的有序值可以用滑块，配色等无序选项用下拉框。只要求固定修改的页面可以直接改样式。更多细节见[调节与定稿](skills/html/references/adjustments.md)。

## 浏览器验收

仓库自测需要 Node.js 22.12+、npm、Playwright 和 Chromium。首次安装依赖、浏览器时需要联网。安装后可反复运行 `npm test`。

```sh
npm ci
npx playwright install chromium
npm test
```

自测会生成并打开两种阅读页，在 1440、375、320 CSS 像素宽度下实测。结果按版本保存在 `reports/test-*/preview-checks/` 与 `reports/test-*/personal-checks/`，包含 `report.json` 和截图。遇到失败或未验证项时退出码非零。

| 验收项 | 观察什么 |
| --- | --- |
| 可访问名称和 axe | 浏览器计算的名称是否包含可见文字，是否存在严重违规 |
| 错误恢复 | 触发错误后，用户能否继续操作并得到正确结果 |
| 本地数据 | 偏好损坏、越界和读写受限时能否回退，其他数据是否保留 |
| 键盘和焦点 | Tab、方向键、Esc 是否可用，焦点能否正确返回 |
| 窄屏 | 实际视口、整页滚动宽度和关键控件是否越界 |
| 只读保护 | 比对审查目录前后的文件清单和内容指纹 |
| 业务回归 | 选项变化、恢复默认、输入保留和下载后重开是否符合约定 |

### 测自己的页面

先参考 [场景示例](examples/reader/suite.mjs) 为自己的页面写用例。在已安装依赖的仓库根目录运行下列命令，替换示例路径。`./my-page` 应只包含待测静态站点，测试场景和新报告目录均放在它之外。

```sh
node skills/html/scripts/verify.mjs ./my-page index.html ./qa-run-01 ./my-suite.mjs
```

- 只运行可信的本地测试脚本。运行器会执行场景中的 Node.js 代码。报告目录必须是新路径，父目录要已存在。
- 不适用的场景写明理由。缺少场景会标记为未验证。自动扫描无法判断所有视觉、读屏和业务问题，还需查看截图及人工复核项。
- 示例自测覆盖正常下载。若浏览器创建下载链接时抛错，当前预览工具可能没有可见提示。请确认文件已生成并能重开。
- 复杂后端、真实支付或需要外部服务的页面应使用项目自己的隔离测试环境。验收范围与配置见[运行说明](skills/html/references/verification.md)。

## 仓库导航

- [技能入口](skills/html/SKILL.md) · [页面设计规范](skills/html/references/visual-direction.md) · [交互设计](skills/html/references/hci-playbook.md)
- [浏览器验收](skills/html/references/browser-validation.md) · [审查清单](skills/html/references/audit-checklist.md) · [状态与可访问性](skills/html/references/state-and-accessibility.md)
- [调节生成器](skills/html/scripts/tune.mjs) · [验收运行器](skills/html/scripts/verify.mjs) · [阅读示例](examples/reader/)
