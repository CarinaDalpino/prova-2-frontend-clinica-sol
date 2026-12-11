import bcrypt from 'bcrypt'

const users = [
    { name: 'Usuário de Teste', email: 'teste@exemplo.com', password: '123456' },
    { name: 'Alice Souza', email: 'alice.souza@example.com', password: 'senha123' },
    { name: 'Bruno Lima', email: 'bruno.lima@example.com', password: 'senha123' },
    { name: 'Carla Mendes', email: 'carla.mendes@example.com', password: 'senha123' }
]

const specialties = [
    'Clínica Geral',
    'Cirurgia',
    'Dermatologia',
    'Cardiologia',
    'Animais Silvestres'
]

const doctors = [
    { name: 'Dra. Helena Duarte', crmv: 'CRMV-SP 10001', specialty: 'Clínica Geral' },
    { name: 'Dr. Rafael Moura', crmv: 'CRMV-SP 10002', specialty: 'Cirurgia' },
    { name: 'Dra. Paula Nogueira', crmv: 'CRMV-SP 10003', specialty: 'Dermatologia' },
    { name: 'Dr. Tiago Ferraz', crmv: 'CRMV-SP 10004', specialty: 'Cardiologia' },
    { name: 'Dra. Marina Castro', crmv: 'CRMV-SP 10005', specialty: 'Animais Silvestres' },
    { name: 'Dr. Lucas Prado', crmv: 'CRMV-SP 10006', specialty: 'Clínica Geral' }
]

const userDoctors = [
    { userEmail: 'teste@exemplo.com', crmv: 'CRMV-SP 10001' },
    { userEmail: 'teste@exemplo.com', crmv: 'CRMV-SP 10002' },
    { userEmail: 'alice.souza@example.com', crmv: 'CRMV-SP 10001' },
    { userEmail: 'alice.souza@example.com', crmv: 'CRMV-SP 10003' },
    { userEmail: 'bruno.lima@example.com', crmv: 'CRMV-SP 10004' },
    { userEmail: 'carla.mendes@example.com', crmv: 'CRMV-SP 10005' }
]

const pets = [
    { userEmail: 'teste@exemplo.com', name: 'Thor', species: 'Cão', breed: 'Labrador' },
    { userEmail: 'teste@exemplo.com', name: 'Mia', species: 'Gato', breed: 'Siamês' },
    { userEmail: 'alice.souza@example.com', name: 'Bidu', species: 'Cão', breed: 'Poodle' },
    { userEmail: 'bruno.lima@example.com', name: 'Nina', species: 'Coelho', breed: null }
]

const messages = [
    { crmv: 'CRMV-SP 10001', userEmail: 'alice.souza@example.com', text: 'Bom dia, doutora! O Bidu voltou a tossir.' },
    { crmv: 'CRMV-SP 10001', userEmail: 'teste@exemplo.com', text: 'Olá! A Mia também está menos animada hoje.' }
]

export default async function seed(postgres) {
    for (const user of users) {
        const hashedPassword = await bcrypt.hash(user.password, 10)
        await postgres.query(
            `INSERT INTO users (name, email, password, created_at, updated_at)
             VALUES ($1, $2, $3, NOW(), NOW())
             ON CONFLICT (email) DO NOTHING`,
            [user.name, user.email, hashedPassword]
        )
    }

    for (const name of specialties) {
        await postgres.query(
            `INSERT INTO specialties (name, created_at, updated_at)
             VALUES ($1, NOW(), NOW())
             ON CONFLICT (name) DO NOTHING`,
            [name]
        )
    }

    for (const doctor of doctors) {
        const specialtyResult = await postgres.query(
            'SELECT id FROM specialties WHERE name = $1',
            [doctor.specialty]
        )
        if (specialtyResult.rows.length === 0) {
            throw new Error(`Especialidade não encontrada: ${doctor.specialty}`)
        }
        await postgres.query(
            `INSERT INTO doctors (name, crmv, id_specialty, created_at, updated_at)
             VALUES ($1, $2, $3, NOW(), NOW())
             ON CONFLICT (crmv) DO NOTHING`,
            [doctor.name, doctor.crmv, specialtyResult.rows[0].id]
        )
    }

    for (const entry of userDoctors) {
        const userResult = await postgres.query(
            'SELECT id FROM users WHERE email = $1',
            [entry.userEmail]
        )
        const doctorResult = await postgres.query(
            'SELECT id FROM doctors WHERE crmv = $1',
            [entry.crmv]
        )
        if (userResult.rows.length === 0) {
            throw new Error(`Usuário não encontrado: ${entry.userEmail}`)
        }
        if (doctorResult.rows.length === 0) {
            throw new Error(`Veterinário não encontrado: ${entry.crmv}`)
        }
        await postgres.query(
            `INSERT INTO doctor_user (id_user, id_doctor, created_at)
             VALUES ($1, $2, NOW())
             ON CONFLICT (id_user, id_doctor) DO NOTHING`,
            [userResult.rows[0].id, doctorResult.rows[0].id]
        )
    }

    for (const pet of pets) {
        const userResult = await postgres.query(
            'SELECT id FROM users WHERE email = $1',
            [pet.userEmail]
        )
        if (userResult.rows.length === 0) {
            throw new Error(`Usuário não encontrado: ${pet.userEmail}`)
        }
        await postgres.query(
            `INSERT INTO pets (id_user, name, species, breed, created_at, updated_at)
             SELECT $1, $2, $3, $4, NOW(), NOW()
             WHERE NOT EXISTS (
               SELECT 1 FROM pets WHERE id_user = $1 AND name = $2
             )`,
            [userResult.rows[0].id, pet.name, pet.species, pet.breed]
        )
    }

    for (const entry of messages) {
        const userResult = await postgres.query('SELECT id FROM users WHERE email = $1', [entry.userEmail])
        const doctorResult = await postgres.query('SELECT id FROM doctors WHERE crmv = $1', [entry.crmv])
        if (userResult.rows.length === 0 || doctorResult.rows.length === 0) {
            throw new Error(`Mensagem de exemplo sem usuário ou veterinário: ${entry.userEmail} / ${entry.crmv}`)
        }
        await postgres.query(
            `INSERT INTO messages (id_doctor, id_user, text, created_at)
             SELECT $1, $2, $3, NOW()
             WHERE NOT EXISTS (
               SELECT 1 FROM messages WHERE id_doctor = $1 AND id_user = $2 AND text = $3
             )`,
            [doctorResult.rows[0].id, userResult.rows[0].id, entry.text]
        )
    }
}
