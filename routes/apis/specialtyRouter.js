import { Router } from 'express'
import ListSpecialtyController from '../../app/Http/Controllers/SpecialtyApi/ListSpecialtyController.js'
import GetSpecialtyController from '../../app/Http/Controllers/SpecialtyApi/GetSpecialtyController.js'
import CreateSpecialtyController from '../../app/Http/Controllers/SpecialtyApi/CreateSpecialtyController.js'
import UpdateSpecialtyController from '../../app/Http/Controllers/SpecialtyApi/UpdateSpecialtyController.js'
import DeleteSpecialtyController from '../../app/Http/Controllers/SpecialtyApi/DeleteSpecialtyController.js'

export default (() => {
    const router = Router()
    router.get('/', ListSpecialtyController)
    router.get('/:id', GetSpecialtyController)
    router.post('/', CreateSpecialtyController)
    router.put('/:id', UpdateSpecialtyController)
    router.delete('/:id', DeleteSpecialtyController)
    return router
})()
