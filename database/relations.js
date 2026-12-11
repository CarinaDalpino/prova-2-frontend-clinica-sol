import UserModel from "../app/Models/UserModel.js"
import SpecialtyModel from "../app/Models/SpecialtyModel.js"
import DoctorModel from "../app/Models/DoctorModel.js"
import DoctorUserModel from "../app/Models/DoctorUserModel.js"
import MessageModel from "../app/Models/MessageModel.js"
import PetModel from "../app/Models/PetModel.js"

export default function initRelations() {
    /** 1xN: especialidade -> veterinários */
    SpecialtyModel.hasMany(DoctorModel, {
        foreignKey: "id_specialty",
        as: "doctors"
    })
    DoctorModel.belongsTo(SpecialtyModel, {
        foreignKey: "id_specialty",
        as: "specialty"
    })

    /** NxN: tutores <-> veterinários, pela pivô doctor_user */
    UserModel.belongsToMany(DoctorModel, {
        through: DoctorUserModel,
        foreignKey: "id_user",
        otherKey: "id_doctor",
        as: "doctors"
    })
    DoctorModel.belongsToMany(UserModel, {
        through: DoctorUserModel,
        foreignKey: "id_doctor",
        otherKey: "id_user",
        as: "users"
    })

    /** 1xN: tutor -> pets */
    UserModel.hasMany(PetModel, {
        foreignKey: "id_user",
        as: "pets"
    })
    PetModel.belongsTo(UserModel, {
        foreignKey: "id_user",
        as: "user"
    })

    /** Mensagens do chat: cada sala é um veterinário */
    DoctorModel.hasMany(MessageModel, {
        foreignKey: "id_doctor",
        as: "messages"
    })
    MessageModel.belongsTo(DoctorModel, {
        foreignKey: "id_doctor",
        as: "doctor"
    })
    MessageModel.belongsTo(UserModel, {
        foreignKey: "id_user",
        as: "user"
    })
}
