export async function up(db) {
    await db.query(`
    CREATE TABLE pets (
      id SERIAL PRIMARY KEY,
      id_user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      species TEXT NOT NULL,
      breed TEXT,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )
  `)
}

export async function down(db) {
    await db.query(`DROP TABLE pets`)
}
