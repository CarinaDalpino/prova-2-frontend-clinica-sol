import { DataTypes } from "sequelize"
import sequelize from "../../database/connections/sequelize.js"

const DoctorUserModel = sequelize.define(
    "DoctorUserModel",
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        id_user: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        id_doctor: {
            type: DataTypes.INTEGER,
            allowNull: false
        }
    },
    {
        tableName: "doctor_user",
        timestamps: true,
        createdAt: "created_at",
        updatedAt: false
    }
)

export default DoctorUserModel
