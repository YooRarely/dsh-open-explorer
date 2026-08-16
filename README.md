# dsh-open-explorer

为 DeepSeek Harness Web 界面增加一个“在资源管理器中打开工作区”按钮。

插件在当前会话标题右侧和工作区 `...` 菜单中提供“在资源管理器中打开”。点击后，插件读取 Workspace 根目录，并直接调用 Harness Host 的原生路径打开接口：Windows 使用文件资源管理器，macOS 和 Linux 使用系统默认目录打开器。

## 安装

从已发布的 GitHub 仓库安装：

```powershell
dsh plugin --profile web add github:<你的 GitHub 用户名>/dsh-open-explorer
```

如果随后发布到 npm，也可以直接使用包名：

```powershell
dsh plugin --profile web add dsh-open-explorer
```

如果从源码运行 DeepSeek Harness，请把 `dsh` 替换为 `pnpm dsh`：

```powershell
pnpm dsh plugin --profile web add github:<你的 GitHub 用户名>/dsh-open-explorer
```

本地测试插件时，在本目录的上一级执行：

```powershell
pnpm dsh plugin --profile web add ./dsh-open-explorer
```

安装完成后重启 Web 进程并刷新页面。插件安装在 `$DSH_HOME/profiles/web`，不属于 Harness 源码目录。

## 开发检查

该插件不依赖构建工具；浏览器端 bundle 已作为 `client.js` 提交。运行：

```powershell
npm test
```

检查内容包括 package manifest、Node 语法、客户端 Loader 注册、Slot 注册以及按钮点击调用的 Workspace 路径。

## 设计

- 使用 `conversation.session.header.actions` additive Slot 和 `sidebar.workspaces.menu.action` additive Slot，不替换 Harness 的会话标题或工作区列表。
- 使用标准 `useWorkspaces` / `useSessions` props 获取当前 Workspace 根目录。
- 使用标准 `connection.api.host.openPath()` 直接请求 Harness Host，绕过 `dsh-better-sidebar` 对 `ctx.workspaces.openPath()` 的客户端拦截。
- 插件不自行启动 shell、PowerShell 或其他外部命令；系统资源管理器调用由 Harness Host 的原生路径打开器负责。
- 工作区菜单 action 需要包含该 Slot 的 Harness 版本；旧版本仍可使用标题右侧按钮。
