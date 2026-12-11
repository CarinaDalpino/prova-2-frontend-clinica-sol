type Timestamps = { created_at: string; updated_at: string }

export type Specialty = Timestamps & {
    id: number
    name: string
}

export type Doctor = Timestamps & {
    id: number
    name: string
    crmv: string
    id_specialty: number
    picture: string | null
    specialty: Specialty
}

export type Pet = Timestamps & {
    id: number
    id_user: number
    name: string
    species: string
    breed: string | null
}

/** O que POST /users devolve */
export type UserBase = Timestamps & {
    id: number
    name: string
    email: string
    picture: string | null
}

/** O que GET /me devolve (com as relações carregadas) */
export type User = UserBase & {
    doctors: Doctor[]
    pets: Pet[]
}

/** Tipos derivados do Model: nunca reescritos à mão */
export type UserCreate = Pick<User, 'name' | 'email'> & { password: string }
export type UserUpdate = Pick<User, 'name' | 'email'> & { password?: string }
export type SpecialtyCreate = Pick<Specialty, 'name'>
export type DoctorCreate = Pick<Doctor, 'name' | 'crmv' | 'id_specialty'>
export type PetCreate = Pick<Pet, 'name' | 'species' | 'breed'>
