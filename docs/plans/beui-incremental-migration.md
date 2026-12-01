# beUI 全量重写

- Status: done
- Plan date: 2026-11-30
- Risk: medium

> 2026-11-30 改向：原为「增量迁移（控件换皮 + 手写布局）」。用户看过 DisplayPage 混排效果后两次否决——beUI 控件（胶囊、44px、Tailwind 间距）嵌在手写 BEM 布局（6px 圆角卡片、40px 输入、自定义行距）里密度/圆角/间距不统一，"达不到效果"。改为**全部 UI 用 Tailwind + beUI 重写**，手写 CSS 只保留 token / theme / 全局。
> 审查策略（用户 2026-11-30 决定）：不逐批派 subagent；**外壳 + 设备页重写后做一次视觉验收**（关键节点，避免重写 6 页后再被否）；全部完成后一次综合审查（reviewer 全量 + guard 新依赖）。

## Goal / Why
所有页面与组件改为 Tailwind class + beUI 组件，视觉语言统一为 beUI（胶囊控件、16px 卡片、语义 token），`index.css` 从 2080 行缩到约 400 行（token / `@theme` / beUI `@utility` / reduced-motion / 滚动条）。批次 0 已理顺状态语义，重写只动渲染层。

## Scope
- Must-have: R0–R9；Design spec 全部规则
- Out of scope: 页面信息架构改动（仍是 6 个 tab、设备页 USB/WiFi 两组）、F 系列 scrcpy 特性、IPC/状态逻辑

## Ruled out
| 方案 | 为什么排除 |
|---|---|
| 增量混排（控件换 beUI + 保留手写布局） | 用户 2026-11-30 两次否决：控件与布局密度/圆角/间距不统一 |
| `animated-sidebar`（初版判断） | ~~15 文件含 i18n/focus-trap/scroll-lock/移动端，对 6 项导航过度设计~~ **用户 2026-11-30 R9-3 推翻**：手写 nav 的 CSS hover 被用户判为"卡、和组件库不一样"，指名要 `animated-sidebar`。已安装（`shared-layout-bg` 滑动高亮），D13 采用 |
| 挂 `.dark` 类启用 beUI dark 变量 | 会覆盖 `--success`/`--warning`；`:root` 已是 dark 值 |
| 一次性重写 6 页再看 | 被否一次成本太高；外壳 + 设备页先验收 |
| **逐页验收、旧 CSS 边用边留** | **用户 2026-11-30 第三次纠正**：DisplayPage 控件换了但根节点仍是旧 `content-wrapper`/`page-header`，靠手写 CSS 撑布局——又是混排。改为：先全量盘点旧样式与实现（`tmp/css-inventory.mjs`），三路并行一次替换完 7 个文件，删样式表，**最后只验收一次** |
| **Design spec 由组件内部 class 反推** | **用户 2026-11-30 R9 反馈**："很多交互的样式包括 modal 都不符合 beUI"——反推出的壳层（图标圆 + `text-lg` 标题 + 右对齐按钮的 shadcn 确认框）不是 beUI 语言。改为以 beui.dev 组件**文档**为准（D5） |
| 保留 v3 `@tailwind` 指令 | 4.1 下不扫新文件（B1.6 已证） |

## Design spec（R0）
当前事实已迁至 `docs/design-system.md`（tokens、组件清单、模式、主题/音效策略）。本节只保留历史注记：初版规格由组件内部 class 反推，用户在 R9 指出 modal 等交互不符合 beUI，随后改为以 beui.dev 组件文档为准（见 Ruled out）。

## Work items
| # | 类目 | 内容 | 阶段 | 状态 |
|---|------|------|------|------|
| B1.1 | P0 | 删 `src/components/ui/*`、`tailwind.config.js`；`components.json` 去 config | A（已完成） | [x] |
| B1.2 | P0 | 装 `motion`/`@floating-ui/dom`；移除 `tailwindcss-animate` 与仅被 `ui/` 引用的 10 个依赖 | A | [x] |
| B1.3 | P0 | `@beui/theme` 落地；还原被安装器覆盖的 `:root --success/--warning`；glass 用 dark 值 | A | [x] |
| B1.4 | P1 | `--dur-*` token + 全局 `prefers-reduced-motion` | A | [x] |
| B1.5 | P2 | `index.html` 内联背景色 | A | [x] |
| B1.6 | P0 | Tailwind 入口改 `@import "tailwindcss"`（legacy 指令在 4.1 下不扫新文件） | A | [x] |
| B2.1 | P0 | 装 7 个基础控件 + 4 个 React 18 兼容补丁 | A | [x] |
| B2.2 | P0 | DisplayPage 控件层已换 beUI（Switch×10 / Select×6 / Input×5 / Button）；布局由 R4 重写 | A | [x] |
| R0 | P0 | Design spec（上表） | A | [x] |
| R1 | P0 | 装 `dropdown-menu` `morphing-modal` `animated-toast-stack` `button-stateful` `table`。**实际坑**：shadcn CLI 遇已存在文件会交互式询问，`--yes` 不压制，管道下静默退出 0 只装一半；须 `--overwrite`，但会冲掉 React 18 补丁（`merge-refs` / `tooltip/positioner`），装完重新打。最终 5 个组件到位，tsc 0 / build 0 / `:root` 状态色完好 | A | [x] |
| R2 | P0 | 外壳：`App.tsx` 布局、`Sidebar`（`<button role=nav aria-current>` + 宽度 transition 折叠）、`TitleBar`（拖拽区 + 语言菜单 `dropdown-menu` + `Tooltip`）全部 Tailwind。语言按钮因 `DropdownMenuTrigger` 需单层可聚焦元素无法再包 Tooltip，退回原生 `title` | B | [x] |
| R3 | P0 | `DevicePage` + `DeviceCard` 重写：卡片 `bg-card rounded-2xl`，五态 badge 语义色，图标按钮 `Button outline icon` + `Tooltip`，连接 `StatefulButton`，`motion.div` 插入动画（`useReducedMotion` 门控），WiFi 输入 `Input`。新增 i18n `sidebar.navLabel` `titlebar.{minimize,maximize,close}` ×7 | B | [x] |
| R4 | P1 | **C1 设置页组**：`DisplayPage`（布局 Tailwind 化，控件已换）、`EncodingPage`（含原生 toggle/select → Switch/Select）、`ServerPage`、`LogsPage`、`AboutPage`——统一页面骨架 `flex flex-col gap-8 p-8` / 区块 `rounded-2xl border bg-card p-6`。**实际**：Logs 日志级别做 `role=radiogroup` + 方向键；Encoding encoder 下拉改"打开即加载"；新增 8 个 i18n key ×7 | C | [x] |
| R5 | P1 | （并入 R4） | C | [–] |
| R6 | P1 | **C2 FileManager**：overlay/toolbar/breadcrumb/文件列表全部 Tailwind，按钮 `Button`+`Tooltip`，去自建 toast 改用 `utils/toast`，删除/新建文件夹改 `MorphingModal` 内嵌确认 + `useFocusTrap`。**实际**：314+/176-，0 旧 class、0 原生 confirm/prompt，新增修改时间列 | C | [x] |
| R7 | P1 | **C3 对话框+toast**：`CloseConfirmDialog`/`UpdateDialog` → `MorphingModal`（`role=dialog`/`aria-modal`/Escape/焦点归还由组件提供）；`utils/toast.ts` → 新建 `ToastHost` + `AnimatedToastStack` 总线，6 个导出签名与 HEAD 逐字一致；`.spin` → `Loader`。**实际**：新增 3 个 i18n key ×7 | C | [x] |
| R8 | P0 | 删 `index.css` 死规则。**实际**：2239 → **296 行**；只留 imports / 单一 `:root` token / `body` 字体 / 滚动条 / `@theme inline` / `.dark`（未启用，加注释）/ `@layer base` / `@keyframes spin` / beUI `@utility` / reduced-motion。顺带修复：安装器曾把 light 主题变量追加到 `--dur-slow` 同一行（被后一个 `:root` 压掉未炸）；删掉从未生效的 shadcn HSL `@layer base :root`；新增 `--danger-solid`（白字对比度 4.5:1）+ `@theme` 映射 `--color-destructive-foreground` / `--color-danger-solid`，退出与删除按钮改用 | D | [x] |
| R9 | P0 | 用户视觉验收：**唯一一次**，在 R8 之后看全量成品。**结论**：方向对，细节要调——配色不协调、缺主题切换、侧栏折叠位置、切页时开关漂移、modal 不符合 beUI → 拆 D1–D5 | D | [x] |
| D1 | P0 | 配色回退：`:root`=浅色 / `.dark`=深色，深色恢复原 Catppuccin 调色板（`--card #1e1e2e` `--muted/--accent #2a2a3e` `--border/--input #313244` `--muted-foreground #a6adc8` `--destructive #f87171`）；`html`/`html.dark` 背景分开。**根因**：R8 后 `bg-card` 用 shadcn 中性灰 `oklch(0.205)`，与靛蓝主色不同系 | D | [x] |
| D2 | P0 | 主题切换：`npm i next-themes` + `@beui/theme-toggle`；`ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}`；`ThemeToggle` 放 TitleBar 语言菜单左侧。**实际**：`variant="circle" start="top-right"`；补丁 `theme-toggle.tsx` 让 `toggle()` 接收点击坐标，圆心取真实点击点（原实现只支持预设角）；`index.html` 加首帧前脚本按 `localStorage.theme` 预置 `dark` 类，消除启动闪白 | D | [x] |
| D3 | P1 | 侧栏折叠移到 logo（参考 `D:\codes\coding-usage` Sidebar 的 ZCode 风格：logo 常驻，hover 淡出、`PanelLeftOpen/Close` 淡入，点击切换），删底部折叠按钮 | D | [x] |
| D4 | P0 | Switch 切页漂移：**根因** `switch.tsx:85/90` 用 `justify-*` 定位 + `layout` 动画，设置异步加载后 `checked` 翻转 → thumb 滑入。修：`userInteracted` ref，首次交互前 `transition.layout` duration 0 | D | [x] |
| D5 | P0 | 三个 modal 改 **beUI 官方对话框语言**（以 beui.dev 文档为准）：头部 `text-base font-medium` + 圆形关闭钮、行式选项 `rounded-full press`、`hr border-border`、底部 `flex gap-2` 全宽胶囊按钮行；去掉图标圆 / `text-lg` 标题 / 右对齐三按钮。**实际**：关闭确认框改为行式选项（无取消钮，X/Esc/遮罩关闭）；更新框按状态四态；FileManager 两个视图等宽双按钮；新增 2 个 i18n key、改 3 个文案 ×7 | D | [x] |
| D6 | P1 | R9-2 反馈「知道了太宽」：`UpdateDialog` 单按钮状态改 `ml-auto min-w-32 flex-none`，双按钮仍 `flex-1` | D | [x] |
| D7 | P1 | R9-2 反馈「折叠要做到标题栏上」：`collapsed` 状态提升到 `App.tsx`（localStorage 读写随之上移）；`Sidebar` 改为受控 props、删内部 logo 按钮；`TitleBar` 左侧 `[logo][折叠按钮][应用名]`，`PanelLeftOpen/Close` | D | [x] |
| D8 | P0 | R9-2 反馈「深色别用纯黑」：`.dark` 底色 `#0f0f14`→`#181825`（Catppuccin mantle），卡片 `#1e1e2e`，`html.dark` 同步；Electron 窗口 `backgroundColor` 同步 | D | [x] |
| D9 | P1 | R9-2 反馈「关闭 modal 不协调」：行式选项是 beUI 给菜单用的，二选一决策改为 头部 + 说明 + `flex gap-2` 两个等宽按钮（最小化 secondary / 退出 danger-solid） | D | [x] |
| D10 | P0 | R9-2 反馈「很多地方没有 loading 动效」。**两次误诊已更正**：① 注册表 `MinAnimate=0` 推断系统减少动画——Electron 探针实测 `prefers-reduced-motion=false`；② 隐藏窗口探针显示 `motion.svg` 卡帧——隐藏窗口 rAF 被节流，可见窗口重测原版 Spinner 正常旋转。**真实缺口**：C1 重写 `ServerPage` 时版本信息改为静默 `Promise.all`，丢了旧版 `loading` 态与旋转图标；更新框「检查中」16px 且一闪而过。修：`ServerPage` 加 `versionsLoading` + 标题旁 `Loader`；`UpdateDialog` 检查态最少显示 600ms、Loader 20px；`loader.tsx`/`theme-toggle.tsx` 保留 `reduce=false`（loading 为状态反馈、WCAG 豁免；圆形扩散为用户点名）。Spinner 恢复 beUI 原版未改。eslint 忽略 `tmp/` | D | [x] |
| D11 | P1 | R9-3 反馈「logo 悬停淡入收缩图标、移开弹回 logo，要和 coding-usage 一样」：TitleBar 的 logo 与折叠按钮合并为**一个**按钮，同位交叉淡入（`group-hover:opacity-0` / `absolute inset-0 m-auto opacity-0 group-hover:opacity-100`） | D | [x] |
| D12 | P1 | R9-3 反馈「标题栏 tooltip 不是组件库的，全项目都要查」：5 处原生 `title=` 全部换 beUI `Tooltip`。`ThemeToggle` 加 `forwardRef`；语言按钮用 `<span>` 锚点绕过 `DropdownMenuTrigger`/`Tooltip` 不能互嵌；`AnimatedSidebarMenuButton` 折叠态自带的原生 `title` 已从 `menu-button.tsx` 删除（`aria-label` 保留）。渲染中的组件原生 `title` 归零（仅未使用的 `AnimatedSidebarRail` 内残留 1 处，上游原样） | D | [x] |
| D13 | P0 | R9-3 反馈「侧栏 hover 太卡、和组件库不一样」：侧栏整体换 `@beui/animated-sidebar`（`collapsible="icon"`、受控 `open`、`SharedLayoutBg` hover 滑动 + `layoutId` active 滑动），`App` 用 `SidebarInset`；`animated-sidebar.tsx` 两处 React 18 补丁。**主会话补丁**：active 高亮从 beUI 的 `bg-muted text-foreground` 改为品牌淡底 `bg-primary/15 text-primary`（与卡片类型 badge 同语言，避免当前页失去品牌识别） | D | [x] |
| D14 | P0 | R9-4 反馈「更新 modal 的 loading 图标不转」——**D10 的第三次误诊已更正**：可见窗口探针复现，`MorphingModal` 内所有 motion 无限循环动画（`motion.div`/`motion.svg`/Loader）恒为单位矩阵，CSS 动画正常。**逐项隔离**：`inert`/`filter`/`layout`/`opacity` 祖先都不冻结；**`<AnimatePresence initial={false}>` 冻结**（a–d 四例静止，去掉 `initial={false}` 的 e 正常）——motion 在该 PresenceContext 下把 `repeat: Infinity` 的 rotate 直接落在终值 360°（≡单位矩阵）且不启动循环；`initial={{rotate:0}}` 覆盖无效。`MorphingModal` 内外两层 `AnimatePresence` 都带 `initial={false}`，故 modal 内任何 motion 无限循环必静止。修：`Spinner` 改 CSS `animate-spin`（不受 PresenceContext 影响；全项目无调用方传 `speed`），可见窗口 + 真实 CSS + StrictMode 探针验证 21°→130°→255° | D | [x] |
| D15 | P0 | R9-5 控制台 `Received true for a non-boolean attribute inert`——**不只是警告**：React 18 遇布尔 `inert` 会丢弃属性，beUI 弹层（morphing-modal ×2、select 面板、tooltip positioner、mobile-sidebar、`presence-gate` gate、menu-panel 类型）的"关闭中不可交互"从未生效。全部 6 处改 `inert={cond ? "" : undefined}`，`react-inert.d.ts` 收紧为 `"" \| undefined` | D | [x] |
| D16 | P1 | R9-5 折叠态图标与 hover 胶囊不居中：折叠时 label 仅 `opacity:0` 仍占位、按钮无 `justify-center`。修：label 折叠时 `absolute` 脱流 + 按钮 `justify-center px-0` | D | [x] |
| D17 | P1 | R9-6 侧栏展开太宽 / 折叠态 hover 是圆不好看：`--sidebar-width` 14rem→12rem；折叠态胶囊（hover + active + 按钮）改 `rounded-xl`，展开态仍 `rounded-full`（`AnimatedSidebarMenu` 原把 `pillClassName` 硬编码，改为读 panel context） | D | [x] |
| D18 | P1 | R9-6 toast 右下→顶部居中：`ToastHost` `position="top-center"` | D | [x] |
| D19 | P0 | R9-7 生产版仍可用 Ctrl+Shift+I 打开 DevTools——根因：从未 `setApplicationMenu`，Electron 默认菜单的 `toggleDevTools`/reload/zoom 角色带快捷键；`openDevTools()` 只管自动弹出。修：`app.isPackaged` 时 `Menu.setApplicationMenu(null)` + `before-input-event` 吞掉 F12 / Ctrl+Shift+I / Cmd+Opt+I；dev 行为不变；托盘菜单是独立 `buildFromTemplate`，不受影响。需打包后验证（`app.isPackaged` 在 `electron .` 下为 false） | D | [x] |
| D20 | P0 | R9-8 控制台 `` `ref` is not a prop `` 警告（motion `PopChild` 读 `child.props.ref`）——与 `inert`/`readonly current`/forwardRef 同源：beUI 与 motion 按 React 19 编写，项目停在 18.3。**用户拍板升级 React 19**：`react@19.3.1` / `react-dom@19.3.1` / `@types/react@19.3.3`；所有 peer（react-i18next / next-themes / zustand / motion / @tanstack）均接受。随后**撤掉全部 React 18 兼容补丁**：`react-inert.d.ts` 删除、6 处 `inert` 恢复布尔、`merge-refs` / `tooltip positioner` / `animated-sidebar` ×2 / `delete-button` 的 ref 断言移除；`select.tsx` 自导入修复（beUI 自身 bug）与 `forwardRef`/`reduce=false` 等策略性补丁保留。回归：tsc×2 0 · lint 0 errors · build 0 · test:args 51+29；bundle 1.41→1.82MB（7 个新组件 + sound-kit + React 19，单一 React 副本） | D | [x] |
| D21 | P0 | R9-9 React 19 下 `Encountered a script tag while rendering React component`——`next-themes@0.4.6` 的 `ThemeProvider` 无条件渲染内联 `<script>`（SSR 用），无关闭开关；其唯一作用（首帧前预置主题）`index.html` 已覆盖。替换为 30 行自有的 `src/lib/theme.tsx`（class 策略、同一 `localStorage("theme")` 键、`useTheme().resolvedTheme/setTheme`），`main.tsx` 与 `theme-toggle.tsx` 改指向它，`npm rm next-themes`。tsc 0 · lint 0 errors · build 0 | D | [x] |
| G1 | P0 | 综合审查修正（reviewer）：`taskkill` 两处 `execFile` 加 `timeout: 5000`；删 `Sidebar.tsx` 抵消折叠圆角的 `className="rounded-full"`；`install-update` catch 复位 `trackerStopped` 并重启 tracker；`UpdateDialog` 处理 `installUpdate` 的 `{success:false}`；`EncodingPage` 去 `(d: any)`；`DownloadButton` 箭头/条纹改 CSS keyframes（`index.css` 新增 `download-drop`/`download-drift` + `@utility`） | G | [x] |
| G2 | P0 | 综合审查修正（guard）：`DeleteButton` `ARM_GUARD_MS=300` 防双击误删；`webPreferences.devTools: !app.isPackaged`；dev 分支与 `getAdbPath` 只判 `isPackaged`（不再看 `NODE_ENV`）；`UiSoundsGate` 首个手势预热 AudioContext | G | [x] |
| G3 | P1 | 文档整理（IMA《Agent 友好项目文档规范 v3.0》）：`.gitignore` 删 `doc/`；新增 `docs/README.md` 索引、`architecture.md`、`development.md`（含 beUI 补丁表）、`design-system.md`；`AGENTS.md` 加阅读顺序 + UI 硬规则 + 文档维护；`README.md` 与 6 个本地化 README 同步结构与 React 19 / beUI 事实；`CHANGELOG` Unreleased；本计划 Design spec 节改为指针 | G | [x] |
| F1 | P1 | 微动效·设备侧：`RefreshButton` 替换设备页刷新按钮（接 `loadDevices` promise）；`StatusIcon` 表达设备连接态（syncing/success/warning/error morph）；`MuteToggle` 替换卡片音频按钮；`sound` 全部由 `useSoundSettings().enabled` 门控。**主会话补丁**：`MuteToggle` 加 `forwardRef`（可包 Tooltip）+ 默认 40px→32px；`StatusIcon` 调色板 `emerald/amber/rose` → `text-success/warning/destructive` | F | [x] |
| F2 | P1 | 微动效·设置/更新/文件侧：`DownloadButton`（更新框，按钮即进度条，复用现有单一 `onDownloadProgress` 监听）；`StatusIcon` syncing 替换更新框检查中；`TextMorph` 三页保存按钮「保存设置→已保存」；`CopyButton` 复制 argv 预览；`DeleteButton` 替换文件行删除 + 原地二次确认（删掉删除模态视图与工具栏删除，保留新建文件夹） | F | [x] |
| F3 | P1 | 界面音效基建（默认关、持久化、仅反馈类）：`src/lib/ui-sounds.ts`（`useSyncExternalStore` + `localStorage("ui-sounds")`）+ `ui-sounds.tsx` 的 `UiSoundsGate`；`main.tsx` 挂 `SoundProvider enabled`；`TitleBar` 主题旁音效开关；`ToastHost` 按类型播音、50ms 去重。**不**开每次 press。**主会话补丁**：beUI stack 无 warning 状态 → 总线加 `sound` 字段携带原始类型，warning toast 可正确发音 | F | [x] |

## Phases
| 阶段 | 包含条目 | Gate |
|------|----------|------|
| A 基础 | B1.*、B2.1、B2.2、R0、R1 | R1 装完 `tsc×2`/`lint`/`build` 全绿 |
| B 外壳+设备页 | R2、R3 | 自动检查全绿；**用户视觉验收通过（R9）** |
| C 铺开 | R4、R6、R7（三路并行，文件不重叠） | 自动检查全绿；7 个文件旧 BEM class 0 命中 |
| D 清理 | R8 | `index.css` ≤400 行；`rg` 无残留 class；自动检查全绿；**用户全量视觉验收（R9，唯一一次）** |
| E 微动效+音效 | F1、F2、F3（三路并行） | 自动检查全绿；`sound` 全部经 provider 门控；默认关闭；用户验收 |
| F 综合审查 | — | reviewer 全量 + guard 新依赖，记录归档 |

## Affected behaviors
| 行为 | 类型 | 位置 |
|---|---|---|
| 死组件库 / v3 config | removed | `src/components/ui/*`、`tailwind.config.js` |
| Tailwind 入口 | modified | `src/styles/index.css:1` |
| 主题 token | modified | `index.css :root` |
| 全部页面布局 | modified | `src/pages/*.tsx` ×6 |
| 外壳 | modified | `App.tsx` `Sidebar.tsx` `TitleBar.tsx` |
| 设备卡片 | modified | `DeviceCard.tsx` |
| 文件管理器 | modified | `FileManager.tsx` |
| 对话框 / toast | modified | `CloseConfirmDialog.tsx` `UpdateDialog.tsx` `utils/toast.ts` |
| 手写 CSS | removed | `index.css` 约 1680 行 |

## Test plan
| # | 用例 | 输入/操作 | 预期 | 验证方式 | 结果 |
|---|------|-----------|------|----------|------|
| 1 (B1.1 B1.2) | 死代码与重复依赖清除 | `rg` | 三项 0 命中 | `rg -n "components/ui" src; rg -n "tailwindcss-animate" package.json src/styles/index.css; rg -n "@radix-ui\|class-variance-authority\|next-themes\|from \"sonner\"" src electron` | PASS（2026-11-30） |
| 2 (B1.*) | 基础设施无副作用 | build | `@import "tailwindcss"` 下 beUI 类生成 | bundle 含 `.h-5{` | PASS（B1.6：45189→53690 字节） |
| 3 (B2.2 R4) | DisplayPage 控件持久化 | 切 switch / 选 select / 改 input → 保存 → 重启 | 值保留 | 手工 + DevTools `electronAPI.loadSettings()` | pending |
| 4 (R2–R7) | 键盘可达 | Tab 走完 Sidebar + 每页 | 焦点环可见，Enter 切页，Space 切 switch | 手工 | pending |
| 5 (R7) | 对话框 a11y | 打开关闭确认框 | `role=dialog`，Escape 关闭，焦点回原按钮 | DevTools + 手工 | pending |
| 6 (R7) | toast 单套 + 动画 | 连续触发两个 toast | 进出场动画，不重叠 | 手工 | pending |
| 7 (R3) | 设备卡片五态 | 构造 offline/connecting/device/unauthorized/mirroring | 五种文案与颜色 | 手工（unauthorized 需真机） | 代码核实：`DeviceCard.tsx:116-123` destructive/success/warning/warning/muted；视觉待 R9 |
| 8 (R3) | 卡片 enter 不重播 | 插入设备 → 等 10s 轮询 | 插入时动画一次，轮询不重播 | 手工 | pending（R9） |
| 9 (B1.4) | reduced-motion | 系统开启减少动态效果 | 非 spinner 动画关闭 | 手工 | pending |
| 10 (R8) | CSS 收口 | `wc -l src/styles/index.css` | ≤400 行 | 命令 | PASS（296 行，2026-11-30） |
| 11 (R8) | 无残留 BEM 引用 | `node tmp/css-inventory.mjs` | 全部 TSX 0 旧 class | 命令 | PASS（index.css 仅 2 个 class：`.dark`/`.animate-spin`；18 个 TSX 文件 0 命中） |
| 12 (R2–R7) | 无 hex / 内联 style | `rg -n "#[0-9a-fA-F]{3,6}\b" src/pages src/components --glob '!**/motion/**'`；`rg -n "style=\{\{" …` | 仅 CSS 变量引用 / 进度条宽度 | 命令 | PASS（hex 0 命中；style 仅 `UpdateDialog.tsx:246` 进度条宽度，已注释为允许例外） |

## Verification commands
- `npx tsc --noEmit -p tsconfig.json && npx tsc --noEmit -p tsconfig.electron.json`
- `npm run lint`
- `npm run build`
- `npm run test:args`
- `wc -l src/styles/index.css`
- `rg -n "#[0-9a-fA-F]{3,6}\b" src/pages src/components --glob '!**/motion/**'`

## Deferred
| 项 | 为什么本轮不做 | 何时该回来 |
|---|---|---|
| ~~打包验证 DevTools 关闭~~ | **已完成**（2026-11-30，开发者模式开启后）：`npm run dist:win` 退出 0，产物 `dist/iScrcpy-1.3.0-win-x64.exe`（106 MB）；解包 `app.asar` 核对 `out/main/main.cjs` 含 `devTools: !electron.app.isPackaged`、`setApplicationMenu(null)`、`before-input-event` 吞 F12/Ctrl+Shift+I/Cmd+Opt+I、`loadURL("http://localhost:5173")` 仅在 `!app.isPackaged` 分支 | — |
| 真机 T7–T14 / T16（设备状态延迟、退出无残留、二次连接、注入探针、persist 迁移） | 无设备 | 有设备时按 Test plan 逐条 |
| ~~CSP（`index.html` meta）~~ | **已完成**（2026-12-01）：`electron.vite.config.ts` 的 `contentSecurityPolicy()` 仅在 build 注入 meta，内联主题脚本按 sha256 放行，`style-src 'unsafe-inline'` 保留（motion 写 style 属性）；无需外置脚本 | — |
| ~~导航护栏 + `open-external` https 白名单~~ | **已完成**（2026-12-01）：`will-navigate` 只放行自身 URL、`setWindowOpenHandler` 全拒、`will-attach-webview` 拒绝、`open-external` 仅 http(s)。打包版 CDP 验证：React 挂载、`html.dark`、0 条 CSP console、外站跳转被拦、`window.open` 返回 null、`file:` 被拒 | — |
| ~~设备端 `adb shell` 字符集（换行/通配符）~~ | **已完成**（2026-12-01）：文件列表不再 `readlink -f` / `stat -c %s` 走 shell，改 adbkit `device.stat()`；`/sdcard` 由设备端 follow，保留用户导航路径。待真机验证列表与大小 | — |
| ~~依赖升级：Electron ≥ 39.8.10、`node-forge`~~ | **已完成**（2026-12-01）：Electron 39.2.7 → 39.8.10，`npm audit fix` 把 `node-forge` 升到 1.4.4（两条 Forge 通告关闭），adbkit 3.3.9、i18next 25.10.10 / react-i18next 16.6.6（minor）。打包版 CDP 回归：挂载、深色、0 CSP、中文文案正常 | — |
| i18next 27（`deepExtend` DoS 通告 GHSA-6jcc-5g8w-32mx，中等） | 需 react-i18next 18（breaking）；应用只加载本地 JSON，输入不可控 | 独立升级批次 |
| `documents/*.md`（7 语言用户手册）覆盖新 UI（主题切换、音效开关、侧栏折叠位置、逐行删除、argv 复制、下载进度按钮） | 7 语言文案工作 | 单独批次 |
| scrcpy 特性 F1 / F3–F10（uhid 键鼠、动态摄像头列表、熄屏、mkv、音频源、虚拟显示器、无窗口、shortcut-mod、verbosity） | 本计划只做重写；仅 F2 摄像头朝向随 W17 完成 | 独立特性批次 |
| FileManager 做成 `drawer` | 用 `table` + modal 已满足 | 用户要求时 |
| DisplayPage 投屏设置改为顶部卡片 / 分段标签切换 | **原型已做**（2026-12-01，等用户看效果）：beUI `tabs`（`variant="segment"`）4 个分段——画面与音频 / 输入与窗口 / 录制 / 显示器与相机，命令预览保留在分段外；面板保持挂载（`hidden`），dev 下切换满帧。已知：分段内 `<section>` 仍为 6 空格缩进（无 formatter，未手工重排） | 用户接受 → 把各 section 抽成组件（顺带修缩进），并评估编码/服务器页；不接受 → `git checkout -- src/pages/DisplayPage.tsx src/i18n/locales` 回退到 209f322 之后的版本并删除 `tabs.tsx` |
| beUI 其他 220 个组件 | 多为 Web/移动端炫技动效 | 按需 |
| renderer bundle 懒加载（1.8 MB） | Electron 本地加载无感知 | 需要时 |

## Rollback
- 阶段 B/C 各页面独立 `git checkout -- <file>`；R8 删 CSS 前先 `git stash` 或确保 R2–R7 已全部不再引用。
- `package.json` 回滚后 `npm i`。
- beUI 组件源码在 `src/components/motion/`、`src/lib/`，整目录可删。

## Phase log
| 阶段 | 日期 | 证据 | 结论 |
|------|------|------|------|
| A 基础（B1 部分） | 2026-11-30 | `tsc src` 0 · `tsc electron` 0 · `lint` 0 errors · `build` 0 · `rg components/ui` 0 · `rg tailwindcss-animate` 0 · 悬空 import 0 · `motion@14.14`/`@floating-ui/dom@1.8` · reduced-motion 1 处 · `--dur-*` 3 个 · `:root --success/--warning` 还原 · B1.6 后 bundle 53690 字节含 `.h-5{`。五问：主张—T1/T2；最小性—删 10 文件/10 依赖，加 2 依赖，均可指回 B1.1/B1.2；新风险—安装器覆盖状态色（已还原）、legacy Tailwind 指令不扫新文件（已换入口）；反例—三组 rg 负向 + `.h-5` 0→1；可检查性—lint。check-level: lint。subagent 审查按用户决定推迟到阶段 E | Gate 通过（R0/R1 完成） |
| B+C+D 全量重写 | 2026-11-30 | 合并工作区最终复跑：`tsc src` 0 · `tsc electron` 0 · `lint` 0 errors/71 warnings（均 pre-existing）· `build` 0 · `test:args` 51+29 · `index.css` 296 行 · inventory：18 个 TSX 0 旧 class · hex 0 · 内联 style 仅进度条宽度 · 旧 BEM 字面量 0。五问：主张—T10/T11/T12 命令直接对应；最小性—新增文件仅 `ToastHost.tsx`（R7 需要）与 `tmp/css-inventory.mjs`（盘点脚本，gitignored），无多余抽象；新风险—`--destructive` 偏亮导致实心按钮对比度 2.9:1（已加 `--danger-solid` 修复）、beUI `SelectTrigger` 不暴露 aria-label（组件限制，Deferred）、`.dark` 块未启用（Deferred）；反例—T11/T12 负向 rg、T10 行数上限；可检查性—lint+类型+脚本。check-level: lint。**subagent 审查按用户决定推迟到阶段 E** | Gate 通过；进入 R9 用户验收 |
| D 细节修正 | 2026-11-30 | R9 反馈五项全部处置后复跑：`tsc src` 0 · `tsc electron` 0 · `lint` 0 errors/73 warnings（+2 为 beUI `theme-toggle.tsx` 自带 react-refresh）· `build` 0 · `test:args` 51+29；spot：`TitleBar` `variant="circle" start="top-right"`、`main.tsx` ThemeProvider、`Sidebar` `PanelLeftOpen/Close`、`CloseConfirmDialog` `text-base font-medium`、`index.html` 预置 `dark`。五问：主张—D1–D5 各有代码位置；最小性—新增依赖 `next-themes`（D2 必需），补丁 2 处（switch / theme-toggle）均指回 D4/D2；新风险—浅色模式 hover 对比偏弱、Electron 窗口 `backgroundColor` 仍固定深色（浅色下首帧）、`ThemeToggle` 无 forwardRef 不能包 Tooltip（退回 `title`）；反例—hex/style rg 负向；可检查性—lint+类型。check-level: lint | Gate 通过；进入 R9 第二次验收 |
| D6–D10 R9-2 修正 | 2026-11-30 | 复跑：`tsc src` 0 · `tsc electron` 0 · `lint` 0 errors/73 warnings（`tmp/` 加入 eslint ignore，此前 4 个 error 来自探针 bundle）· `build` 0 · `test:args` 51+29。探针证据：Electron 隐藏窗口 `prefers-reduced-motion=false`；可见窗口中原版 `motion.svg` Spinner 与 `motion.div` 对照均连续旋转（25°→98°→208°→347°）。五问：主张—D6/D7/D9 各有 rg 锚点；最小性—无新依赖，ServerPage 只加一个 state；新风险—D10 两次误诊已记录（注册表误读、隐藏窗口 rAF 节流），提醒后续动画问题必须可见窗口复测；反例—Spinner 原版可见窗口旋转（排除组件 bug）；可检查性—lint+类型。check-level: lint | Gate 通过；进入 R9 第三次验收 |
| D11–D14 R9-3/4 修正 | 2026-11-30 | 复跑：`tsc src` 0 · `tsc electron` 0 · `lint` 0 errors/75 warnings · `build` 0 · `test:args` 51+29；`rg "title=\{"` 渲染组件 0（仅未用 Rail 残留）；`AnimatedSidebar*` 10 处；`w-16/w-56` 0；`group-hover:opacity-0` 1。**D14 探针链**：真实 `MorphingModal` + StrictMode 内 motion 循环恒单位矩阵而 CSS 动画正常 → 逐项排除 `inert`/`filter`/`layout`/`opacity` → 锁定 `AnimatePresence initial={false}`（a–d 冻结、e 正常）→ Spinner 改 CSS `animate-spin` → 可见窗口 + 真实产物 CSS 复测 21°→130°→255°。五问：主张—D11/D12/D13 各有 rg 锚点，D14 有探针数值；最小性—新增依赖 0（animated-sidebar 文件由 R1 批准的 registry 引入），beUI 补丁 4 处均可指回 D12/D13/D14；新风险—active 高亮改为品牌淡底（偏离 beUI 默认，已记录可改回）、折叠态 Tooltip 仅折叠时启用、<768px 移动抽屉不可达；反例—`AnimatePresence` 对照组 e 旋转、`title=` 负向 rg；可检查性—lint+类型+探针。check-level: lint | Gate 通过；进入 R9 第四次验收 |
| D15–D19 + E 微动效/音效 | 2026-11-30 | 最终复跑：`tsc src` 0 · `tsc electron` 0 · `lint` 0 errors/82 warnings · `build` 0 · `test:args` 51+29 · 15 个新 i18n key × 7 locale · 7 个微动效组件共 10 处接入（DeviceCard 2 / UpdateDialog 2 / DisplayPage 2 / DevicePage / EncodingPage / ServerPage / FileManager 各 1）· 原生 `title` 0 · 页面/组件 hex 0 · `index.css` 324 行。beUI 源码补丁累计：React 18 类型（merge-refs / tooltip positioner / animated-sidebar ×2 / delete-button / react-inert.d.ts）、运行时（select 自导入路径、`inert` 布尔→`""` ×6、Spinner CSS spin、Loader/ThemeToggle `reduce=false`、ThemeToggle/MuteToggle forwardRef、StatusIcon 语义色、menu-button 折叠居中与圆角、sidebar active 品牌淡底、pill 形状读 context）。五问：主张—各 F 条目有 rg 锚点 + tsc/build；最小性—7 个组件全部指回用户选定的清单，音效仅反馈类；新风险—modal 内 motion 无限循环冻结仍影响 DownloadButton 条纹/StatusIcon 呼吸弧（装饰性，已记 Deferred）、FileManager 删除从工具栏改为逐行、生产 DevTools 关闭需打包验证；反例—`title=`/hex 负向 rg；可检查性—lint+类型。check-level: lint。**subagent 审查按用户决定推迟到阶段 F** | Gate 通过；进入 R9 第五次验收（含听觉） |
| D20–D21 + G 综合审查 | 2026-11-30 | 用户 R9-5 反馈后：React 19 升级（`react@19.3.1`，撤全部 React 18 补丁）、`next-themes` 替换为 `src/lib/theme.tsx`；最终复跑 `tsc src` 0 · `tsc electron` 0 · `lint` 0 errors/81 warnings · `build` 0 · `test:args` 51+29。**双审归档** `.devflow/beui-incremental-migration/review-final.md`：reviewer APPROVE_WITH_NOTES（6 条已修，含 DownloadButton CSS keyframes）；guard PASS（4 条已修：DeleteButton 防双击、`devTools:!isPackaged`、dev 分支只认 isPackaged、AudioContext 预热；CSP / 导航护栏 / 设备端 shell / 依赖升级登记 Deferred）。**文档整理**按 IMA v3.0 完成（G3），32 条相对链接 0 断链。五问：主张—G1/G2 各有代码位置与复跑；最小性—无新依赖，净减 46 包；新风险—打包 DevTools 验证因 electron-builder symlink 特权未完成（环境）、真机 T7–T16 无设备；反例—`rg "\bexec\("` 0、`shell:true` 0、IPC/preload 面与 HEAD 逐一相同；可检查性—lint+类型+guard 探针。check-level: lint | Gate 通过；Status → done（打包验证与真机项转后续批次） |
| dev 掉帧排查 | 2026-12-01 | 用户反馈 dev 下导航/下拉掉帧。真实 dev 环境 CDP 实测：切换 255–278ms 到首帧（profile：~190ms 为 React dev `jsxDEV` 重渲染所有保活页）→ `App` 的 `TabPanel` memo 后 28–34ms；Select 打开 ~100ms（页面级 `openSelect` 整页重渲染）→ `createSelectGroup` 外部 store 后 7–10ms、0 掉帧；选中一项 ~170ms 为单页重渲染（生产 <7ms），留给 section 抽组件。打包版生产 React 全程 0 掉帧 | 记录于 development.md「Dev-mode frame pacing」 |
| A 基础（B1 部分） | 2026-11-30 | `tsc src` 0 · `tsc electron` 0 · `lint` 0 errors · `build` 0 · `rg components/ui` 0 · `rg tailwindcss-animate` 0 · 悬空 import 0 · `motion@14.14`/`@floating-ui/dom@1.8` · reduced-motion 1 处 · `--dur-*` 3 个 · `:root --success/--warning` 还原 · B1.6 后 bundle 53690 字节含 `.h-5{`。五问：主张—T1/T2；最小性—删 10 文件/10 依赖，加 2 依赖，均可指回 B1.1/B1.2；新风险—安装器覆盖状态色（已还原）、legacy Tailwind 指令不扫新文件（已换入口）；反例—三组 rg 负向 + `.h-5` 0→1；可检查性—lint。check-level: lint。subagent 审查按用户决定推迟到阶段 E | Gate 通过（R0 完成；R1 待做） |
