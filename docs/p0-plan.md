# OpenSiteChat P0 计划

## Summary
**OpenSiteChat** 是一个开源、自部署的网站 AI 聊天组件。开发者可以导入单个网页或本地 Markdown/TXT 内容，然后通过一个 `iframe` 将基于知识库的 AI 助手嵌入任意网站。

P0 只做一条最小闭环：

`iframe + CLI ingest + RAG + sources + Docker + README`

目标是让开发者跑通这条路径：

```bash
pnpm db:migrate
pnpm ingest:file examples/knowledge/faq.md
pnpm dev
```

然后打开示例页，能问出**带真实来源引用**的答案。

## Scope
### P0 必做
- Self-hosted `Next.js` app
- `iframe` chat widget
- `.env` 模型配置
- OpenAI-compatible chat model
- OpenAI-compatible embedding model
- `Postgres + pgvector`
- CLI 导入 `Markdown/TXT`
- CLI 导入**单个 URL**
- 重复导入覆盖旧内容
- `db:migrate`
- `db:reset`
- chunking + embedding
- retrieval
- RAG chat API
- 服务端生成来源引用
- 模型 `can_answer` 仅作建议，最终由服务端结合检索结果裁决
- 简单 conversation/message 记录
- 最小 retrieval log
- `Docker Compose`
- 示例知识库
- 示例静态 HTML 悬浮 `iframe`
- `README + Troubleshooting`
- `docs/architecture.md`

### P0.5
顺手再做，但不阻塞主线：
- `pnpm ingest:urls <file>`

### P1
- `script tag` widget
- PDF 解析
- sitemap 导入
- Admin UI
- file upload API
- suggested questions
- theme customization
- multiple vector DBs
- lead capture webhook
- 多语言

## Key Decisions
### 1. 只支持 iframe
P0 只正式支持 `iframe`，不做 `script tag`。

### 2. 只支持 CLI ingest
P0 只承诺：
- `pnpm ingest:file <path>`
- `pnpm ingest:url <url>`

### 3. URL ingest 只抓单页
P0 使用 **server-side fetch + readability-style extraction**，不执行页面 JS。

### 4. 来源由服务端生成
模型不生成来源。服务端根据命中的 chunks 生成最终 `sources`。

### 5. can_answer 不是最终裁决
必须存在有效 chunks；否则直接 fallback。

### 6. 重复导入策略
按 `source_path_or_url` upsert，重复导入覆盖旧 document 和 chunks。

### 7. Embedding 维度显式配置
`.env.example` 暴露：

```env
EMBEDDING_DIM=1536
```

### 8. fallback 文案可配置
`.env.example` 暴露：

```env
FALLBACK_MESSAGE="I don't know based on the current knowledge base."
```

### 9. 检索阈值是实验项
`.env.example` 使用分行注释：

```env
TOP_K=5

# Experimental. Higher means more relevant.
RETRIEVAL_MIN_SCORE=0.3
```

### 10. JSON 输出失败的降级策略
1. 优先解析模型 JSON
2. 解析失败时记录 `messages.metadata_json.parse_error=true`
3. 如果存在有效 chunks，则将模型原文作为 answer
4. 如果不存在有效 chunks，则返回 fallback

