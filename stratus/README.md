# Stratus · 云端工程台

独立项目：代码区、编译环境、工作环境都在同一台云 VM 上。

## 三层结构

| 层 | 作用 |
| --- | --- |
| 代码区 | `sandbox/` 源码树，可在工作台里读写 |
| 编译环境 | 同机预置配方（esbuild），一键编译 |
| 工作环境 | 会话主机、路径、运行时信息 |

## 本地 / 云端启动

```sh
cd stratus
npm install
npm run dev
```

打开终端提示的地址（默认 API+页面：`http://127.0.0.1:8787`）。

生产模式：

```sh
npm run build
npm start
```

## 目录

- `src/` — Stratus 前端（落地页 + 工作台）
- `server/` — 云端 API（文件、编译、工作环境）
- `sandbox/` — 可编辑/可编译的示例工程

编译只允许服务端白名单配方，不接受任意 shell 输入。
