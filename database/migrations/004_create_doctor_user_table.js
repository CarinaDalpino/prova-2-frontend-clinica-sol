export async function up(db) {
    await db.query(`
    CREATE TABLE doctor_user (
      id SERIAL PRIMARY KEY,
      id_user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      id_doctor INTEGER NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (id_user, id_doctor)
    )
  `)
}

export async function down(db) {
    await db.query(`DROP TABLE doctor_user`)
}
