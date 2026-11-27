# CampusDesk 校园桌面工作台

CampusDesk 是一款**本地优先**的 Windows 校园桌面工作台，把周课表、待办事项、富文本笔记和今日安排放在同一屏，并支持桌面悬浮窗快速访问。

当前版本：`v1.1.0`  
支持系统：Windows 10 / 11 x64  
技术栈：Electron + React + TypeScript + Vite  
数据存储：仅保存在本机，当前版本不需要联网

> **普通用户请直接下载安装包，不需要下载源码，也不需要安装 Node.js 或开发工具。**

---

## 下载与安装（普通用户）

### 1. 下载安装包

打开本仓库的 [Releases 发布页](../../releases/latest)，下载最新版本的安装包：

```text
CampusDesk-Setup-<版本号>.exe
```

当前 `v1.1.0` 对应的文件为：

```text
CampusDesk-Setup-1.1.0.exe
```

安装包约 84 MB。请不要只下载源码压缩包；源码压缩包中不包含可直接安装的安装程序。

### 2. 安装

1. 双击下载好的 `CampusDesk-Setup-1.1.0.exe`。
2. 在安装向导中选择安装位置，或保持默认位置：
   `C:\Users\<用户名>\AppData\Local\Programs\CampusDesk`
3. 按向导完成安装。
4. 安装完成后，桌面和开始菜单会创建 **CampusDesk** 快捷方式。
5. 双击快捷方式即可启动，不需要命令行、浏览器或开发服务器。

安装程序采用当前用户安装，默认不要求管理员权限。

### 3. Windows 安全提示

当前安装包尚未进行商业代码签名，Windows SmartScreen 可能显示“Windows 已保护你的电脑”。

请先确认安装包来自本仓库的 Releases 页面。确认来源可信后，可选择“更多信息” → “仍要运行”。

`v1.1.0` 安装包 SHA-256：

```text
59ACC9ED1B2896E04BE5D46E26D88952BF31F156C3D98C088FF654163DCFBEDD
```

可在 PowerShell 中校验：

```powershell
Get-FileHash .\CampusDesk-Setup-1.1.0.exe -Algorithm SHA256
```

### 4. 升级

下载更新版本的安装包并直接运行即可。默认会安装到原目录，已有课表、待办和笔记数据不会因升级而丢失。

不要手动把新版本文件逐个复制到旧安装目录，建议始终使用新版安装包完成升级。

### 5. 卸载

可通过以下任一方式卸载：

- Windows“设置” → “应用” → “已安装的应用” → 找到 **CampusDesk** → 卸载
- 开始菜单 → **CampusDesk** → **卸载 CampusDesk**

卸载程序会删除 `%LOCALAPPDATA%\Programs\CampusDesk` 中的程序文件，但**不会删除学习数据**。重新安装后仍可继续使用原数据。

如需彻底删除全部数据，请先关闭 CampusDesk，再手动删除：

```text
%APPDATA%\CampusDesk
```

---

## 功能

- **主界面**：左侧为我的课表、待办事项、学习笔记三个模块；右侧为今日视图。
- **卡片放大动画**：点击任意模块，卡片从原位置平滑放大并铺满页面；返回时反向收回。
- **我的课表**：7 天 × 11 节课表；点击单元格添加或编辑课程；支持教师、教室、删除课程和自定义 11 节课时间。
- **待办事项**：新增、编辑、删除、标记完成、按截止日期排序、逾期标红、今日到期提示。
- **学习笔记**：富文本编辑器，支持标题、加粗、斜体、有序/无序列表、撤销/重做；支持新建、手动保存、自动保存和删除。
- **今日视图**：自动读取当天日期，聚合当天课程、今日到期待办与逾期待办。
- **桌面悬浮窗**：屏幕右侧常驻 20px 点击热区，点击展开毛玻璃面板，鼠标移出后 0.5 秒自动收起；提供四个模块入口和快速笔记。

---

## 数据存储与备份

Electron 版本会把数据保存在当前 Windows 用户的数据目录：

```text
%APPDATA%\CampusDesk\data\schedule.json
%APPDATA%\CampusDesk\data\todos.json
%APPDATA%\CampusDesk\data\notes.json
```

- `schedule.json`：节次时间与课程列表
- `todos.json`：待办列表
- `notes.json`：笔记列表，正文保存为 HTML 富文本

备份时请先关闭 CampusDesk，然后复制整个 `%APPDATA%\CampusDesk\data` 文件夹。恢复时关闭程序，再用备份文件夹覆盖原文件夹。

主进程通过 Node.js `fs` 读取和写入文件，渲染进程只通过 `preload` 暴露的安全 IPC 接口访问数据。悬浮窗与主窗口共享同一份数据。

> 程序安装目录和数据目录是分开的。卸载或重装程序通常不会影响 `%APPDATA%\CampusDesk` 中的数据。

---

## 从源码运行（开发者）

### 环境要求

- Windows 10 / 11 x64
- Node.js 20 或更高版本
- npm

### 安装依赖并启动

```bash
npm install
npm run dev
```

`npm run dev` 会启动 Electron 桌面窗口。

只预览网页版本：

```bash
npm run dev:web
```

网页版本使用浏览器 `localStorage`；Electron 版本使用本地 JSON 文件。

---

## 构建、测试与打包

### 检查与测试

```bash
npm run typecheck
npm run build
npm run smoke
```

`npm run smoke` 会先构建，再使用隐藏的 Electron 窗口验证主要模块和本地数据读写。

### 生成免安装程序目录

```bash
npm run pack:win
```

输出目录：

```text
release\win-unpacked\
```

直接运行：

```text
release\win-unpacked\CampusDesk.exe
```

`win-unpacked` 是完整的免安装程序目录。运行时必须保留该目录内的全部文件，不能只单独复制 `CampusDesk.exe`。

### 生成 Windows 安装包

```bash
npm run dist:win
```

输出文件：

```text
release\CampusDesk-Setup-0.1.0.exe
```

`dist:win` 使用项目内置的 NSIS 工具链与本地 Electron，不依赖在线下载。如需使用 electron-builder 的在线工具链：

```bash
npm run dist:win:online
```

---

## 发布到 GitHub（维护者）

GitHub 仓库应当保存**源代码和构建配置**，不建议提交以下内容：

- `node_modules/`
- `out/`
- `release/`
- 用户数据、日志、`.env` 和签名密钥

本项目已通过 `.gitignore` 忽略上述构建产物。安装包不应直接依赖仓库源码上传，而应作为 **GitHub Release 附件**发布。

推荐发布流程：

1. 使用 `npm run dist:win` 生成安装包。
2. 在 GitHub 仓库中创建新的 Release，例如 `v0.1.0`。
3. 将 `release\CampusDesk-Setup-0.1.0.exe` 上传到该 Release 的附件中。
4. 在 Release 说明中写明版本、更新内容和 SHA-256。
5. 用户从 Releases 页面下载安装包即可使用，无需自行构建。

> 直接上传整个项目文件夹并不等于发布了可安装程序。GitHub 自动生成的源码 ZIP 不包含 `release` 中的安装包；普通用户必须从 Releases 下载安装包。
>
> 不建议把 `release` 文件夹直接提交进 Git 仓库：安装包体积较大，且每次重新构建都会产生大量二进制差异。

---

## 项目结构

```text
CampusDesk/
├── src/
│   ├── main/                 # Electron 主进程、窗口与 fs/IPC
│   ├── preload/              # contextBridge 安全接口
│   ├── renderer/
│   │   ├── index.html
│   │   └── src/
│   │       ├── components/   # 标题栏、卡片、弹窗、富文本编辑器
│   │       ├── views/        # 课表、待办、笔记、今日视图
│   │       └── lib/          # 浏览器回退存储、日期与文本工具
│   ├── widget/               # 悬浮窗 HTML、React 界面与毛玻璃样式
│   └── shared/               # 数据类型、默认数据与校验
├── scripts/
│   ├── smoke.cjs             # 隐藏窗口自动化检查
│   ├── installer.nsi         # Windows 安装程序脚本
│   └── build-installer.cjs   # 本地安装包构建流程
├── assets/                   # 图标与静态资源
├── electron.vite.config.ts
├── vite.web.config.ts
└── package.json
```

---

## 快捷键

- `Ctrl/Cmd + S`：保存当前笔记
- `Esc`：关闭弹窗；无弹窗时返回主页

---

## 许可证

当前仓库尚未声明开源许可证，默认保留所有权利。如需允许他人复制、修改或再发布，请由项目维护者补充合适的 `LICENSE` 文件。
