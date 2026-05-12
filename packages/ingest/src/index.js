import fs from "node:fs/promises";
import path from "node:path";
import { JSDOM } from "jsdom";
import { Readability } from "@mozilla/readability";
import { upsertDocumentWithChunks } from "@opensitechat/db";
import { embedText } from "@opensitechat/rag";
import { normalizeWhitespace, splitIntoChunks, toContentHash } from "@opensitechat/shared";

export async function ingestFile(targetPath) {
  const extension = path.extname(targetPath).toLowerCase();
  if (![".md", ".txt"].includes(extension)) {
    throw new Error("ingest:file only supports .md or .txt in P0");
  }

  const content = await fs.readFile(targetPath, "utf8");
  const title = extractTitleFromText(content, path.basename(targetPath));
  return ingestContent({
    sourceType: "file",
    sourcePathOrUrl: targetPath,
    title,
    content
  });
}

export async function ingestUrl(targetUrl) {
  const response = await fetch(targetUrl);
  if (!response.ok) {
    throw new Error(`Failed to fetch URL: ${response.status}`);
  }

  const html = await response.text();
  const dom = new JSDOM(html, { url: targetUrl });
  const reader = new Readability(dom.window.document);
  const article = reader.parse();

  if (!article?.textContent) {
    throw new Error("Failed to extract readable content from URL");
  }

  const title = normalizeWhitespace(article.title || targetUrl);
  const content = normalizeWhitespace(article.textContent);

  return ingestContent({
    sourceType: "url",
    sourcePathOrUrl: targetUrl,
    title,
    content
  });
}

async function ingestContent({ sourceType, sourcePathOrUrl, title, content }) {
  const normalizedContent = content.trim();
  if (!normalizedContent) {
    throw new Error("No content to ingest");
  }

  const contentHash = await toContentHash(normalizedContent);
  const split = splitIntoChunks(normalizedContent);
  const chunks = [];

  for (let index = 0; index < split.length; index += 1) {
    const chunkContent = split[index];
    const embedding = await embedText(chunkContent);
    chunks.push({
      chunkIndex: index,
      content: chunkContent,
      embedding,
      metadata: {
        title,
        sourceType,
        sourcePathOrUrl,
        chunkIndex: index
      }
    });
  }

  await upsertDocumentWithChunks({
    sourceType,
    sourcePathOrUrl,
    title,
    content: normalizedContent,
    contentHash,
    chunks
  });

  return {
    title,
    chunkCount: chunks.length
  };
}

function extractTitleFromText(content, fallback) {
  const headingMatch = content.match(/^#\s+(.+)$/m);
  if (headingMatch?.[1]) {
    return normalizeWhitespace(headingMatch[1]);
  }

  return fallback;
}

