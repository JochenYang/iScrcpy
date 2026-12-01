# 更新链路 GitHub 镜像（gh-proxy.com）

- Status: active（代码完成；待真机「直连不可达」场景验证后转 done）
- Plan date: 2026-11-30
- Risk: medium（改更新下载路径；第三方代理见证字节流，无哈希校验）

## Goal / Why
中国大陆用户不挂梯子也能检查更新与下载安装包。gh-proxy.com 仅支持 `github.com` / `raw.githubusercontent.com` / gist / archive，**不支持 `github.io`**，因此版本检查需要第二个源（仓库内 `version.json` 的 raw 地址）。

## Scope
- Must-have: W1–W4；默认 `auto`，旧行为在直连可达时完全不变
- Out of scope: 校验和 / 签名（记 Deferred）、`openExternal` 的发布页链接、镜像站可配置 URL（只接入 gh-proxy.com，避免开放代理 SSRF）

## Ruled out
| 方案 | 为什么排除 |
|---|---|
| 只接 gh-proxy 不加开关 | 企业/海外网络下代理反而更慢；需要 direct 选项 |
| 让用户自填代理 URL | 任意 URL 前缀 = 下载任意内容；只允许白名单主机经固定前缀 |
| 版本检查只走 Pages | 代理不支持 github.io；用 raw 作为镜像源 |

## Work items
| # | 类目 | 内容 | 状态 |
|---|------|------|------|
| W1 | P0 | `electron/main.ts`：`GH_PROXY_PREFIX`、`GITHUB_RAW_VERSION_URL`、`withGhProxy(url)`（仅白名单主机，否则返回 null 并告警）；`settings.server.updateMirror?: "auto"\|"direct"\|"proxy"` 默认 auto；`fetchJsonWithTimeout(url, ms)`（`AbortSignal.timeout`）；`check-for-updates` 按镜像设置：direct → Pages；proxy → raw 经镜像；auto → Pages 直连 6 s，失败再 raw 经镜像 20 s；记录 `updateRoute`。**实际**：`withGhProxy` 最终未被下载路径直接复用（下载用 `RELEASE_DOWNLOAD_PREFIX` 严格校验 + 同一前缀），保留为白名单辅助 | [x] |
| W2 | P0 | `download-update`：校验 `downloadUrl` 为 `https://github.com/JochenYang/iScrcpy/releases/download/...`（其余拒绝）；`resolveDownloadRoute`：设置优先，auto 复用 manifest 路由或 `HEAD` 直连探测 6 s；返回 `viaProxy` | [x] |
| W3 | P1 | `src/types/electron.d.ts` `ServerSettings.updateMirror`、`downloadUpdate` 返回 `viaProxy`；`ServerPage` 新增「软件更新」区块（镜像 Select + 说明），随现有 `server: settings` 保存 | [x] |
| W4 | P1 | i18n ×7：`server.updateSection`、`server.updateMirror.{label,desc,auto,direct,proxy}`（项目用嵌套对象，非扁平点号键）、`settings.update.viaProxy`；`UpdateDialog` 下载完成区按 `viaProxy` 显示镜像提示；CHANGELOG；`docs/architecture.md` 更新与镜像路由 | [x] |

## Phases
| 阶段 | 包含条目 | Gate |
|------|----------|------|
| 1 主进程 | W1, W2 | tsc electron 0；`TEST_MODE` 路径不变 |
| 2 UI + 文案 | W3, W4 | tsc 0 · lint 0 errors · build 0 · check-i18n-keys 0 |
| 3 验证 | — | 本机 curl 四条链路（Pages 直连 / raw 经镜像 / Release HEAD 直连 / 经镜像）；真机：断网代理下 auto 能完成检查+下载 |

## Test plan
| # | 用例 | 验证方式 | 结果 |
|---|------|----------|------|
| 1 | 直连可达时 auto 走直连，argv/请求与 HEAD 一致 | 日志 `update route=direct` | pending |
| 2 | 直连超时（模拟：`updateMirror=proxy`）时版本检查与下载经镜像 | 日志 + `viaProxy=true` | pending |
| 3 | 非 GitHub 域名的 downloadUrl 被拒绝 | 单测 / 手工传 `https://example.com/x.exe` → `success:false` | pending |
| 4 | 7 语言 key | `node scripts/check-i18n-keys.mjs` | pending |

## Verification commands
- `npx tsc --noEmit -p tsconfig.electron.json && npx tsc --noEmit -p tsconfig.json`
- `npm run lint && npm run build`
- `curl -sS -o /dev/null -w "%{http_code}" https://gh-proxy.com/https://raw.githubusercontent.com/JochenYang/iScrcpy/main/version.json`（期望 200）
- `curl -sSI https://gh-proxy.com/https://github.com/JochenYang/iScrcpy/releases/download/v1.3.0/iScrcpy-1.3.0-win-x64.exe`（期望 200）

## Deferred
| 项 | 何时回来 |
|---|---|
| ~~`version.json` 增加 `sha256`，下载后校验~~ | **已完成**（2026-12-01）：`ReleaseInfo.sha256?` 按 `downloadUrl` 的键；`download-update` 下载后流式计算 sha256，不匹配删除文件并返回失败；无字段的旧清单（≤1.3.0）记 warn 放行。发布步骤见 development.md「Release」 | — |
| 镜像站故障时的第二镜像 | gh-proxy 不稳定时 |

## Rollback
`updateMirror` 默认 auto 等价于「直连优先」；若镜像逻辑有问题，设为 direct 即恢复旧行为；代码回滚 `git checkout -- <files>`。

## Phase log
| 阶段 | 日期 | 证据 | 结论 |
|------|------|------|------|
| 1+2 主进程 + UI | 2026-12-01 | `curl` 探针：raw 经镜像 200 / 2.4 s；Release HEAD 经镜像 200（106 MB）；Pages 经镜像 404（不支持 github.io，故 raw 作镜像源）。`tsc src` 0 · `tsc electron` 0 · `lint` 0 errors · `build` 0 · `check-i18n-keys` 7 keys × 7 locales 0。五问：主张—路由逻辑与 URL 白名单各有代码位置；最小性—无新依赖，一个设置字段；新风险—第三方镜像见证字节流且无哈希校验（Deferred）、`TEST_MODE` 不走镜像；反例—非 `releases/download/` 前缀的 URL 被拒绝、非白名单主机不会被加前缀；可检查性—类型 + i18n 脚本 + curl 探针。check-level: lint | Gate 通过；真机断网代理场景待用户验证 |
| sha256 校验 | 2026-12-01 | `check-for-updates` 缓存清单 → `download-update` 用 `expectedSha256For()` 找到对应安装包的 64 位十六进制摘要 → `sha256File()` 流式比对；不匹配 `unlinkSync` + `success:false`；缺字段 warn 放行。`tsc electron` 0 · `build` 0。未实跑下载校验（需真实发布含 sha256 的清单） | 代码完成；首个带 sha256 的发布由维护者按 Release 步骤生成 |
