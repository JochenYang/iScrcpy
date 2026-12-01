# scrcpy 5.0.1 特性增强（F1 / F3–F10）

- Status: active
- Plan date: 2026-11-30
- Risk: medium（改 argv builder 与设置字段；全部 flag 已对捆绑 scrcpy `--help` 核对）

> 来源：2026-11-30 审查的「可暴露但缺失」清单。F2 摄像头朝向已随 beUI 计划 W17 完成。本计划不碰设备状态 / 会话 / 进程逻辑。

## Goal / Why
把 scrcpy 5.0.1 已支持、GUI 未暴露的高价值特性接到显示设置页，扩展名全部走 `buildScrcpyArgs()`（AGENTS.md 硬规则 1/5）。成功标准：每个 flag 在 bundle help 中存在、builder 单测覆盖发射/不发射两种情形、7 语言文案齐。

## Scope
- Must-have: W1–W9；全部新字段有默认值，旧 settings.json 无字段时行为不变（除 W4 录制格式默认 mkv，见 Ruled out）
- Out of scope: 设备状态逻辑、IPC 面以外的安全改造、`--v4l2-*` / `--otg` / `--mouse-bind` / `--pause-on-exit` / `--no-mipmaps` / `--background-color` / `--window-x/y` / codec-options

## Ruled out
| 方案 | 为什么排除 |
|---|---|
| 录制格式保持 mp4 默认 | 审查结论：mp4 被 `taskkill /F` 杀坏时无 moov；mkv 崩溃安全，`repairRecordingFile` 只是补丁。改默认 mkv 并在 UI 标注 |
| `--list-camera-sizes` 动态尺寸下拉 | 输出格式需真机确认；本轮只做 `--list-cameras` / `--list-displays`，尺寸下拉留到有设备 |
| `--start-app` 与 `--new-display` 强绑定 | scrcpy 允许独立使用；GUI 分开两个控件，`--start-app` 校验包名 |

## Work items
| # | 类目 | 内容 | 状态 |
|---|------|------|------|
| W1 | P0 | F1 `--keyboard` / `--mouse`：`keyboardMode` `mouseMode` ∈ `sdk\|uhid\|aoa`，默认 sdk 不发射；DisplayPage 两个 Select。**真机**：Windows 上 scrcpy 拒绝 `aoa`（仅 OTG），UI 在 Windows 置灰 AOA | [x] |
| W2 | P0 | F6 `--audio-source` ∈ `output\|playback\|mic`（默认 output 不发射）+ `audioDup`（仅 playback **且音频启用** 时发射，真机确认 `--no-audio --audio-dup` 报错；单测锁定） | [x] |
| W3 | P0 | F4 `-S/--turn-screen-off`、`--power-off-on-close` 两个 bool 开关（「窗口行为」区） | [x] |
| W4 | P0 | F5 `recordFormat` ∈ `mp4\|mkv`，**默认 mkv**，仅录制时发射 `--record-format`；`recordOrientation` 仅录制且 ≠0 发射。**主会话补丁**：`recordExtension()` 让四处录制路径按格式生成扩展名；`stop-recording` 对 `.mkv` 跳过 ffmpeg 修复 | [x] |
| W5 | P1 | F7 `newDisplay` + `newDisplaySize`（`WxH[/dpi]` 正则，非法不发射）+ `startApp`（`^\??[A-Za-z0-9_.]+$`）。**真机**：`--new-display` 与 `--display-id`、camera source 互斥 → builder 让 new-display 优先，UI 开启时禁用 display id | [x] |
| W6 | P1 | F8 `noWindow` 仅录制时发射，非录制单测锁定 | [x] |
| W7 | P1 | F9 `shortcutMod` 六值白名单，空不发射 | [x] |
| W8 | P1 | F10 `verbosity`（默认 info 不发射）+ `printFps` → ServerPage「日志」区；字段存 display slice，随 `handleSave` 批量保存 | [x] |
| W9 | P2 | F3 IPC `list-cameras` / `list-displays`（`isValidDeviceId`、execFile 15 s）；真实输出为 `--camera-id=N`，解析器 `parseScrcpyListIds` 放在 `scrcpyArgs.ts` 并用真机输出做单测；DisplayPage 相机/显示器「从设备读取」 | [x] |
| W10 | P0 | 单测 127 + 29 全过；HEAD 快照 `["-s","ABC123","--max-size","1920","--video-bit-rate","8M","--max-fps","60"]` 锁定旧设置行为 | [x] |
| W11 | P1 | i18n 68 key × 7；CHANGELOG；architecture IPC 表 | [x] |

## Phases
| 阶段 | 包含条目 | Gate |
|------|----------|------|
| 1 构建器 | W1–W8, W10 | `npm run test:args` 全过；每个发射 flag 在 `app/win/scrcpy.exe --help` 中存在 |
| 2 UI + IPC + 文案 | W9, W11 | tsc×2 0 · lint 0 errors · build 0 · `check-i18n-keys` 0 |
| 3 审查 | — | reviewer 审 builder 单测与 UI 接线；真机验证清单交用户 |

## Affected behaviors
| 行为 | 类型 | 位置 |
|---|---|---|
| argv 构建 | modified | `electron/scrcpyArgs.ts` |
| 设置字段 | added | `src/types/electron.d.ts`、`electron/main.ts` 本地接口与默认值、`src/pages/DisplayPage.tsx` 本地接口 |
| 显示设置页控件 | added | `src/pages/DisplayPage.tsx`（键盘/鼠标/音频源/熄屏/录制格式与方向/虚拟显示器/无窗口/快捷键） |
| 服务器页控件 | added | `src/pages/ServerPage.tsx`（verbosity / print-fps） |
| IPC | added | `electron/main.ts` `list-cameras` `list-displays`；`electron/preload.ts`；`src/utils/electron.ts` |

## Test plan
| # | 用例 | 验证方式 | 结果 |
|---|------|----------|------|
| 1 | 新 flag 发射/不发射矩阵 | `npm run test:args` | 通过：131 + 29（含审查补的 `enableVideo:false + newDisplay` 不发射、解析器噪音输入用例） |
| 2 | flag 存在性 | `app/win/scrcpy.exe --help \| rg "<flag>"` | 通过（reviewer 实跑 `--help` 全部存在）；`--no-video --new-display` → exit 1 已由 builder 门控挡住 |
| 3 | 旧 settings 无新字段 → argv 不变 | 单测快照 | 通过（HEAD vs 工作区 14 组矩阵：10 组逐字相同，4 组仅新增 `--record-format=mkv`，即 W4 声明的例外） |
| 4 | 类型 / lint / build | tsc×2、lint、build | 通过：tsc×2 0 · lint 0 errors · build 0 |
| 5 | 7 语言 key | `node scripts/check-i18n-keys.mjs <keys>` | 通过（68 key + 审查补的 `display.newDisplay.needsVideo`） |
| 6 | 真机：uhid 键鼠、熄屏、mkv 录制可播、audio-source mic/playback、new-display+start-app、no-window 录制、verbosity 日志出现在日志页 | 手工 | pending（需设备） |
| 7 | 真机：`--list-cameras` / `--list-displays` 解析出条目 | 手工 | parser 已用真机输出单测（`["0"…"5"]` / `["0"]`）；GUI 按钮待设备 |

## Verification commands
- `npm run test:args`
- `npx tsc --noEmit -p tsconfig.json && npx tsc --noEmit -p tsconfig.electron.json`
- `npm run lint && npm run build`
- `node scripts/check-i18n-keys.mjs <keys>`

## Deferred
| 项 | 何时回来 |
|---|---|
| `--list-camera-sizes` 动态尺寸下拉 | 有设备抓到真实输出格式后 |
| `--camera-ar` 比例选择 | 同上 |
| 真机验证 T6/T7 | 有设备时 |
| scrcpy stdout/stderr 以 `debug` 记录，`--print-fps` / `--verbosity` 输出要把日志级别调到调试才可见（zh-CN 文案写「可在日志页查看」） | 审查 P3；要么文案加说明，要么开启时以 info 记录 | 下一批 |
| Windows 上手改 settings.json 持久化 `aoa` 仍会发射（UI 已置灰不可选） | 审查 P3，概率低 | builder 加平台参数时一并归一 |
| DisplayPage 命令预览是 builder 的第二份实现（白名单外值与实际 argv 不一致） | pre-existing 模式，本批只同步了 `--new-display` 门控 | 需要时改为复用 builder 输出 |
| `--start-app=+pkg`（force-stop）与 `--new-display=/240`（仅 dpi）正则比 scrcpy 窄 | 可接受 | — |

## Rollback
仅本计划新增文件/字段；`git checkout -- <files>` 即可，旧 settings 不含新字段时 builder 行为与 HEAD 一致（W10 回归锁定）。

## Phase log
| 阶段 | 日期 | 证据 | 结论 |
|------|------|------|------|
| 1–2 构建器 + UI | 2026-11-30 | `test:args` 127 + 29 · tsc×2 0 · lint 0 errors · build 0 · `check-i18n-keys` 0（68 key） | W1–W11 完成 |
| 3 审查 round 1 | 2026-12-01 | reviewer：`REQUEST_CHANGES`（记录 `.devflow/scrcpy-features/review-round1.md`）。已修：**P1** `--new-display` 与 `--no-video` 同时发射 → scrcpy exit 1（builder 门控 `enableVideo`，UI 置灰 + `needsVideo` 提示，单测 ×3）；**P2** 自定义 `.mp4` 路径 + 默认 mkv 会把 Matroska 写进 `.mp4` 文件名（`resolveRecordPath` 改写扩展名，修复跳过改按 `recordFormat`）、keep-alive 下 DisplayPage 用挂载时的旧值回写 `verbosity/printFps`（保存时剔除这两字段）、解析器噪音泄漏 `"adb"`/`"-"`/`"Some"`（回退只认行首数字 + 用例）；**P3** `listDeviceTargets` 缺 `ADB` env、`ext` 默认 `.mp4` 与 mkv 默认相反（改 `.mkv`）。复验 `test:args` 131 + 29 · tsc×2 0 · lint 0 errors · build 0 · i18n 0 | P1 关闭；其余 P3 记入 Deferred |
