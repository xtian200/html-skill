# 可重复运行的本地验收

运行器面向可信本地静态 HTML，目录要小且独立，不能指向整个用户目录。只读任务先在允许写入的目录做清单、存放报告和测试代码，不向原项目写文件或安装依赖。跨源资源、后端、链接目录和带特殊路由的项目使用已有隔离测试环境提供等价证据。

## 使用

若使用配套仓库，在仓库根目录运行 `npm ci` 和 `npx playwright install chromium`。可先执行 `npm test` 验证环境。在 PowerShell 中可执行 `$env:HTML_VERIFY_TOOLS=(Get-Location).Path`，然后从别处调用已安装的运行器。只读审查禁止写入被审查工作区或自动回滚其变动。若用户禁止在任何位置产生文件，只做符合此限制的检查并报告缺口。

从安装了 Node、Playwright 和 @axe-core/playwright 的可信工具目录启动。默认从当前工作目录解析依赖，也可以用环境变量 HTML_VERIFY_TOOLS 指向已知工具目录。不要从待审查项目加载不可信依赖。依次尝试已安装的 Chromium、Chrome、Edge，环境变量 HTML_CHANNEL 可选浏览器。没有可用工具时使用项目等效检查或报告缺口，不能写成已通过。

```
node <skill目录>/scripts/verify.mjs <页面专属目录> index.html <外部新报告目录> <外部可信场景.mjs>
```

报告目录不得存在，上一级必须存在。场景是受信任的本地测试代码，在浏览器外运行，不可从待审查网页自动加载。运行器用新上下文拦截静态请求并拒绝未提供的资源，不启动常驻服务器。若要求双击交付，还需单独通过 file URL 复测。不要使用真实账户、浏览器配置、账单或生产提交。指纹比对记录前后差异，不能证明全过程无瞬时写入，敏感审查只在只读副本运行。

每个任务在 1440、375、320 三个视口独立运行。每项传入非空用例数组，或对确实不适用的项目给出原因。省略必测场景、缺少依赖、断言失败或指纹变化均不得放行。报告目录的 report.json 保存各项状态、现场尺寸、控件名称、axe 严重违规与待人工判断项及截图索引。运行器以非零退出码表示未通过或有未验证项目，调用方必须检查进程结果。只读仍然可交付带有发现的审查报告。

## 最小示例

```js
export default {
  keyboard: [{name:'键盘打开正文', async run({p,check,focus}){
    await p.keyboard.press('Tab')
    await focus('#more')
    await p.keyboard.press('Enter')
    check(await p.locator('#story').isVisible(),'正文可见')
  }}],
  business: [{name:'展开与关闭',async run({p,check,inspect}){
    await p.click('#more')
    check(await p.locator('#story').isVisible(),'已展开')
    await inspect('正文展开')
    await p.click('#more')
    check(await p.locator('#story').isHidden(),'已收起')
  }}],
  storage:'无存储',
  recovery:'纯静态折叠内容，没有错误状态',
  adjustments:'无外观设置'
}
```

按实际页面替换示例。run 收到 Playwright Page 对象 p、width、url、check(布尔值,含义,非敏感证据)、focus(选择器)、inspect(状态名)。可选 query 传入状态查询串，before 在导航前注入测试数据，ready 在每次初次导航后等候页面稳定。默认结束时自动截图及扫描。中间状态要显式调用 inspect，长标题、错误、最大和最小调节值都要覆盖。不要依靠匹配一句文案给整条流程判绿。

- recovery 按错误分支各写用例，先断言输入和错误说明，再触发恢复动作，核对最终结果、业务数据、重试次数和控制台。若付款或提交结果未知，先核实状态再决定是否重试。
- storage 用 before 的 p.addInitScript 分别模拟坏 JSON、不完整结构、越界值、读写拒绝。真实记录要核对原值不变，允许重建的演示数据核对初始清单。另测合法数据可刷新。
- keyboard 从真实 Tab 路径到达主要操作，检查焦点位置与样式，再用键盘完成业务。focus 只检查焦点中心和基础轮廓，特殊样式、弹层返回和触屏需另行观察。
- business 对照变动前契约实际完成操作，验证金额、数量、筛选和刷新等结果。筛选后调用 inspect 再断言实际可见结果，报告的 shownHidden 会标明 hidden 失效的元素。adjustments 验证变化、状态保留、恢复、空目标和定稿重开。无相关业务时写明理由。
- 比较视口、滚动范围和目标位置。允许滚动的图表容器可显式标 data-scroll-region，仍检查页面总宽度和真实可达性。截图须人工核对布局。自动名称检查是保守筛查，遇到复合标签、图标和特殊语义需结合浏览器可访问树复核，不能屏蔽真实问题。
