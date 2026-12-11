import { Router } from 'express'
import SearchDoctorController from '../../app/Http/Controllers/SearchApi/SearchDoctorController.js'

export default (() => {
    const router = Router()
    router.get('/doctors', SearchDoctorController)
    return router
})()
