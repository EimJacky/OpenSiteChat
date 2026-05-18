import pg from "pg";
import { getDatabaseConfig } from "@opensitechat/shared";

const { Pool } = pg;

let pool;
const tableColumnsCache = new Map();

export function getPool() {
  if (!pool) {
    const config = getDatabaseConfig();
    pool = new Pool({
      connectionString: config.databaseUrl
    });
  }

  return pool;
}

export async function runMigrations() {
  const client = await getPool().connect();
  const { embeddingDim } = getDatabaseConfig();

  try {
    await client.query("CREATE EXTENSION IF NOT EXISTS pgcrypto");
    await client.query("CREATE EXTENSION IF NOT EXISTS vector");
    await client.query(`
      CREATE TABLE IF NOT EXISTS documents (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        source_type TEXT NOT NULL,
        source_path_or_url TEXT NOT NULL UNIQUE,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        content_hash TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS chunks (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
        chunk_index INTEGER NOT NULL,
        content TEXT NOT NULL,
        embedding vector(${embeddingDim}) NOT NULL,
        metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS conversations (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS messages (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        sources_json JSONB NOT NULL DEFAULT '[]'::jsonb,
        metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS retrieval_logs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
        user_message_id UUID REFERENCES messages(id) ON DELETE SET NULL,
        assistant_message_id UUID REFERENCES messages(id) ON DELETE SET NULL,
        query TEXT NOT NULL,
        matched_chunks_json JSONB NOT NULL DEFAULT '[]'::jsonb,
        latency_ms INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    await client.query("CREATE INDEX IF NOT EXISTS chunks_document_id_idx ON chunks(document_id)");
    await client.query("CREATE INDEX IF NOT EXISTS messages_conversation_id_idx ON messages(conversation_id)");
    await client.query("CREATE INDEX IF NOT EXISTS retrieval_logs_conversation_id_idx ON retrieval_logs(conversation_id)");
  } finally {
    client.release();
  }
}

export async function resetDatabase() {
  const client = await getPool().connect();

  try {
    await client.query("DROP SCHEMA public CASCADE");
    await client.query("CREATE SCHEMA public");
    await client.query("GRANT ALL ON SCHEMA public TO postgres");
    await client.query("GRANT ALL ON SCHEMA public TO public");
  } finally {
    client.release();
  }

  await runMigrations();
}

export async function upsertDocumentWithChunks({ sourceType, sourcePathOrUrl, title, content, contentHash, chunks }) {
  const client = await getPool().connect();

  try {
    await client.query("BEGIN");
    const existing = await client.query("SELECT id FROM documents WHERE source_path_or_url = $1", [sourcePathOrUrl]);

    if (existing.rows[0]?.id) {
      await client.query("DELETE FROM documents WHERE id = $1", [existing.rows[0].id]);
    }

    const insertedDocument = await client.query(
      `
        INSERT INTO documents (source_type, source_path_or_url, title, content, content_hash)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id
      `,
      [sourceType, sourcePathOrUrl, title, content, contentHash]
    );

    const documentId = insertedDocument.rows[0].id;

    for (const chunk of chunks) {
      await client.query(
        `
          INSERT INTO chunks (document_id, chunk_index, content, embedding, metadata_json)
          VALUES ($1, $2, $3, $4::vector, $5::jsonb)
        `,
        [documentId, chunk.chunkIndex, chunk.content, toVectorLiteral(chunk.embedding), JSON.stringify(chunk.metadata)]
      );
    }

    await client.query("COMMIT");
    return { documentId };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function createConversation() {
  const columns = await getTableColumns("conversations");
  if (!columns.has("site_id")) {
    const result = await getPool().query("INSERT INTO conversations DEFAULT VALUES RETURNING id");
    return result.rows[0].id;
  }

  const siteId = await resolveDefaultSiteId();
  const result = await getPool().query("INSERT INTO conversations (site_id) VALUES ($1) RETURNING id", [siteId]);
  return result.rows[0].id;
}

export async function listConversations({ limit = 20 } = {}) {
  const result = await getPool().query(
    `
      SELECT
        conversations.id,
        conversations.created_at,
        MAX(messages.created_at) AS last_message_at,
        COALESCE(
          (
            SELECT content
            FROM messages AS first_user_message
            WHERE first_user_message.conversation_id = conversations.id
              AND first_user_message.role = 'user'
            ORDER BY first_user_message.created_at ASC
            LIMIT 1
          ),
          'New conversation'
        ) AS title,
        COALESCE(
          (
            SELECT content
            FROM messages AS last_message
            WHERE last_message.conversation_id = conversations.id
            ORDER BY last_message.created_at DESC
            LIMIT 1
          ),
          ''
        ) AS last_message
      FROM conversations
      LEFT JOIN messages ON messages.conversation_id = conversations.id
      GROUP BY conversations.id
      ORDER BY COALESCE(MAX(messages.created_at), conversations.created_at) DESC
      LIMIT $1
    `,
    [limit]
  );

  return result.rows.map((row) => ({
    id: row.id,
    title: row.title,
    lastMessage: row.last_message,
    createdAt: row.created_at,
    lastMessageAt: row.last_message_at || row.created_at
  }));
}

export async function getConversationMessages(conversationId) {
  const result = await getPool().query(
    `
      SELECT id, role, content, sources_json, metadata_json, created_at
      FROM messages
      WHERE conversation_id = $1
      ORDER BY created_at ASC
    `,
    [conversationId]
  );

  return result.rows.map((row) => ({
    id: row.id,
    role: row.role,
    content: row.content,
    sources: row.sources_json || [],
    metadata: row.metadata_json || {},
    createdAt: row.created_at
  }));
}

export async function deleteConversation(conversationId) {
  const result = await getPool().query("DELETE FROM conversations WHERE id = $1", [conversationId]);
  return result.rowCount > 0;
}

export async function insertMessage({ conversationId, role, content, sources = [], metadata = {} }) {
  const result = await getPool().query(
    `
      INSERT INTO messages (conversation_id, role, content, sources_json, metadata_json)
      VALUES ($1, $2, $3, $4::jsonb, $5::jsonb)
      RETURNING id
    `,
    [conversationId, role, content, JSON.stringify(sources), JSON.stringify(metadata)]
  );

  return result.rows[0].id;
}

export async function insertRetrievalLog({ conversationId, userMessageId, query, matchedChunks, latencyMs }) {
  const columns = await getTableColumns("retrieval_logs");
  const hasSiteId = columns.has("site_id");
  const siteId = hasSiteId ? await resolveDefaultSiteId() : null;
  const result = await getPool().query(
    hasSiteId
      ? `
          INSERT INTO retrieval_logs (conversation_id, user_message_id, query, matched_chunks_json, latency_ms, site_id)
          VALUES ($1, $2, $3, $4::jsonb, $5, $6)
          RETURNING id
        `
      : `
          INSERT INTO retrieval_logs (conversation_id, user_message_id, query, matched_chunks_json, latency_ms)
          VALUES ($1, $2, $3, $4::jsonb, $5)
          RETURNING id
        `,
    hasSiteId ? [conversationId, userMessageId, query, JSON.stringify(matchedChunks), latencyMs, siteId] : [conversationId, userMessageId, query, JSON.stringify(matchedChunks), latencyMs]
  );

  return result.rows[0].id;
}

export async function attachAssistantMessageToRetrievalLog({ retrievalLogId, assistantMessageId }) {
  await getPool().query("UPDATE retrieval_logs SET assistant_message_id = $1 WHERE id = $2", [assistantMessageId, retrievalLogId]);
}

export async function retrieveChunks({ embedding, topK, minScore }) {
  const result = await getPool().query(
    `
      SELECT
        chunks.id,
        chunks.content,
        chunks.chunk_index,
        chunks.metadata_json,
        documents.title,
        documents.source_path_or_url,
        documents.source_type,
        (1 - ((chunks.embedding <=> $1::vector) / 2.0)) AS score
      FROM chunks
      JOIN documents ON documents.id = chunks.document_id
      ORDER BY chunks.embedding <=> $1::vector ASC
      LIMIT $2
    `,
    [toVectorLiteral(embedding), topK]
  );

  return result.rows
    .map((row) => ({
      id: row.id,
      content: row.content,
      chunkIndex: row.chunk_index,
      metadata: row.metadata_json,
      title: row.title,
      sourcePathOrUrl: row.source_path_or_url,
      sourceType: row.source_type,
      score: Number(row.score)
    }))
    .filter((row) => minScore === null || row.score >= minScore);
}

function toVectorLiteral(values) {
  return `[${values.join(",")}]`;
}

async function getTableColumns(tableName) {
  if (!tableColumnsCache.has(tableName)) {
    const columnsPromise = getPool()
      .query(
        `
          SELECT column_name
          FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name = $1
        `,
        [tableName]
      )
      .then((result) => new Set(result.rows.map((row) => row.column_name)))
      .catch((error) => {
        tableColumnsCache.delete(tableName);
        throw error;
      });
    tableColumnsCache.set(tableName, columnsPromise);
  }

  return tableColumnsCache.get(tableName);
}

async function resolveDefaultSiteId() {
  const slugResult = await getPool().query("SELECT id FROM sites WHERE slug = $1 LIMIT 1", ["default"]);
  if (slugResult.rows[0]?.id) {
    return slugResult.rows[0].id;
  }

  const anySiteResult = await getPool().query("SELECT id FROM sites ORDER BY created_at ASC LIMIT 1");
  if (anySiteResult.rows[0]?.id) {
    return anySiteResult.rows[0].id;
  }

  throw new Error("No site found for conversation creation. Create a site record first.");
}
