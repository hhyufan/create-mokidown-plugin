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

先选开发语言，再用 ↑ ↓ 选择开发风格，Enter 确认。选择模板时按 Esc 退出。向导会检查项目目录、插件标识和显示名称，已有目录不会被覆盖。

也可以直接创建一个项目。

```sh
npx --yes github:hhyufan/create-mokidown-plugin my-plugin local.notes -l ts -t express
cd my-plugin
npm install
npm run check
npm run dev
```

打开 MokiDown 的「设置 → 插件 → 插件开发」，连接终端里的本机地址。打开生成的 `example.mnote` 即可编辑、查看字符统计并点击按钮复制结果。修改 `src/summary.tsx` 后保存，即可查看自动重载结果。

停止服务后执行 `npm run build`，从 `releases/plugins/` 取出 `.mokiplugin.json` 安装包。请将项目的 `package-lock.json` 加入版本控制，换一台电脑后用 `npm ci` 安装相同的依赖。

## 选择模板

| 参数 | 模板 | 功能 |
| --- | --- | --- |
| `-t express` | Express · 默认推荐 | JS / TS 中间件、命令和事件路由、JSX / TSX 视图 |
| `-t nest` | Nest + DI · 仅 TypeScript | 模块、控制器、服务注入、命令、状态栏与 TSX 预览 |
| `-t legacy` | 经典入口 | JS / TS 手动注册命令、事件和视图 |
| `-t starter` | 组合函数 · JS / TS | 服务、命令、事件、状态栏、原生组件与类型检查 |
| `-t command` | JavaScript | 查看活动文档的命令 |
| `-t reading` | 阅读助手 | 选区编辑、设置和可撤销的样式 |
| `-t style` | Markdown 主题 | 纯 CSS |

`-n "名称"` 指定显示名称。省略插件标识时会按目录名生成。使用 `--help` 查看选项。所有模板都注册 `npm run check:ui`。`npm run check` 在 TypeScript 模板中还会检查类型。

## 语言与服务风格

`-l ts` 或 `-l js` 选择语言，`--style` 等价于 `-t`。默认使用 TypeScript + Express。JavaScript 默认使用 Express，向导隐藏 Nest。视图使用 React 风格的函数组件，JSX 通过 SDK 交给宿主绘制。服务风格运行在插件沙箱内，无需启动 HTTP 服务器。

```sh
npx --yes github:hhyufan/create-mokidown-plugin sync local.sync -l js -t express
npx --yes github:hhyufan/create-mokidown-plugin notes local.notes -l ts -t nest
npx --yes github:hhyufan/create-mokidown-plugin classic local.classic -l js -t legacy
```

Express 项目从 `src/index.js` 或 `src/index.ts` 进入。使用 `app.mount` 挂载服务和视图，`app.use` 为后续命令和事件添加中间件。示例见[增量同步](https://github.com/hhyufan/mokidown-plugins/tree/main/plugins/incremental-sync/src)。

## 模块与依赖注入

从 `src/index.ts` 的 `nestPlugin(AppModule)` 进入。统计服务由 `src/stats.service.ts` 中的 `StatsModule` 导出。控制器构造器用 `@Inject(StatsService)` 获取实例，用 `@Inject(PLUGIN_API)` 获取宿主客户端。在 `src/summary.tsx` 中修改 `@Command` 命令、`@On` 事件或 `features()` 返回的 TSX 视图。

保留 `tsconfig.json` 的 `experimentalDecorators`。运行时使用 SDK 自带的容器，只需安装脚手架生成的依赖。详见 [SDK 示例](./plugins/sdk/README.md)。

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

[GitHub Releases](https://github.com/hhyufan/create-mokidown-plugin/releases) 提供脚手架、SDK 和 `SHA256SUMS`。可以通过 npm 直接运行指定版本的压缩包，只需 Node.js 和 npm。

```sh
npx --yes https://github.com/hhyufan/create-mokidown-plugin/releases/download/v2.4.0/create-mokidown-plugin-2.4.0.tgz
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
