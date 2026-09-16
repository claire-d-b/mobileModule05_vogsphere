import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;

const ensureDatabaseExists = async (): Promise<void> => {
  const adminPool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: "postgres", // base par défaut, toujours présente sur un serveur Postgres
    password: process.env.DB_PASSWORD,
    port: Number(process.env.DB_PORT),
  });

  try {
    const result = await adminPool.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [process.env.DB_NAME]
    );

    if (result.rowCount === 0) {
      console.log(`Database "${process.env.DB_NAME}" does not exist, creating it...`);
      // Le nom de la base ne peut pas être paramétré via $1 en SQL, d'où le guillemet direct.
      // process.env.DB_NAME vient de votre .env local, donc pas de risque d'injection ici.
      await adminPool.query(`CREATE DATABASE "${process.env.DB_NAME}"`);
      console.log("Database created");
    } else {
      console.log(`Database "${process.env.DB_NAME}" already exists`);
    }
  } finally {
    await adminPool.end();
  }
};

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: Number(process.env.DB_PORT),
});

const resetDB = async (): Promise<void> => {
  try {
    await ensureDatabaseExists();

    console.log("Resetting database...");

    await pool.query(`
      DROP TABLE IF EXISTS diary_entries CASCADE;
      DROP TABLE IF EXISTS users CASCADE;
    `);
    console.log("Tables dropped");

    await pool.query(`
      CREATE TABLE users (
        id SERIAL PRIMARY KEY,
        login VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255),
        provider VARCHAR(50) DEFAULT 'local',
        provider_id VARCHAR(255),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE diary_entries (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        date DATE NOT NULL DEFAULT CURRENT_DATE,
        title VARCHAR(255),
        feeling INTEGER CHECK (feeling BETWEEN 1 AND 5),
        content TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );

      CREATE OR REPLACE FUNCTION update_updated_at()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = NOW();
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;

      DROP TRIGGER IF EXISTS trigger_users_updated_at ON users;
      CREATE TRIGGER trigger_users_updated_at
        BEFORE UPDATE ON users
        FOR EACH ROW EXECUTE FUNCTION update_updated_at();

      DROP TRIGGER IF EXISTS trigger_diary_entries_updated_at ON diary_entries;
      CREATE TRIGGER trigger_diary_entries_updated_at
        BEFORE UPDATE ON diary_entries
        FOR EACH ROW EXECUTE FUNCTION update_updated_at();
    `);

    console.log("Tables recreated");
    console.log("Database reset complete");
  } catch (e) {
    console.error("Reset failed:", e);
  } finally {
    await pool.end();
  }
};

resetDB();