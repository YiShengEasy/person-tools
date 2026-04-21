# 个人工具箱 (Person Tools)

基于 Electron + Vue 3 的桌面工具集，将常用开发工具整合在一个窗口中，四面板布局，可拖拽调整大小。

## 功能模块

### 1. 终端 (左上)
- 内嵌 WSL Ubuntu / PowerShell / CMD 终端
- 下拉切换 Shell 类型
- 选中文本自动复制，右键粘贴
- WSL 启动时自动输入密码（配置在 `.env` 文件中）

### 2. 剪贴板历史 (右上)
- 自动记录系统剪贴板变化（每 500ms 检测）
- 最多保存 200 条记录
- 点击任意记录即可重新复制
- 支持搜索过滤
- 一键清空

### 3. JSON & 时间戳工具 (左下)
- **JSON 工具**：粘贴 JSON 后一键格式化或压缩，解析错误有提示
- **时间戳转换**：10 位时间戳 ↔ 日期时间双向转换，支持"获取当前时间戳"

### 4. 接口调试 (右下)
- 支持 GET / POST / PUT / DELETE / PATCH 请求
- Bearer Token 认证（可勾选启用，Token 自动持久化）
- 自定义请求头（键值对管理）
- 请求体编辑（JSON 格式）
- 响应 JSON 语法高亮、括号折叠/展开、一键复制
- 显示状态码、耗时、响应头
- 历史记录保存（最近 50 条），点击快速重发
- 请求通过主进程发送，无 CORS 限制

## 技术栈

| 技术 | 用途 |
|---|---|
| Electron 33 | 桌面应用框架 |
| Vue 3 | UI 框架 |
| TypeScript | 类型安全 |
| electron-vite | 构建工具 |
| xterm.js | 终端模拟器 |
| splitpanes | 可拖拽分割面板 |
| dayjs | 日期处理 |

## 快速开始

### 环境要求
- Node.js >= 18
- Windows 10/11
- WSL（可选，终端模块需要）

### 安装

```bash
cd d:\goworkspace\src\person-tools
npm install
```

### 配置

创建 `.env` 文件（不会被 git 提交）：

```
WSL_PASSWORD=你的WSL密码
```

### 启动

```bash
# 方式一：批处理启动
dev.bat

# 方式二：npm 启动
npm run dev
```

> **注意**：在 Claude Code 终端中启动需要先清除 `ELECTRON_RUN_AS_NODE` 环境变量，`dev.bat` 和 `npm run dev` 已自动处理。

### 构建

```bash
npm run build
```

## 项目结构

```
person-tools/
├── src/
│   ├── main/                  # Electron 主进程
│   │   ├── index.ts           # 应用入口、窗口创建
│   │   └── ipc/
│   │       ├── terminal.ts    # 终端进程管理
│   │       ├── clipboard.ts   # 剪贴板监控
│   │       └── http-debug.ts  # HTTP 请求代理
│   ├── preload/
│   │   └── index.ts           # IPC 桥接层
│   └── renderer/              # Vue 渲染进程
│       ├── App.vue            # 四面板布局
│       └── components/
│           ├── WorkspaceTerminal.vue    # 终端
│           ├── WorkspaceClipboard.vue   # 剪贴板历史
│           ├── WorkspaceJsonTools.vue   # JSON & 时间戳
│           └── WorkspaceApiDebug.vue    # 接口调试
├── .env                       # 环境变量（不入库）
├── .gitignore
├── dev.bat                    # Windows 启动脚本
└── package.json
```

## 安全说明

- 敏感信息（密码、Token）不存储在代码中
- WSL 密码通过 `.env` 文件配置，已加入 `.gitignore`
- API 调试的 Token 存储在本地 localStorage 中
- HTTP 请求使用 `rejectUnauthorized: false` 以支持自签名证书
