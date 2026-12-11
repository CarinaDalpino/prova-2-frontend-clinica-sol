import { createCrudApi } from './createCrudApi'
import type { Doctor, DoctorCreate } from '../types/models'

export const doctorApi = createCrudApi<Doctor, DoctorCreate>('doctors')
