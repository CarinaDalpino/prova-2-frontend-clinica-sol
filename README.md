# Prova 2 · Frontend · UNIFAAT 2026.2

## Grupo

| Integrante | Nome | RA | GitHub | O que fez |
| --- | --- | --- | --- | --- |
| 1 | Carina Dalpino | 6325109 | https://github.com/CarinaDalpino | Tudo (grupo de 1 pessoa): API, entrypoints, Docker, frontend, chat, busca, cache, MCP e observabilidade |

## Tema

**Clínica Veterinária Sol.** Tutores cadastram os seus pets, escolhem os veterinários que atendem os animais e conversam com eles num chat por sala.

- **Entidades:** `users` (tutores), `pets`, `specialties` (especialidades) e `doctors` (veterinários).
- **Relação 1×N:** tutor → pets, e especialidade → veterinários.
- **Relação N×N:** tutores ↔ veterinários, pela tabela pivô `doctor_user` (os "meus veterinários").
- **Imagem:** campo `picture` da entidade `doctors` (foto do veterinário), e também `picture` do tutor.
- **Chat:** cada sala é um veterinário, e só entra quem tem o vínculo N×N com ele.

## Como rodar (do zero)

Precisa de Docker com Docker Compose v2 e das portas `8080`, `3002`, `3003` e `15672` livres.

```sh
git clone https://github.com/CarinaDalpino/prova-2-frontend-clinica-sol.git
cd prova-2-frontend-clinica-sol
cp .env.example .env
docker compose up -d --build
docker compose run --rm nodecommand-container node _command.js migrate
docker compose run --rm nodecommand-container node _command.js seed
docker compose run --rm nodecommand-container node _command.js reindex
```

- O primeiro `up` baixa as imagens e instala as dependências, e leva alguns minutos.
- O `up` só termina quando o Postgres, o RabbitMQ, o Redis e o Elasticsearch estão saudáveis, e quando o Vite terminou de compilar o site.
- O `reindex` não indexa sozinho: ele envia um Job por veterinário, e o worker `nodeworkersyncelastic` é quem escreve no Elasticsearch (leva alguns segundos).

**Variáveis do `.env` que precisam ser preenchidas:** nenhuma. O `.env.example` já traz valores que funcionam (são senhas de desenvolvimento, só para rodar a prova).

| Variável | Para que serve |
| --- | --- |
| `POSTGRES_*` | banco (usuário, senha e nome) |
| `JWT_SECRET` | assina o token de login |
| `RABBITMQ_USER`, `RABBITMQ_PASSWORD` | fila |
| `GRAFANA_PASSWORD` | senha do usuário `admin` do Grafana |
| `CACHE_TTL_SECONDS` | validade do cache Redis (60 s) |

## Endereços

| O que | URL |
| --- | --- |
| Aplicação (Nginx) | http://localhost:8080 |
| Grafana | http://localhost:3002 (usuário `admin`, senha `clinica_grafana`) |
| Painel do RabbitMQ | http://localhost:15672 (usuário `clinica_rabbit`, senha `clinica_rabbit_password`) |
| Servidor MCP | http://localhost:3003/mcp |

Só o Nginx, o Grafana, o painel do RabbitMQ e o MCP têm porta publicada. A porta `5173` (Vite com HMR) só existe se você subir com `--profile dev`, e serve apenas para desenvolver o frontend. O MCP não tem login, por isso a porta `3003` só aceita conexões do próprio computador (`127.0.0.1`).

## Usuário de teste

E-mail: `teste@exemplo.com` · Senha: `123456`

Outros usuários do seed, para abrir o chat em duas abas: `alice.souza@example.com`, `bruno.lima@example.com` e `carla.mendes@example.com` (senha `senha123` para todos).
O usuário de teste e a Alice têm vínculo com a Dra. Helena Duarte, então os dois entram na mesma sala.

## Como provar cada servidor

Para os comandos com `curl`, pegue o token de login primeiro (no Windows use o Git Bash ou o WSL):

```sh
TOKEN=$(curl -s -X POST http://localhost:8080/api/login -d "email=teste@exemplo.com&password=123456" | sed 's/.*"token":"\([^"]*\)".*/\1/')
```

| Item | Comando ou clique | Resultado esperado |
| --- | --- | --- |
| Redes (fronteira e dados) | `docker network inspect prova-2-frontend-clinica-sol_edge-network --format '{{range .Containers}}{{.Name}} {{end}}'` e o mesmo com `_data-network` | A `edge-network` lista `nginx`, `nodeweb`, `nodewebsocket`, `nodemcp` e `grafana`. A `data-network` lista os dados, os workers, o Prometheus e as pontes (`nodeweb`, `nodewebsocket`, `nodemcp` e `grafana`). |
| Banco escondido | `nc -zv localhost 5432` (e as portas `9200`, `6379` e `5672`). No Windows: `Test-NetConnection localhost -Port 5432` | Conexão recusada em todas |
| Nginx não alcança os dados | `docker compose exec nginx-container nc -zv -w 3 postgres_host 5432` | `bad address 'postgres_host'` (falha) |
| Node é a ponte | `docker compose exec nodeweb-container node -e "require('net').connect(5432,'postgres_host').on('connect',()=>{console.log('conectou');process.exit(0)})"` | `conectou` |
| Volume de estáticos | `docker compose down -v && docker compose up -d --build` | O site volta sozinho em http://localhost:8080 (o `-v` apaga os dados: rode `migrate`, `seed` e `reindex` de novo) |
| Fila e worker | `docker compose run --rm nodecommand-container node _command.js reindex` e depois `docker compose logs nodeworkersyncelastic-container` | `Job SyncElasticJob iniciado` e `concluído`, um por veterinário |
| Worker parado, índice parado | `docker compose stop nodeworkersyncelastic-container`, crie um veterinário em http://localhost:8080/specialties (ou pela API), busque por ele e depois rode `docker compose start nodeworkersyncelastic-container` | Parado: a busca não acha. Depois de religar: o worker processa a fila e a busca acha |
| Websocket | Em duas janelas (uma anônima), entre como `teste@exemplo.com` e como `alice.souza@example.com`, abra http://localhost:8080/chat e escolha "Dra. Helena Duarte" nas duas | A mensagem de uma aparece na outra na hora, aparece "fulano está digitando…" e a lista "Online" mostra os dois |
| Worker do chat | `docker compose logs nodeworkersavemessage-container` depois de mandar uma mensagem | `SaveMessageJob: mensagem N da sala 1 salva no Postgres` |
| Elasticsearch | Tela http://localhost:8080/search, ou `curl -s --cookie "auth_token=$TOKEN" "http://localhost:8080/api/search/doctors?q=dermatolgia"` | A Dra. Paula Nogueira (Dermatologia), mesmo com a palavra errada |
| Cache Redis | `docker compose run --rm nodecommand-container node _command.js cache:clear`, depois duas vezes `curl -si --cookie "auth_token=$TOKEN" http://localhost:8080/api/doctors \| grep -i x-cache` | `X-Cache: MISS` e depois `X-Cache: HIT` (também aparece o selo na tela de veterinários) |
| MCP | `curl -s -X POST http://localhost:3003/mcp -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'` | As 4 Tools: `buscar_veterinarios`, `listar_veterinarios`, `listar_especialidades` e `ultimas_mensagens_da_sala` |
| MCP, chamada de uma Tool | O mesmo `curl` com `-d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"buscar_veterinarios","arguments":{"q":"cardio"}}}'` | O Dr. Tiago Ferraz (Cardiologia) |
| MCP, pergunta a uma IA | Configure o cliente MCP (veja abaixo) e pergunte "Tem algum dermatologista na clínica Sol?" | A IA chama `buscar_veterinarios` e responde "Dra. Paula Nogueira (CRMV-SP 10003), Dermatologia" |
| Observabilidade | http://localhost:3002, menu Dashboards, pasta "Clínica Sol", painel "Clínica Sol · Observabilidade" (navegue pelo site para gerar tráfego) | Gráficos com requisições por rota, taxa de erro, taxa de acerto do cache, latência e Jobs despachados |
| `/metrics` fechado | `curl -i http://localhost:8080/api/metrics` | `404`. Só o Prometheus coleta, pela rede de dados. |
| Testes e tipos | `docker compose run --rm nodecommand-container node --test` e `docker compose run --rm nodecommand-container npx tsc --noEmit` | Testes passando e `tsc` sem nenhum erro |

Evidências com as saídas reais de cada item: [docs/evidencias.md](docs/evidencias.md).

### Conectar uma IA ao MCP

Pela rede (`http://localhost:3003/mcp`), em clientes que aceitam `url`:

```json
{ "mcpServers": { "clinica-sol": { "url": "http://localhost:3003/mcp" } } }
```

Pelo processo (stdio), que funciona em qualquer cliente. No Windows com o projeto dentro do WSL (foi assim no teste com o Kiro):

```json
{
  "mcpServers": {
    "clinica-sol": {
      "command": "wsl.exe",
      "args": ["-d", "Ubuntu", "--cd", "/CAMINHO/DO/PROJETO",
               "docker", "compose", "run", "--rm", "-T",
               "--entrypoint", "node", "nodecommand-container", "_mcp.js", "--transport=stdio"]
    }
  }
}
```

No Linux ou macOS, use `"command": "docker"` com os mesmos argumentos a partir de `"compose"` e rode o cliente dentro da pasta do projeto.

## Comandos úteis

| Para quê | Comando |
| --- | --- |
| Ver todos os containers | `docker compose ps` |
| Ver os logs de um container | `docker compose logs -f nodeweb-container` |
| Desfazer a última migration | `docker compose run --rm nodecommand-container node _command.js migrate:rollback` |
| Desenvolver o frontend com HMR | `docker compose --profile dev up -d nodevitedev-container` e abra http://localhost:5173 |
| Depois de mudar o `package.json` | `docker compose down -v` e `docker compose up -d --build` (o volume do `node_modules` precisa ser recriado) |
| Depois de criar uma página nova em `resources/*.html` | `docker compose restart nodevitecompiler-container` |

Os containers Node usam `command:` próprio e o código vem do diretório do projeto (bind mount). Depois de editar um arquivo do backend, reinicie o container dele (`docker compose restart nodeweb-container`).

## Estrutura

```text
├── docker-compose.yml        # 15 serviços, 2 redes, volumes nomeados
├── docker/                   # Dockerfiles, Nginx, Prometheus e Grafana (provisionamento)
├── _web.js _websocket.js _worker.js _command.js _mcp.js   # os 5 entrypoints
├── app/
│   ├── Http/Controllers/  Http/Middlewares/   # unidade: Controller
│   ├── Events/Chat/                           # unidade: Event (chat:join, chat:message, chat:typing)
│   ├── Jobs/                                  # unidade: Job (SyncElasticJob, SaveMessageJob)
│   ├── Commands/                              # unidade: Command (migrate, seed, reindex, cache:clear...)
│   ├── Tools/                                 # unidade: Tool (4 Tools do MCP)
│   ├── Services/                              # regra de negócio compartilhada
│   └── Models/
├── utils/                    # fábricas (createEvent/Job/Tool/Command) e loaders
├── database/                 # migrations, seeds, relações e conexões
├── resources/                # frontend: Vite, React e TypeScript (api, components, hooks, pages, types)
├── tests/                    # testes unitários (node --test)
└── docs/                     # modelo.md, arquitetura.md e evidencias.md
```

Cada entrypoint carrega a sua unidade por um loader (`loadEvents`, `loadJobs`, `loadCommands`, `loadTools`): unidade nova é um arquivo novo, sem editar o entrypoint.

## Diagramas

- Modelo de dados: [docs/modelo.md](docs/modelo.md)
- Arquitetura: [docs/arquitetura.md](docs/arquitetura.md)

## O que não ficou pronto

- **Métricas dos workers.** O Prometheus coleta o `nodeweb` e o `nodewebsocket`. Os workers não expõem `/metrics` (os Jobs despachados são contados por quem despacha).
- **Sem perfis de acesso.** Qualquer tutor logado pode cadastrar, editar e excluir veterinários e especialidades (é o CRUD da view V6). O MCP não tem login e por isso só escuta no `127.0.0.1`.
- **O índice do Elasticsearch é eventual.** Depois de criar ou editar um veterinário, a busca leva cerca de 1 segundo para refletir a mudança, porque quem indexa é o worker.
