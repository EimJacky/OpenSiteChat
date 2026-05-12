import "dotenv/config";
import { ingestUrl } from "../packages/ingest/src/index.js";

const targetUrl = process.argv[2];

if (!targetUrl) {
  console.error("Usage: npm run ingest:url -- <url>");
  process.exit(1);
}

const result = await ingestUrl(targetUrl);
console.log(`Indexed ${result.chunkCount} chunks from ${result.title}`);

