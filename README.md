# dsh-open-explorer

<p align="center">
  <code>DSH Web plugin</code>
  <code>Windows / macOS / Linux</code>
  <code>无需构建</code>
</p>

<p align="center">
  在 DeepSeek Harness 中一键打开当前 Workspace 的系统文件管理器。
  <br />
  <a href="https://github.com/YooRarely/dsh-open-explorer">GitHub 仓库</a>
</p>

## 功能

- 在当前会话标题右侧显示文件夹按钮。
- 在工作区右侧的 `...` 菜单中提供“在资源管理器中打开”。
- 打开的目录是当前 Workspace 根目录，而不是某个单独文件。
- 与 `dsh-better-sidebar` 共存，不会把操作改成在内置侧边栏中打开。
- 不启动终端、Shell 或 PowerShell 命令，由 Harness Host 使用系统默认打开方式处理。

## 安装

### 从 GitHub 安装（推荐）

```powershell
dsh plugin --profile web add https://github.com/YooRarely/dsh-open-explorer.git
```

如果你是从 DeepSeek Harness 源码运行：

```powershell
pnpm dsh plugin --profile web add https://github.com/YooRarely/dsh-open-explorer.git
```

### 从本地目录安装

适合本地试用或开发：

```powershell
dsh plugin --profile web add C:\path\to\dsh-open-explorer
```

从 Harness 源码运行时：

```powershell
pnpm dsh plugin --profile web add E:\IDE\DeepSeek\dsh-open-explorer
```

### 使用 npm 包名安装

只有在插件发布到 npm 后，才能使用裸包名安装：

```powershell
dsh plugin --profile web add dsh-open-explorer
```

### 安装后启用

安装或更新插件后，重启 Web profile：

```powershell
dsh web
```

如果 Harness 是从源码运行：

```powershell
pnpm dsh web
```

然后在浏览器中硬刷新页面：

- Windows / Linux：`Ctrl + Shift + R`
- macOS：`Cmd + Shift + R`

插件安装在 `$DSH_HOME/profiles/web`，不会修改 Harness 源码目录。

## 使用

1. 打开 DeepSeek Harness Web 界面。
2. 进入一个已经关联 Workspace 的会话。
3. 使用以下任一入口：
   - 点击会话标题右侧的文件夹按钮；
   - 打开左侧工作区右侧的 `...` 菜单，选择“在资源管理器中打开”。
4. 系统文件管理器会打开该 Workspace 的根目录。

## 支持的平台

| 平台 | 打开方式 | 条件 |
| --- | --- | --- |
| Windows | 文件资源管理器 | 无额外配置 |
| macOS | 系统默认目录打开器 | 无额外配置 |
| Linux | `xdg-open` | 需要桌面环境 |
| WSL | 自动转换为 Windows 路径后打开 | 需要可用的 Windows 桌面 |

如果 DSH 是通过远程浏览器访问的，目录会在**运行 DSH 的主机**上打开，而不是浏览器所在电脑上。

## 兼容性说明

工作区 `...` 菜单入口需要使用包含 Workspace 菜单扩展点的 Harness 版本。较旧的 Harness 版本仍可使用会话标题右侧的文件夹按钮；升级 Harness 后即可获得菜单入口。

如果 Linux 主机没有桌面环境，或系统缺少 `xdg-open`，系统目录打开操作会失败。Windows 和 macOS 使用系统自带的打开器。

## 开发

本插件的浏览器 bundle 已直接提交为 `client.js`，不需要构建工具。运行本地检查：

```powershell
npm test
```

检查内容包括：

- package manifest；
- JavaScript 语法；
- Web Loader 注册；
- 会话标题按钮注册；
- Workspace 菜单 action 注册；
- 点击后调用 Host 原生路径打开接口。

## License

[MIT](./LICENSE)
