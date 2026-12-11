export async function up(db) {
    await db.query(`
    CREATE TABLE messages (
      id SERIAL PRIMARY KEY,
      id_doctor INTEGER NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
      id_user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      text TEXT NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )
  `)
}

export async function down(db) {
    await db.query(`DROP TABLE messages`)
}
