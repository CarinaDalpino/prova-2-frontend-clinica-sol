/**
 * Arquivo principal de rotas da aplicação.
 * Define todas as rotas da API REST e servindo de arquivos estáticos.
 */

import { Router } from 'express';
import express from 'express';
import Return404Controller from '../app/Http/Controllers/Return404Controller.js';
import meRouter from './apis/meRouter.js';
import specialtyRouter from './apis/specialtyRouter.js';
import doctorRouter from './apis/doctorRouter.js';
import searchRouter from './apis/searchRouter.js';
import CreateUserController from '../app/Http/Controllers/UserApi/CreateUserController.js';
import fileUpload from 'express-fileupload';
import swaggerUi from 'swagger-ui-express';
import LoginController from '../app/Http/Controllers/LoginController.js';
import AuthMiddleware from '../app/Http/Middlewares/AuthMiddleware.js';
import ParseCookiesMiddleware from '../app/Http/Middlewares/ParseCookiesMiddleware.js';
import MetricsMiddleware from '../app/Http/Middlewares/MetricsMiddleware.js';
import MetricsController from '../app/Http/Controllers/MetricsController.js';
import SwaggerDoc from '../app/Http/SwaggerDoc.js';

const router = Router();

/** Mede todas as requisições (Prometheus) */
router.use(MetricsMiddleware);

/**
 * Middleware para parsear requisições com Content-Type: application/json
 * Permite receber e processar dados JSON no body das requisições
 */
router.use(express.json());

/**
 * Middleware para parsear requisições com Content-Type: application/x-www-form-urlencoded
 * Permite receber dados enviados por formulários HTML tradicionais
 */
router.use(express.urlencoded({ extended: true }));

/**
 * Middleware para upload de arquivos
 * Adiciona suporte a multipart/form-data para envio de arquivos
 */
router.use(fileUpload());

/** Lê o cabeçalho Cookie (auth_token) */
router.use(ParseCookiesMiddleware);

/**
 * Rota de documentação Swagger
 * Usa swagger-ui-express com o spec gerado pelo DocSwaggerController.
 */
router.use('/docs', swaggerUi.serve, swaggerUi.setup(SwaggerDoc()));

/**
 * ========================================
 * ROTAS DE API REST
 * ========================================
 */

/** Métricas para o Prometheus (o Nginx bloqueia o acesso de fora) */
router.get('/metrics', MetricsController);

/** Login */
router.post('/login', LoginController);

/** Cadastro público (sem token) */
router.post('/users', CreateUserController);

/** API Contextual: tudo do usuário logado, pelo token do cookie */
router.use("/me", AuthMiddleware, meRouter);

/** Router para especialidades */
router.use("/specialties", AuthMiddleware, specialtyRouter);

/** Router para veterinários */
router.use("/doctors", AuthMiddleware, doctorRouter);

/** Busca no Elasticsearch */
router.use("/search", AuthMiddleware, searchRouter);

/**
 * Fallback 404 para requisições não encontradas
 * Captura qualquer rota que não foi definida acima
 * e retorna um erro 404 apropriado
 */
router.use(Return404Controller);

export default router;

