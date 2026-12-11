import { createCrudApi } from './createCrudApi'
import type { Specialty, SpecialtyCreate } from '../types/models'

export const specialtyApi = createCrudApi<Specialty, SpecialtyCreate>('specialties')
