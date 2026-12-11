import { configDotenv } from "dotenv";
import pg from "pg";

const { Pool } = pg;

export default (() => {

    configDotenv({
        quiet: true
    });


    const state = { connection: null };


    const connect = () => {

        if (!state.connection) {
            state.connection = new Pool({
                host: process.env.POSTGRES_HOST,
                database: process.env.POSTGRES_DB,
                port: Number(process.env.POSTGRES_PORT),
                user: process.env.POSTGRES_USER,
                password: process.env.POSTGRES_PASSWORD || undefined,
            });
        }

        return state.connection;
    }

    return {
        query: (sql, params = []) => {
            return connect().query(sql, params);
        },
        close: async () => {
            if (state.connection) {
                const { connection } = state;
                state.connection = null;
                await connection.end();
            }
        }
    }

})();