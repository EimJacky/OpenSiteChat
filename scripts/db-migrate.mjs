import "dotenv/config";
import { runMigrations } from "../packages/db/src/index.js";

await runMigrations();
console.log("Database migrations completed.");

