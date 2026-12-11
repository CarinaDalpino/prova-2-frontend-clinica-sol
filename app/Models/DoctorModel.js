import { DataTypes } from "sequelize"
import sequelize from "../../database/connections/sequelize.js"

const DoctorModel = sequelize.define(
    "DoctorModel",
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        name: {
            type: DataTypes.TEXT,
            allowNull: false
        },
        crmv: {
            type: DataTypes.TEXT,
            allowNull: false,
            unique: true
        },
        id_specialty: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        picture: {
            type: DataTypes.TEXT,
            allowNull: true
        }
    },
    {
        tableName: "doctors",
        timestamps: true,
        createdAt: "created_at",
        updatedAt: "updated_at"
    }
)

export default DoctorModel
