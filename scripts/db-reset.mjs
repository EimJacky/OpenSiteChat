import "dotenv/config";
import { resetDatabase } from "../packages/db/src/index.js";

await resetDatabase();
console.log("Database reset completed. All data was cleared and migrations ran again.");

