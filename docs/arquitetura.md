# Arquitetura · Clínica Veterinária Sol

O diagrama bate com o `docker-compose.yml`: cada caixa abaixo é um serviço do compose.
Para conferir: `docker compose --profile dev --profile tools config --services`.

## 1. Containers, redes e portas

Duas redes separadas:

- **`edge-network` (fronteira):** o que o navegador ou uma IA alcança. É a superfície de ataque.
- **`data-network` (dados):** o que guarda estado ou carrega trabalho. Nada daqui é alcançado de fora.
- **Ponte:** quem precisa das duas fica nas duas (`nodeweb`, `nodewebsocket`, `nodemcp`, `grafana`). Um container de dados nunca entra na fronteira.

```mermaid
flowchart LR
    browser(["Navegador"])
    ia(["IA / agente MCP"])

    subgraph PUB["Portas publicadas no host"]
        p8080[":8080"]
        p3002[":3002"]
        p3003["127.0.0.1:3003"]
        p15672[":15672"]
    end

    vite["nodevitecompiler<br/>vite build --watch<br/>(sem rede)"]
    pubvol[("public-volume")]

    subgraph EDGE["edge-network (fronteira)"]
        nginx["nginx"]
        grafana["grafana"]
    end

    subgraph BRIDGE["Nas duas redes (ponte)"]
        nodeweb["nodeweb<br/>_web.js · Controller"]
        nodews["nodewebsocket<br/>_websocket.js · Event"]
        nodemcp["nodemcp<br/>_mcp.js · Tool"]
    end

    subgraph DATA["data-network (dados)"]
        w1["nodeworkersyncelastic<br/>_worker.js · SyncElasticJob"]
        w2["nodeworkersavemessage<br/>_worker.js · SaveMessageJob"]
        cmd["nodecommand (efêmero)<br/>_command.js · Command"]
        pg[("postgres")]
        rd[("redis")]
        es[("elasticsearch")]
        rb[("rabbitmq")]
        prom["prometheus"]
    end

    dev["nodevitedev<br/>(só --profile dev, :5173)"]

    browser --> p8080 --> nginx
    browser --> p3002 --> grafana
    browser --> p15672 -.painel.-> rb
    ia --> p3003 --> nodemcp

    vite -- escreve --> pubvol
    pubvol -- lê (somente leitura) --> nginx
    nginx -- "/api/" --> nodeweb
    nginx -- "/socket.io/" --> nodews

    nodeweb --> pg
    nodeweb --> rd
    nodeweb --> rb
    nodews --> rb
    nodews --> rd
    nodews --> pg
    nodemcp --> pg
    nodemcp --> es
    rb --> w1
    rb --> w2
    w1 --> es
    w1 --> pg
    w2 --> pg
    cmd --> pg
    cmd --> rb

    prom -- "coleta /metrics" --> nodeweb
    prom -- "coleta /metrics" --> nodews
    grafana -- consulta --> prom
    dev -.HMR (dev).-> nginx
```

| Container | `edge-network` | `data-network` | Porta publicada | Entrypoint → unidade |
| --- | --- | --- | --- | --- |
| `nginx` (lê o `public-volume`) | sim | não | `8080` | – |
| `nodevitecompiler` (escreve o `public-volume`) | não | não | não | `vite build --watch` |
| `nodevitedev` (só `--profile dev`) | sim | não | `5173` | `vite` (HMR) |
| `nodeweb` | sim | sim | não (o Nginx repassa) | `_web.js` → **Controller** (+ Middleware) |
| `nodewebsocket` | sim | sim | não (o Nginx repassa) | `_websocket.js` → **Event** (3) |
| `nodemcp` | sim | sim | `127.0.0.1:3003` | `_mcp.js` → **Tool** (4) |
| `nodeworkersyncelastic` | não | sim | não | `_worker.js --queue=sync-elastic` → **Job** |
| `nodeworkersavemessage` | não | sim | não | `_worker.js --queue=save-message` → **Job** |
| `nodecommand` (só `docker compose run`) | não | sim | não | `_command.js` → **Command** (`migrate`, `seed`, `reindex`...) |
| `postgres`, `redis`, `elasticsearch` | **não** | sim | **não** | – |
| `rabbitmq` | **não** | sim | `15672` (só o painel; a fila `5672` não é publicada) | – |
| `prometheus` | não | sim | não | – |
| `grafana` | sim | sim | `3002` | – |

Portas publicadas: Nginx (`8080`), MCP (`3003`), Grafana (`3002`) e painel do RabbitMQ (`15672`).
A única fora dessa lista é a `5173` do Vite em modo desenvolvimento, que só existe com `--profile dev`.

Volumes nomeados: `public-volume`, `storage-volume`, `postgres-volume`, `rabbitmq-volume`, `elastic-volume`, `prometheus-volume`, `grafana-volume` e `nodemodules-volume`.

## 2. O caminho de uma mensagem do chat

O websocket só **distribui**. Ele nunca grava no banco: quem grava é o worker.

```mermaid
sequenceDiagram
    autonumber
    participant A as Navegador A (Tutor)
    participant B as Navegador B (Tutor)
    participant N as Nginx
    participant W as nodewebsocket<br/>(chat:message)
    participant X as Exchange fanout<br/>"notifications"
    participant Q as Fila dinâmica<br/>deste servidor
    participant S as Fila "save-message"
    participant K as nodeworkersavemessage<br/>(SaveMessageJob)
    participant P as Postgres

    A->>N: chat:message {roomId, text} + cookie auth_token
    N->>W: /socket.io/ (Upgrade para websocket)
    Note over W: userId vem do JWT do cookie (handshake),<br/>nunca do payload. Confere a relação N×N.
    W->>X: notify("chat:message", ...)
    W->>S: SaveMessageJob.dispatch(save-message)
    X->>Q: cópia da mensagem (uma fila por servidor)
    Q->>W: entrega ao servidor
    W-->>A: emit para a sala (todos veem na hora)
    W-->>B: emit para a sala
    S->>K: consome a fila
    K->>P: INSERT em messages (hora = a do Event)
```

Com vários servidores websocket, cada um cria a sua fila dinâmica ligada ao mesmo exchange `fanout`, e todos entregam aos clientes que estão conectados neles. A lista de quem está online fica no Redis, para valer entre os servidores.

## 3. O caminho da busca (Elasticsearch só por Job)

```mermaid
sequenceDiagram
    autonumber
    participant C as Cliente
    participant API as nodeweb<br/>(Controller)
    participant PG as Postgres
    participant RB as Fila "sync-elastic"
    participant WK as nodeworkersyncelastic<br/>(SyncElasticJob)
    participant ES as Elasticsearch

    C->>API: POST /doctors (criar, editar ou excluir)
    API->>PG: grava
    API->>RB: SyncElasticJob.dispatch({ id })
    API-->>C: 201 (responde na hora)
    RB->>WK: consome
    WK->>PG: lê o estado ATUAL do veterinário
    WK->>ES: index (ou delete, se não existe mais)
    C->>API: GET /search/doctors?q=dermatolgia
    API->>ES: busca só os ids, por relevância
    API->>PG: dados completos (fonte da verdade)
    API-->>C: resultado paginado
```

Sem o worker no ar, o índice não se atualiza: a fila acumula e os Jobs são processados quando o worker volta.

## 4. Cache e observabilidade

- **Cache-aside** (`GET /doctors` e `GET /specialties`): lê do Redis, e se não achar (`X-Cache: MISS`) lê do Postgres e grava com TTL de 60 s. Criar, editar e excluir apagam as chaves da listagem afetada. Se o Redis cair, a API continua funcionando sem cache.
- **Métricas:** o `prom-client` expõe `GET /metrics` no `nodeweb` e no `nodewebsocket`. O Nginx responde 404 a quem pede `/api/metrics` de fora, e só o Prometheus coleta, pela `data-network`.
- **Grafana:** o datasource e o painel "Clínica Sol · Observabilidade" são provisionados por arquivo (`docker/grafana/provisioning`).
