export async function up(db) {
    await db.query(`
    CREATE TABLE doctors (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      crmv TEXT NOT NULL UNIQUE,
      id_specialty INTEGER NOT NULL REFERENCES specialties(id),
      picture TEXT,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )
  `)
}

export async function down(db) {
    await db.query(`DROP TABLE doctors`)
}
