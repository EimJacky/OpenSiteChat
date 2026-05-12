# OpenSiteChat

<p align="center">
  <a href="#"><img alt="Next.js" src="https://img.shields.io/badge/Next.js-15+-111827?style=flat-square"></a>
  <a href="#"><img alt="Node" src="https://img.shields.io/badge/Node-20+-16a34a?style=flat-square"></a>
  <a href="#"><img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-15+-0ea5e9?style=flat-square"></a>
  <a href="#"><img alt="pgvector" src="https://img.shields.io/badge/pgvector-enabled-7c3aed?style=flat-square"></a>
  <a href="#"><img alt="Docker" src="https://img.shields.io/badge/Docker-ready-2563eb?style=flat-square"></a>
  <a href="#"><img alt="Stage" src="https://img.shields.io/badge/Stage-P0%20complete%20%C2%B7%20P1%20in%20progress-f59e0b?style=flat-square"></a>
</p>

<p align="center">
  Open-source, self-hosted website AI assistant with one-script embed, iframe isolation, and RAG source citation.
</p>

<p align="center">
  English | <a href="#中文">中文</a>
</p>

> OpenSiteChat is an independent open-source project.  
> Please verify your own model provider, API usage policy, and business compliance before production deployment.

---

## English

### Quick Start

```bash
cp .env.example .env
pnpm install
docker compose up -d
pnpm db:migrate
pnpm ingest:file examples/knowledge/faq.md
pnpm dev
```

Embed with:

```html
<script src="http://localhost:3000/widget.js"></script>
```

### Core Features

- One-script floating widget embed
- Iframe-isolated chat panel
- Streaming answer output
- Conversation history (view/switch/delete)
- Fullscreen mode with left-side history panel
- Multi-provider chat model selection
- Separate Chat vs Embedding configuration
- URL + Markdown knowledge ingest
- Source citation in answers

### Config (Chat vs Embedding)

```env
CHAT_PROVIDER=qwen
CHAT_MODEL=qwen-plus

EMBEDDING_PROVIDER=qwen
EMBEDDING_MODEL=text-embedding-v4
EMBEDDING_DIM=1024
```

If `EMBEDDING_DIM` changes:

```bash
pnpm db:reset
```

### Troubleshooting

- Config changed but UI not updated: restart `pnpm dev` and hard refresh browser (`Ctrl+F5`).
- Slow responses: reduce `TOP_K` and `MAX_OUTPUT_TOKENS`, then check server logs (`embedding_ms/retrieval_ms/model_ms/total_ms`).
- Model not found: verify provider/model/key match.
- Embedding mismatch: ensure embedding model dimension matches `EMBEDDING_DIM`, then run `pnpm db:reset`.

---

## 中文

### 快速开始

```bash
cp .env.example .env
pnpm install
docker compose up -d
pnpm db:migrate
pnpm ingest:file examples/knowledge/faq.md
pnpm dev
```

网页接入：

```html
<script src="http://localhost:3000/widget.js"></script>
```

### 核心能力

- `script` 一键接入浮窗
- `iframe` 隔离渲染，减少样式冲突
- 流式输出回答
- 历史会话查看/切换/删除
- 全屏双栏（左侧历史、右侧聊天）
- 多模型聊天选择
- Chat 与 Embedding 分离配置
- URL 与 Markdown 知识导入
- 回答来源引用

### 配置说明（聊天 vs 向量）

```env
CHAT_PROVIDER=qwen
CHAT_MODEL=qwen-plus

EMBEDDING_PROVIDER=qwen
EMBEDDING_MODEL=text-embedding-v4
EMBEDDING_DIM=1024
```

修改 `EMBEDDING_DIM` 后必须执行：

```bash
pnpm db:reset
```

### 常见问题

- 改了配置但页面不更新：重启 `pnpm dev`，浏览器强刷（`Ctrl+F5`）。
- 回答慢：降低 `TOP_K`、`MAX_OUTPUT_TOKENS`，查看服务端耗时日志。
- 模型报不存在：检查 Provider / Model / API Key 是否匹配。
- 向量维度错误：确认 embedding 维度与模型一致后重建数据库。

---

## License

MIT
