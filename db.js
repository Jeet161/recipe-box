import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

export async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS recipes (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      name TEXT NOT NULL,
      time TEXT,
      description TEXT,
      ingredients JSONB NOT NULL,
      steps JSONB NOT NULL,
      is_custom BOOLEAN DEFAULT true
    );
  `);
}

export async function getAllSaved() {
  const { rows } = await pool.query('SELECT * FROM recipes ORDER BY id');
  return rows.map(r => ({
    id: r.id,
    category: r.category,
    name: r.name,
    time: r.time,
    desc: r.description,
    ingredients: r.ingredients,
    steps: r.steps,
    isCustom: r.is_custom
  }));
}

export async function insertRecipe(record) {
  await pool.query(
    `INSERT INTO recipes (id, category, name, time, description, ingredients, steps, is_custom)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [
      record.id,
      record.category,
      record.name,
      record.time,
      record.desc,
      JSON.stringify(record.ingredients),
      JSON.stringify(record.steps),
      record.isCustom
    ]
  );
}

export async function deleteRecipe(id) {
  const { rowCount } = await pool.query('DELETE FROM recipes WHERE id=$1', [id]);
  return rowCount > 0;
}