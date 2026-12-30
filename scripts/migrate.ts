import fs from "node:fs";
import path from "node:path";
import { pool } from "../src/config/database";

const migrationsDirectory = path.resolve(process.cwd(), "migrations");

async function runMigrations() {
  const migrationFiles = fs
    .readdirSync(migrationsDirectory)
    .filter((file) => /^\d+.*\.sql$/.test(file))
    .sort();
  const client = await pool.connect();

  try {
    for (const file of migrationFiles) {
      const migrationPath = path.join(migrationsDirectory, file);
      const sql = fs.readFileSync(migrationPath, "utf8").replace(/^\uFEFF/, "");
      const statements = sql
        .split(";")
        .map((statement) => statement.trim())
        .filter(Boolean);

      console.log(`Applying ${file}`);
      await client.query("BEGIN");
      try {
        for (const statement of statements) {
          await client.query(statement);
        }
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }

    console.log(`Applied ${migrationFiles.length} migration file(s).`);
  } finally {
    client.release();
  }
}

runMigrations()
  .catch((error: unknown) => {
    console.error("Database migration failed:", error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
