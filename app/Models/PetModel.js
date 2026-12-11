import { DataTypes } from "sequelize"
import sequelize from "../../database/connections/sequelize.js"

const PetModel = sequelize.define(
    "PetModel",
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
        name: {
            type: DataTypes.TEXT,
            allowNull: false
        },
        species: {
            type: DataTypes.TEXT,
            allowNull: false
        },
        breed: {
            type: DataTypes.TEXT,
            allowNull: true
        }
    },
    {
        tableName: "pets",
        timestamps: true,
        createdAt: "created_at",
        updatedAt: "updated_at"
    }
)

export default PetModel
