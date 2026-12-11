import { Router } from 'express'
import ListDoctorController from '../../app/Http/Controllers/DoctorApi/ListDoctorController.js'
import GetDoctorController from '../../app/Http/Controllers/DoctorApi/GetDoctorController.js'
import CreateDoctorController from '../../app/Http/Controllers/DoctorApi/CreateDoctorController.js'
import UpdateDoctorController from '../../app/Http/Controllers/DoctorApi/UpdateDoctorController.js'
import DeleteDoctorController from '../../app/Http/Controllers/DoctorApi/DeleteDoctorController.js'
import UploadDoctorImageController from '../../app/Http/Controllers/DoctorApi/UploadDoctorImageController.js'
import GetDoctorImageController from '../../app/Http/Controllers/DoctorApi/GetDoctorImageController.js'
import VerifyImageMiddleware from '../../app/Http/Middlewares/VerifyImageMiddleware.js'

export default (() => {
    const router = Router()
    router.get('/', ListDoctorController)
    router.get('/:id', GetDoctorController)
    router.post('/', CreateDoctorController)
    router.put('/:id', UpdateDoctorController)
    router.delete('/:id', DeleteDoctorController)
    router.post('/:id/image', VerifyImageMiddleware, UploadDoctorImageController)
    router.get('/:id/image', GetDoctorImageController)
    return router
})()
