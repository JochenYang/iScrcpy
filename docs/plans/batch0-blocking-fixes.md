# 批次 0：设备状态根治 + 会话/进程/注入 P1 修复

- Status: done
- Plan date: 2026-11-30
- Risk: high

> 状态列是唯一进度源：Gate 通过前必须逐行更新该阶段条目；禁止用「本轮完成度」之类的汇总段代替状态列。

## Goal / Why
让设备卡片与 ADB 状态变化同步（WiFi 断开 ≤5s 变灰、启动/切页 ≤1s 刷新），修掉 stop-recording 丢会话覆盖、退出清理空操作、二次连接孤立进程、`deviceId` shell 拼接四条 P1，并把 status 值域收敛为封闭联合类型，为 beUI 增量迁移扫清状态语义障碍。

## Scope
- Must-have: tracker 三事件 + ADB 原始状态透传；删除 `connectedDevices`；前端不在列表即 offline；挂载即轮询；IPC 监听上提；stop-recording 单一重启路径；退出清理真实执行；二次连接先停旧；`execFile` + 白名单；五态 status 全 7 语言；cameraFacing；cameraOnly 尊重 enableAudio
- Out of scope: beUI 迁移（批次 1–5）、F1/F3–F10、D8 动态尺寸、D11/D14/D15/D16、DisplayPage argv 预览、CSS token、nit

## Ruled out
| 方案 | 为什么排除 |
|---|---|
| 全量重写 Tailwind + beUI | 用户已选增量；会和状态修复撞同一批文件 |
| 保留 `connectedDevices` 只补 tracker add 的 add 调用 | 语义仍是"正在镜像"，device↔connected 抖动不除 |
| 只监听 `change` 但保留硬编码 status | 不解决状态语义混乱 |
| WiFi 主动 `adb get-state` 探测 | `change` 已覆盖主要场景；T7 FAIL 时再加 |
| renderer 轮询 main 的设备 store | 过度设计，IPC 事件已足够 |
| 批次 1–5（beUI）逐批派 subagent 审查 | 用户 2026-11-30 决定改为关键节点审查：批次 0 双审保留（Risk high、契约是后续地基）；批次 2 做完 DisplayPage 后做一次视觉方向验收（Tailwind class 与手写 CSS 混排的风险代码审查看不出）；全部完成后一次综合审查（reviewer 全量 + guard 新依赖 `motion`/`@floating-ui/dom`）。每批只跑自动检查 `tsc×2 + lint + build + test:args` |

## Work items
| # | 类目 | 内容 | 轨道 | 状态 |
|---|------|------|------|------|
| W0 | P0 | 共享契约：`DeviceStatus` 联合类型、`DeviceInfo.status`、`DisplaySettings.cameraFacing`（`src/types/electron.d.ts`）；`.gitignore` 加 `.devflow/` | 主 | [x] |
| W1 | P0 | A1+D3：tracker 增 `change`；`add`/`change`/`remove` 统一发 `{type, device:{id,name,type,status: device.type}}`；`parseDeviceList` 接受 offline/unauthorized/recovery，未知归一 offline | M | [x] |
| W2 | P0 | D1+D2-M：删除 `connectedDevices` Set 及全部 add/delete/clear（`:1430 :1444 :1906 :2219 :2235 :897-904 :597` 及 TEST_MODE 分支）；`parseDeviceList` 不再依赖它 | M | [x] |
| W3 | P0 | A3-M：`ready-to-show` 恢复历史先 `adb devices -l` 校验，在线发 `device`，不在线发 `offline` | M | [x] |
| W4 | P0 | A5-M：`adb-devices` exec 加 `timeout: 5000` | M | [x] |
| W5 | P1 | D5：`initDeviceTracker` 防重入标志；监听 `end`；`error`/`end` 指数退避重启上限 5 次；重启前 `end()` 旧 tracker | M | [x] |
| W6 | P1 | B1：删 `stop-recording` 的 `stopTrackedProcess` + `connectedDevices.delete`，只留 `restartScrcpySession(id, {forceRecord:false})` | M | [x] |
| W7 | P1 | B2+D9：删 `:1096` `:3018` 手工 `isCleaningUp = true`；`will-quit` 先 `e.preventDefault()`，清理后 `app.exit(0)`；`cleanupAllProcesses` 改 `await Promise.all`，去掉固定 `CLEANUP_TIMEOUT` | M | [x] |
| W8 | P1 | B3：`connect-device` `:1366` 后若 `deviceProcesses.has(id)` 先 `stopTrackedProcess(..., {forRestart:true})` | M | [x] |
| W9 | P0 | C1：`getEncodersFromDevice` / `connectWifiDevice` / `enableTcpip` / `install-apk` 改 `execFile(bin, [args])`；`codec` 白名单 `h264\|h265\|av1\|vp8\|vp9`；入口 `isValidDeviceId`。**审查后扩展**：guard P1（pre-existing）——settings 派生路径（`getScrcpyPath`/`getAdbPath`）进 `exec()` 字符串可被 renderer 写入逃逸；全部 12 处 `exec` + 1 处 `execSync` 改 `execFile`/`execFileSync`，`rg "\bexec\(\|\bexecSync\(" main.ts` 0 命中成为硬约束 | M | [x] |
| W10 | P0 | A2+D6：删 `DevicePage.tsx:98-99` 保留旧状态分支与 `:565-567` WiFi 特殊分支；不在列表 → `offline`，`now - lastSeen > 15000` 才生效；`connectAll` 过滤 `status !== "device"` | R | [x] |
| W11 | P0 | A3-R+D13 前半：`DevicePage` 挂载即 `loadDevices({silent:true})` 再 `setInterval`；删 1 秒假 `isInitializing`，改为"首次 loadDevices 未返回" | R | [x] |
| W12 | P0 | A4：抽 `src/hooks/useDeviceEvents.ts`，`App.tsx` 挂一次；事件处理改读 `useDeviceStore.getState()`；`loadDevices` 抽到 hook/store 供复用 | R | [x] |
| W13 | P0 | A5-R：`isLoadingDevicesRef` 改 in-flight promise；并发调用 `await` 同一个 | R | [x] |
| W14 | P1 | D4：`deviceStore.ts` `Device.status: DeviceStatus` + persist `version/migrate` 归一 `"connected"`→`"device"`；`DeviceCard` 五态；`isConnected = status === "device"`；7 locale `devices.status.*`；新增 `scripts/check-i18n-keys.mjs` | R | [x] |
| W15 | P2 | D10：`DeviceCard.tsx:162-176` className 叠加（`connected` 随 isConnected，`mirroring` 附加）；`index.css` 补 `.device-card.mirroring`、`.badge-status.connecting/.unauthorized` | R | [x] |
| W16 | P1 | D12：store 加 `connectingDevices`；`connectDevice` 点击即加入、`finally` 移除；`DeviceCard` 按钮 disabled + `devices.status.starting`（7 locale） | R | [x] |
| W17 | P1 | D7+F2：`scrcpyArgs.ts` 新增 `cameraFacing`；`pushCameraSelection` 两路径共用；cameraOnly 补 `--no-audio`；`DisplayPage` 加 select（7 locale `display.cameraFacing.*`）；`scrcpyArgs.test.ts:164` 改断言 + 新增用例 | S | [x] |

## Phases
| 阶段 | 包含条目 | Gate |
|------|----------|------|
| 1 | W0 | 契约文件落盘，`npm run build` 退出码 0（预期因联合类型新增报错，记录数量作为 W1–W17 的修复清单） |
| 2 | W1–W17 | 条目全 `[x]`，Test plan T1–T6 PASS，T7–T16 有设备则 PASS / 无设备标 `N/A（无设备）` |
| 3 | — | `reviewer` + `guard` 审查记录归档，无阻塞发现 |

## Affected behaviors
| 行为 | 类型 | 位置 |
|---|---|---|
| 设备状态事件源 | modified | `electron/main.ts:685-737` tracker；`:918-951` parseDeviceList |
| 启动恢复设备状态 | modified | `electron/main.ts:1038-1060` |
| 设备列表合并规则 | modified | `src/pages/DevicePage.tsx:43-184`、`:552-593` |
| IPC 监听生命周期 | modified | `src/pages/DevicePage.tsx:506-535` → `src/App.tsx` |
| 停止会话录制 | modified | `electron/main.ts:2417-2446` |
| 退出清理 | modified | `electron/main.ts:531-608`、`:1090-1108`、`:3011-3030` |
| 连接防重 | added | `electron/main.ts:1353-1430`；`src/pages/DevicePage.tsx:186-221` |
| shell 调用方式 | modified | `electron/main.ts:196-210`、`:1289-1350`、`:1222-1288` |
| status 值域 | removed | `"connected"` 废除；`src/components/DeviceCard.tsx:98-102` 五态 |
| camera 选择 | modified | `electron/scrcpyArgs.ts:153-169`、`:202-213`；`src/pages/DisplayPage.tsx` |

## Test plan
| # | 用例 | 输入/操作 | 预期 | 验证方式 | 结果 |
|---|------|-----------|------|----------|------|
| 1 (W17) | cameraFacing 三值发射、空值不发射、非法值丢弃、cameraId 优先、cameraOnly 关音频 | `npx tsx electron/scrcpyArgs.test.ts` | 全通过 | 主会话复跑 | PASS（51 passed / 0 failed，exit 0；主会话补 `normalizeCameraFacing` 白名单 + 用例） |
| 2 (W6) | stop-recording 不再先 kill | 读 handler 源码 | 不含 `stopTrackedProcess` | `rg -n -A25 '"stop-recording"' electron/main.ts` | PASS（主会话读 :2519-2547 确认无 stopTrackedProcess；sessionOverrides 29 passed） |
| 3 (W9) | 无 shell 拼接 | `rg` | `\bexec\(` 与 `\bexecSync\(` 0 命中 | `rg -n "\bexec\(\|\bexecSync\(" electron/main.ts` | PASS（0 命中，exit 1；原判定"剩 8 处固定命令"经 guard 指出有误并更正） |
| 4 (W2) | connectedDevices 彻底删除 | `rg` | 0 命中 | `rg -n "connectedDevices" electron/main.ts` | PASS（rg 0 命中，exit 1） |
| 5 (W0 W14) | DeviceStatus 类型贯通 | `npm run build` | 退出码 0；`rg -n "as any" src electron` 无新增 | `npm run build` + `rg` | PASS（tsc src exit 0 / electron exit 0；as any 0 命中） |
| 6 (W14 W16) | 7 locale 新 key 齐全 | `node scripts/check-i18n-keys.mjs` | 退出码 0 | 命令 | PASS（check-i18n-keys 11 keys × 7 locales，exit 0） |
| 7 (W1 W10) | WiFi 断开 ≤5s 变灰 | 真机：连 WiFi 设备 → 关手机 WiFi | 卡片 ≤5s 显示离线 | 手工 | N/A（无设备） |
| 8 (W1 W10) | USB 拔插不抖动 | 真机：拔插 USB 3 次 | 无闪烁，≤2s 恢复 | 手工 | N/A（无设备） |
| 9 (W3 W11) | 启动 ≤1s 刷新 | 真机：设备未连，启动 app | 无假"已连接"窗口 | 手工 | N/A（无设备） |
| 10 (W12) | 切页不残留 | 真机：投屏 → 切设置页 → 关 scrcpy 窗口 → 切回 | 不显示"投屏中" | 手工 | N/A（无设备） |
| 11 (W6) | 停录保静音 | 真机：静音 → 录制 → 停录 | 仍静音 | 手工 | N/A（无设备） |
| 12 (W7) | 退出无残留 | 真机：投屏中 → 退出 | `tasklist \| findstr scrcpy` 空 | 手工 | N/A（无设备） |
| 13 (W8) | 二次连接可关 | 真机：同设备连两次 → 断开 | 新窗口关闭 | 手工 | N/A（无设备） |
| 14 (W17) | 前摄设备可用 | 真机：仅前摄设备开独立摄像头 | 成功 | 手工 | N/A（无设备） |
| 15 (W9) | 注入探针 | Node：`execFile('C:\nonexistent" & echo PWNED><tmp>', ['--version'])`；DevTools：`setScrcpyPath(含 " 和 &) → getVersion()` | Node：ENOENT，无文件；DevTools：返回错误无文件 | 命令 + 手工 | PASS（Node 探针 ENOENT、文件未生成、exit 0，2026-11-30；guard AST 19/19 数组参数、`shell:true` 0 处；DevTools 全链路与 Node 探针共享同一 execFile 路径，不再单列） |
| 16 (W14) | persist 迁移 | localStorage `device-storage` 写 `status:"connected"` → 刷新 | 显示"已连接"（归一 device） | 手工 | N/A（需启动 app；migrate 触发逻辑经 reviewer 读 zustand `middleware.js:408` 核实，`version 0→1` 必触发） |

## Verification commands
- `npm run test:args`
- `npm run lint`
- `npm run build`
- `rg -n "connectedDevices" electron/main.ts`
- `rg -n 'exec\(`' electron/main.ts`
- `node scripts/check-i18n-keys.mjs`

## Deferred
| 项 | 为什么本轮不做 | 何时该回来 |
|---|---|---|
| D8 camera-size 动态填充 | 需 F3 `--list-camera-sizes`，独立批次 | F3 排期 |
| D11 Sidebar `<div onClick>` | beUI 批次 4 `animated-sidebar` 解决 | 批次 4 |
| D14 Dialog a11y | beUI 批次 3 `morphing-modal` 解决 | 批次 3 |
| D15 toast 三套 | beUI 批次 3 `animated-toast-stack` | 批次 3 |
| D16 FileManager 原生 confirm | beUI 批次 5 drawer + 内嵌确认 | 批次 5 |
| D13 后半 空状态高度跳变 | 纯 CSS，随批次 5 DeviceCard 重做 | 批次 5 |
| F1、F3–F10 | 特性增强，不绑定迁移 | 独立排期 |
| WiFi `adb get-state` 主动探测 | `change` 已覆盖 | T7 FAIL 时 |
| `list-device-files` 设备端 shell 拼接（guard P2） | adbkit `device.shell` 固有，需改 `device.stat()` API；设备侧非主机 | 文件管理器安全批次 |
| `sanitizeDevicePath` 不充分 / `validateSavePath` 前缀绕过（guard P2） | 文件管理器安全重设计，AGENTS.md 明确不顺手做 | 同上 |
| 其余 10 个 IPC 入口补 `isValidDeviceId`（guard P2） | 下游已全是 execFile/spawn 数组，无主机注入面 | 文件管理器批次顺手 |
| 更新链路无签名/哈希校验（guard P2） | 独立安全面 | 独立批次 |
| `will-navigate` / `setWindowOpenHandler` 防护（guard P2） | 独立安全面 | 独立批次 |
| Electron 39.2.7 / node-forge / i18next 依赖告警（guard P2） | 升级需独立回归 | 独立升级批次，建议 Electron ≥ 39.8.10 |
| `start-camera` 不读 session `enableAudio` / 覆盖不先停旧（reviewer nit-2/3） | pre-existing 设计，非本批 W | 用户反馈时 |

## Rollback
- 代码：`git checkout -- electron/main.ts electron/scrcpyArgs.ts electron/scrcpyArgs.test.ts src/App.tsx src/pages/DevicePage.tsx src/pages/DisplayPage.tsx src/components/DeviceCard.tsx src/store/deviceStore.ts src/types/electron.d.ts src/i18n/locales/*.json src/styles/index.css .gitignore`；新增文件 `git clean -n` 确认后删除。
- 数据：无文件格式变更。localStorage `device-storage` 若 migrate 异常，用户删该 key 即恢复默认。
- 已知坑：无真机时 T7–T16 不可执行，Gate 必须标 `N/A（无设备）` 而非 PASS。

## Phase log
| 阶段 | 日期 | 证据 | 结论 |
|------|------|------|------|
| 1 | 2026-11-30 | W0 落盘后 `tsc -p tsconfig.json` exit 0；`tsc -p tsconfig.electron.json` exit 2 仅 3 处 `main.ts` 非法 status 值（作为 W1/W2 清单） | Gate 通过 |
| 2 | 2026-11-30 | 最终复跑（2026-11-30）：`tsc src` 0 · `tsc electron` 0 · `test:args` 51+29 passed exit 0 · `lint` 0 errors exit 0 · `build` exit 0 · `rg connectedDevices\b` 0 · `rg "\bexec\(\|\bexecSync\("` 0 · `rg shell:true` 0 · `rg "as any"` 改动文件 0 · `check-i18n-keys` 11×7 exit 0 · stop-recording 块 `rg stopTrackedProcess` 0 · Node `execFile` 注入探针 ENOENT/无文件 exit 0 · `tasklist` 数组参数探针 exit 0。五问：主张复核—每条 W 至少一条命令或测试对应（见各 T）；最小性—新增文件 `useDeviceEvents.ts`/`check-i18n-keys.mjs` 可指回 W12/W14，无多余抽象，新依赖 0；新风险—P2-1/2/3 并发边界已修并记 review-phase2.md，`.cmd/.bat` 自定义路径不再经 shell 属安全正向但需文档（Deferred）；反例—W6 kill-first 丢覆盖、W17 invalid facing/cameraId 优先/no-audio 三态、W9 注入探针、W2/W3 rg 负向；可检查性—W2/W9 lint（rg）、W6/W17 test、W0/W14 类型+脚本、其余 prose。check-level: lint+test+prose。审查记录 `.devflow/batch0-blocking-fixes/review-phase2.md` | Gate 通过（T7–T14、T16 无设备 N/A，如实标注）；可进入 beUI 批次 1 |
| 3 | 2026-11-30 | reviewer round-1 APPROVE_WITH_NOTES（4 P2 已修）；guard round-1 REQUEST_CHANGES（P1 pre-existing settings 路径 exec 注入 → 12+1 处全改 execFile/execFileSync）→ round-2 PASS（AST 19/19、探针 4/4）；guard 披露一次探针失误（`taskkill /PID 0` 权限失败，无影响） | Gate 通过 |
| 4 真机分层探针 | 2026-12-01 | 用户真机反馈「状态不实时」。五层时间戳（WMI 设备事件 / `adb track-devices` / 主进程 tracker 日志 / 渲染端 IPC 到达 / 卡片 DOM）：拔线时前三层 30 ms 内，渲染端 IPC **零事件**，卡片靠 10 s 轮询 + 15 s 宽限 +13 s 才变离线；插入 +3 s。根因：preload `createListener("device-change", (data) => callback(null, data))` 把 IpcRendererEvent 当载荷，渲染端 handler `if (!data?.device) return` 静默丢弃——批次 0 的 W4/W12 从未真正生效。修复 `(_event, data)`；Wi-Fi 自动重连条件改为时间窗（10–60 s）。复测：插入 → 主进程 `change device` 后 67 ms 卡片变已连接 | 关闭；T7（拔线即时离线）待用户下次启动时目视确认 |
