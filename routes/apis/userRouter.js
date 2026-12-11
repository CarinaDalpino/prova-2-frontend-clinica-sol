import { Router } from 'express'
import ListUserController from '../../app/Http/Controllers/UserApi/ListUserController.js'
import GetUserController from '../../app/Http/Controllers/UserApi/GetUserController.js'
import UpdateUserController from '../../app/Http/Controllers/UserApi/UpdateUserController.js'
import DeleteUserController from '../../app/Http/Controllers/UserApi/DeleteUserController.js'

export default (() => {
    const router = Router()
    router.get('/', ListUserController)
    router.get('/:id', GetUserController)
    router.put('/:id', UpdateUserController)
    router.delete('/:id', DeleteUserController)
    return router
})()
