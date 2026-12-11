import { Router } from 'express'
import ListDoctorController from '../../app/Http/Controllers/DoctorApi/ListDoctorController.js'
import GetDoctorController from '../../app/Http/Controllers/DoctorApi/GetDoctorController.js'
import CreateDoctorController from '../../app/Http/Controllers/DoctorApi/CreateDoctorController.js'
import UpdateDoctorController from '../../app/Http/Controllers/DoctorApi/UpdateDoctorController.js'
import DeleteDoctorController from '../../app/Http/Controllers/DoctorApi/DeleteDoctorController.js'

export default (() => {
    const router = Router()
    router.get('/', ListDoctorController)
    router.get('/:id', GetDoctorController)
    router.post('/', CreateDoctorController)
    router.put('/:id', UpdateDoctorController)
    router.delete('/:id', DeleteDoctorController)
    return router
})()
