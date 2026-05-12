import "dotenv/config";
import path from "node:path";
import { ingestFile } from "../packages/ingest/src/index.js";

const targetPath = process.argv[2];

if (!targetPath) {
  console.error("Usage: npm run ingest:file -- <path-to-md-or-txt>");
  process.exit(1);
}

const resolvedPath = path.resolve(process.cwd(), targetPath);
const result = await ingestFile(resolvedPath);
console.log(`Indexed ${result.chunkCount} chunks from ${result.title}`);

