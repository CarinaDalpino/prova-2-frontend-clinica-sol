import express from 'express';
import chalk from 'chalk';

import router from './routes/router.js';
import app from "./bootstrap/app.js";
import redis from './database/connections/redis.js';

/** Inicializador */
app();

/** Cache: conecta ao Redis em segundo plano (se cair, a API segue sem cache) */
redis.start();

/** */
/** Iniciar roteador */
const web = express();

/** Registrar as Rotas */
web.use('/', router);

const port = process.env.NODE_WEB_PORT;

web.listen(port, () => {
    console.log(chalk.green(`Servidor node web rodando na porta ${port}`));
});

