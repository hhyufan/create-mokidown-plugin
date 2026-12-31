# MokiDown 插件工坊

用 TypeScript、TSX、JavaScript 或 CSS 为 [MokiDown](https://github.com/hhyufan/mokidown) 编写插件。开发服务、热重载、SDK 类型和打包工具随项目安装。

## 快速开始

准备 Node.js 22.13+、npm 和 Git。任选下面一个命令打开交互式向导。

```sh
npx --yes github:hhyufan/create-mokidown-plugin
```

```sh
npm create --yes github:hhyufan/mokidown-plugin
```

用 ↑ ↓ 选择语言，Enter 确认。只有 TypeScript 会询问是否启用依赖注入。选择模板时按 Esc 退出。向导会检查项目目录、插件标识和显示名称，已有目录不会被覆盖。

也可以直接创建一个项目。

```sh
npx --yes github:hhyufan/create-mokidown-plugin my-plugin local.notes -l ts --di
cd my-plugin
npm install
npm run check
npm run dev
```

打开 MokiDown 的「设置 → 插件 → 插件开发」，连接终端里的本机地址。打开生成的 `example.mnote` 即可编辑、查看字符统计并点击按钮复制结果。带预览的模板均保留独立视图组件。TypeScript 修改 `src/views/summary.tsx`，JavaScript 修改 `src/views/summary.jsx`，保存后即可查看自动重载结果。

停止服务后执行 `npm run build`，从 `releases/plugins/` 取出 `.mokiplugin.json` 安装包。请将项目的 `package-lock.json` 加入版本控制，换一台电脑后用 `npm ci` 安装相同的依赖。

## 选择语言和项目结构

向导先让你选择语言。选 TypeScript 后会询问是否使用 DI 模板，默认选“是”。选 JavaScript 直接进入目录设置。两种语言的视图都交给 MokiDown 渲染。

| 创建参数 | 入口 | 主要文件 |
| --- | --- | --- |
| `-l ts --di`（默认） | `src/index.ts` 组装模块 | `services/stats.service.ts`、`controllers/summary.ts`、`views/summary.tsx` |
| `-l js` | `src/index.js` 组合功能 | `services/stats.js`、`features/preview.jsx`、`views/summary.jsx` |

```sh
npx --yes github:hhyufan/create-mokidown-plugin sync local.sync -l ts --di
npx --yes github:hhyufan/create-mokidown-plugin notes local.notes -l js
```

TypeScript 项目保留 `experimentalDecorators`，用 `@Inject(StatsService)` 指定运行时令牌。参见[增量同步](https://github.com/hhyufan/mokidown-plugins/tree/main/plugins/incremental-sync/src)。想用组合函数并保留类型检查时选“否”或传 `-l ts --no-di`。

[NovelAI V5](https://github.com/hhyufan/mokidown-plugins/tree/main/plugins/novelaiv5-prompt/src) 演示 JavaScript 组合方式。每次激活时，`service()` 建立分级缓存，`features/preview.jsx` 注册视图，`views/PromptView.jsx` 负责渲染。JavaScript 不提供 DI，误用 `-l js --di` 会在创建目录前报错。已有插件的依赖不会被修改。

用 `-n "名称"` 指定显示名称。已有项目可继续通过 `-t starter`、`-t legacy`、`-t command`、`-t reading` 和 `-t style` 创建对应示例。

## 已有项目

在项目中运行 `npm run dev -- --port 0` 可自动选择空闲端口。也可以在任意目录直接使用远程开发服务和打包命令。插件自带的第三方依赖需要先在插件目录安装。

```sh
npx --yes github:hhyufan/create-mokidown-plugin check ./my-plugin
npx --yes github:hhyufan/create-mokidown-plugin dev ./my-plugin --port 3141
npx --yes github:hhyufan/create-mokidown-plugin build ./my-plugin ./releases
```

## SDK 界面校验

从 2.2 起，开发、热更新和构建在转换源码前读取当前项目安装的 SDK 声明，无需更新模板或额外登记组件。错误包含路径、行列和未声明的名称。已有项目更新 SDK 后可在 scripts 添加 `"check:ui": "mokidown-plugin check"`。

默认 `strictSdkUI` 为 `true`。自定义样式应优先限定到单个定义，在其上一行写 `// @mokidown-allow-custom-ui`。整个工程确需关闭检查时可在 manifest.json 顶层写 `"strictSdkUI": false`。安装包由编辑器复核，例外不改变权限和渲染范围。详见[清单与权限](https://www.miaogu.xyz/docs/plugins/manifest.html#sdk-ui)。

## 固定版本与免 Git 安装

[GitHub Releases](https://github.com/hhyufan/create-mokidown-plugin/releases) 提供脚手架、SDK 和 `SHA256SUMS`。下面的命令固定使用历史版本 2.5.1。使用当前向导请运行本页顶部的 GitHub 命令。

```sh
npx --yes https://github.com/hhyufan/create-mokidown-plugin/releases/download/v2.5.1/create-mokidown-plugin-2.5.1.tgz
```

生成项目通过 GitHub Release 获取对应版本的 `@mokidown/sdk`。该包提供 `mokidown-plugin dev` 与 `mokidown-plugin build`，开发时无需全局安装，也不依赖脚手架的临时缓存。当前使用 GitHub 分发，命令中请保留 GitHub 地址。

## SDK 2

[查看 SDK 文档](plugins/sdk/README.md) · [TSX 示例](plugins/sdk/examples/summary.tsx) · [类型声明](plugins/sdk/index.d.ts)

```ts
import { plugin } from '@mokidown/sdk';
import { stats } from './stats.js';
import { status } from './status.js';
import { summary } from './summary.js';

export default plugin(stats, status, summary);
```

模块可按功能拆分，每个插件实例独立初始化服务。旧的 API 1 插件仍可使用 `definePlugin`。

## 维护

在本仓库运行 `npm ci`、`npm run build` 和 `npm test`。测试使用本地生成的压缩包，在临时目录验证创建、移动、类型检查、打包和开发服务。

更新模板和 SDK 时，设置 `MOKIDOWN_ROOT` 指向编辑器源码目录，执行 `npm run sync:host`。通过 `npm run sync:host -- --check` 核对源码。版本发布时将 `dist` 下的两个 npm 包和校验文件附加到对应的 GitHub Release。

[GPL-3.0-only](LICENSE)
