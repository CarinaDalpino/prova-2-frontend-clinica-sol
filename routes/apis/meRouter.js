import { Router } from 'express'
import GetMeController from '../../app/Http/Controllers/MeApi/GetMeController.js'
import UpdateMeController from '../../app/Http/Controllers/MeApi/UpdateMeController.js'
import DeleteMeController from '../../app/Http/Controllers/MeApi/DeleteMeController.js'
import UploadMyPictureController from '../../app/Http/Controllers/MeApi/UploadMyPictureController.js'
import GetMyPictureController from '../../app/Http/Controllers/MeApi/GetMyPictureController.js'
import ListRoomMessagesController from '../../app/Http/Controllers/MeApi/ListRoomMessagesController.js'
import ListMyDoctorsController from '../../app/Http/Controllers/MeApi/ListMyDoctorsController.js'
import AddMyDoctorsController from '../../app/Http/Controllers/MeApi/AddMyDoctorsController.js'
import RemoveMyDoctorController from '../../app/Http/Controllers/MeApi/RemoveMyDoctorController.js'
import ListMyPetsController from '../../app/Http/Controllers/MeApi/ListMyPetsController.js'
import CreateMyPetController from '../../app/Http/Controllers/MeApi/CreateMyPetController.js'
import UpdateMyPetController from '../../app/Http/Controllers/MeApi/UpdateMyPetController.js'
import DeleteMyPetController from '../../app/Http/Controllers/MeApi/DeleteMyPetController.js'
import VerifyImageMiddleware from '../../app/Http/Middlewares/VerifyImageMiddleware.js'

/** API Contextual: o dono vem SEMPRE do token (request.userId), nunca da URL ou do corpo */
export default (() => {
    const router = Router()

    router.get('/', GetMeController)
    router.put('/', UpdateMeController)
    router.delete('/', DeleteMeController)

    router.post('/picture', VerifyImageMiddleware, UploadMyPictureController)
    router.get('/picture', GetMyPictureController)

    router.get('/doctors', ListMyDoctorsController)
    router.post('/doctors', AddMyDoctorsController)
    router.delete('/doctors/:id', RemoveMyDoctorController)
    router.get('/doctors/:id/messages', ListRoomMessagesController)

    router.get('/pets', ListMyPetsController)
    router.post('/pets', CreateMyPetController)
    router.put('/pets/:id', UpdateMyPetController)
    router.delete('/pets/:id', DeleteMyPetController)

    return router
})()
