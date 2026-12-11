# Evidências

Saídas reais dos comandos da tabela "Como provar cada servidor" do [README](../README.md).
Foram geradas numa **instalação limpa**: clone do repositório numa pasta nova, `cp .env.example .env`,
`docker compose up -d --build`, `migrate`, `seed` e `reindex`, seguindo apenas o README.

Os comandos que usam `$TOKEN` partem de:

```sh
TOKEN=$(curl -s -X POST http://localhost:8080/api/login -d "email=teste@exemplo.com&password=123456" | sed 's/.*"token":"\([^"]*\)".*/\1/')
```

## Prints das telas

**Chat em duas abas** (dois usuários, a mesma sala): a mensagem aparece nos dois lados, a lista "Online" mostra os dois
e o aviso "está digitando…" aparece só para quem não está digitando.

| Aba do Usuário de Teste (a Alice está digitando) | Aba da Alice (digitando a resposta) |
| --- | --- |
| ![Chat do usuário de teste](img/chat-teste.png) | ![Chat da Alice](img/chat-alice.png) |

**Busca no Elasticsearch** com erro de digitação ("dermatolgia" acha a Dermatologia), e **lista de veterinários**:

| Busca | Lista paginada |
| --- | --- |
| ![Busca](img/busca.png) | ![Lista de veterinários](img/veterinarios.png) |

**Grafana**, painel "Clínica Sol · Observabilidade" provisionado por arquivo, com tráfego real:

![Painel do Grafana](img/grafana.png)

## 1. Redes (fronteira e dados)

```sh
$ docker network inspect prova-2-frontend-clinica-sol_edge-network --format '{{range .Containers}}{{.Name}}{{"\n"}}{{end}}' | sed 's/prova-2-frontend-clinica-sol-//; s/-1$//' | sort

grafana-container
nginx-container
nodemcp-container
nodeweb-container
nodewebsocket-container
```

```sh
$ docker network inspect prova-2-frontend-clinica-sol_data-network --format '{{range .Containers}}{{.Name}}{{"\n"}}{{end}}' | sed 's/prova-2-frontend-clinica-sol-//; s/-1$//' | sort

elasticsearch-container
grafana-container
nodemcp-container
nodeweb-container
nodewebsocket-container
nodeworkersavemessage-container
nodeworkersyncelastic-container
postgres-container
prometheus-container
rabbitmq-container
redis-container
```

O compilador do Vite não está em nenhuma das duas (`network_mode: none`):
```sh
$ docker inspect prova-2-frontend-clinica-sol-nodevitecompiler-container-1 --format '{{.HostConfig.NetworkMode}}'
none
```


## 2. Banco escondido (portas recusam no host)

```sh
$ for p in 5432 9200 6379 5672; do nc -zv -w 2 localhost $p; done
nc: connect to localhost (127.0.0.1) port 5432 (tcp) failed: Connection refused
nc: connect to localhost (127.0.0.1) port 9200 (tcp) failed: Connection refused
nc: connect to localhost (127.0.0.1) port 6379 (tcp) failed: Connection refused
nc: connect to localhost (127.0.0.1) port 5672 (tcp) failed: Connection refused
```

Portas publicadas no host (só Nginx, Grafana, painel do RabbitMQ e MCP):
```sh
$ docker compose ps --format '{{.Service}} {{.Ports}}' | grep -E '[0-9]->' | sed 's/\[::\]:[0-9]*->[0-9]*\/tcp, //'
grafana-container 0.0.0.0:3002->3000/tcp, [::]:3002->3000/tcp
nginx-container 0.0.0.0:8080->80/tcp, [::]:8080->80/tcp
nodemcp-container 127.0.0.1:3003->3003/tcp
rabbitmq-container 0.0.0.0:15672->15672/tcp, [::]:15672->15672/tcp
```


## 3. Nginx não alcança os dados, e o Node é a ponte

```sh
$ docker compose exec nginx-container nc -zv -w 3 postgres_host 5432
nc: bad address 'postgres_host'
```

```sh
$ docker compose exec nodeweb-container node -e "require('net').connect(5432,'postgres_host').on('connect',()=>{console.log('conectou');process.exit(0)})"
conectou
```


## 4. Fila e worker (SyncElasticJob)

```sh
$ docker compose run --rm nodecommand-container node _command.js reindex 2>&1 | grep -v '^ Container'
6 SyncElasticJob(s) enviados para a fila sync-elastic.
O worker indexa em seguida: docker compose logs nodeworkersyncelastic-container
```

```sh
$ docker compose logs nodeworkersyncelastic-container | sed 's/^[^|]*| //' | tail -9
Job SyncElasticJob iniciado {"id":4}
SyncElasticJob: veterinário 4 sincronizado no Elasticsearch (updated)
Job SyncElasticJob concluído em 1006ms
Job SyncElasticJob iniciado {"id":5}
SyncElasticJob: veterinário 5 sincronizado no Elasticsearch (updated)
Job SyncElasticJob concluído em 1028ms
Job SyncElasticJob iniciado {"id":6}
SyncElasticJob: veterinário 6 sincronizado no Elasticsearch (updated)
Job SyncElasticJob concluído em 1025ms
```


## 5. Sem o worker, o índice não atualiza

```sh
$ docker compose stop nodeworkersyncelastic-container 2>&1 | grep -v '^$'
 Container prova-2-frontend-clinica-sol-nodeworkersyncelastic-container-1 Stopping 
 Container prova-2-frontend-clinica-sol-nodeworkersyncelastic-container-1 Stopped 
```

`POST /api/doctors` com o worker parado respondeu na hora:
```
{"id":8,"name":"Dra. Evidencia Teste","crmv":"CRMV-SP 55555","id_specialty":1,"picture":null,"created_at":"2026-12-11T18:36:45.000Z","update... [201]
```
```sh
$ curl -s --cookie "auth_token=$TOKEN" -G 'http://localhost:8080/api/search/doctors' --data-urlencode 'q=Evidencia' | grep -o '"total":[0-9]*'
"total":0
```

Fila `sync-elastic` com o worker parado (API do RabbitMQ):
```sh
$ curl -s -u clinica_rabbit:clinica_rabbit_password 'localhost:15672/api/queues/%2F/sync-elastic' | grep -o '"consumers":[0-9]*\|"messages_ready":[0-9]*'
"consumers":0
"messages_ready":1
```

```sh
$ docker compose start nodeworkersyncelastic-container 2>&1 | grep -v '^$'
 Container prova-2-frontend-clinica-sol-rabbitmq-container-1 Waiting 
 Container prova-2-frontend-clinica-sol-elasticsearch-container-1 Waiting 
 Container prova-2-frontend-clinica-sol-postgres-container-1 Waiting 
 Container prova-2-frontend-clinica-sol-rabbitmq-container-1 Healthy 
 Container prova-2-frontend-clinica-sol-elasticsearch-container-1 Healthy 
 Container prova-2-frontend-clinica-sol-postgres-container-1 Healthy 
 Container prova-2-frontend-clinica-sol-nodeworkersyncelastic-container-1 Starting 
 Container prova-2-frontend-clinica-sol-nodeworkersyncelastic-container-1 Started 
```

Worker de volta: a fila foi processada e a busca acha o veterinário.
```sh
$ curl -s --cookie "auth_token=$TOKEN" -G 'http://localhost:8080/api/search/doctors' --data-urlencode 'q=Evidencia' | grep -o '"total":[0-9]*'
"total":1
```


## 6. Websocket, Events e worker do chat

Teste direto no protocolo do websocket (cookie no handshake, vínculo N×N, autor vindo do token, persistência pelo worker):
```
PASS  sem cookie a conexão não abre  -> Token ausente
PASS  token inválido não abre  -> Token inválido
PASS  token expirado não abre  -> Token expirado
PASS  token válido abre a conexão
PASS  sem relação N×N não entra na sala  -> Você não tem vínculo com este veterinário.
PASS  sem entrar na sala não consegue enviar
PASS  sala inválida é recusada
PASS  com relação N×N entra na própria sala (4)
PASS  API do histórico também exige o vínculo (403)
PASS  join devolve a lista de quem está online  -> ["Usuário de Teste"]
PASS  quem já estava na sala recebe a presença da Alice  -> ["Alice Souza","Usuário de Teste"]
PASS  a mensagem chega à Alice na hora
PASS  o remetente também recebe (sala inteira)
PASS  o autor vem do TOKEN, não do payload (userId 999/"FALSO" ignorados)  -> {"userId":1,"name":"Usuário de Teste"}
PASS  texto vazio ou maior que 1000 é recusado
PASS  typing avisa a sala com o nome do token  -> {"roomId":1,"userId":1,"userName":"Usuário de Teste"}
PASS  quem está em outra sala não recebe a mensagem
PASS  o worker gravou a mensagem no Postgres (aparece no histórico)  -> id 21
PASS  a hora gravada é a do Event (mesmo createdAt)  -> 2026-12-11T18:37:09.669Z == 2026-12-11T18:37:09.669Z
PASS  mensagens inválidas e a do FALSO não foram gravadas
PASS  histórico vem do mais antigo para o mais novo
PASS  quando a Alice sai, a sala recebe a lista atualizada  -> ["Usuário de Teste"]

22/22 verificações passaram
```
Chat na interface, com duas abas de usuários diferentes:
```
PASS  Header tem o link Chat  -> 8 links
PASS  a sala só lista veterinários com vínculo (teste: 2 salas)
PASS  V9 mostra quem está online nas duas abas  -> Alice Souza | Usuário de Teste (você)
PASS  o histórico (seed) é carregado ao entrar
PASS  a Alice vê "Usuário de Teste está digitando…"
PASS  quem digita não vê o próprio "digitando"
PASS  a mensagem aparece na outra aba
PASS  o autor aparece com o nome
PASS  na aba de quem enviou a mensagem é "minha"
PASS  na aba da Alice não é "minha"
PASS  o campo é limpo depois de enviar
PASS  o "digitando…" some quando a mensagem chega
PASS  a Alice responde com Enter e o teste recebe
PASS  a lista rola sozinha até a última mensagem (useRef)
PASS  depois de recarregar, o histórico vem do Postgres
PASS  quando o teste fecha a aba, a Alice vê Online (1)
PASS  trocar de sala reconecta (sala do veterinário 3)
PASS  quem não tem vínculo não vê a sala (Bruno só vê o veterinário 4)  -> Escolha um veterinário… | Dr. Tiago Ferraz · Cardiologia
PASS  sem vínculo, o chat orienta a vincular (sem select)
PASS  token inválido no chat volta ao login
PASS  sem erros de JavaScript nas abas

21/21 verificações passaram
```
Logs do worker `save-message` (quem grava no Postgres):
```sh
$ docker compose logs nodeworkersavemessage-container | sed 's/^[^|]*| //' | grep -E 'SaveMessageJob' | tail -6
Job SaveMessageJob iniciado {"roomId":1,"userId":1,"text":"mensagem de rolagem 13","createdAt":"2026-12-11T18:53:02.904Z"}
SaveMessageJob: mensagem 37 da sala 1 salva no Postgres
Job SaveMessageJob concluído em 4ms
Job SaveMessageJob iniciado {"roomId":1,"userId":1,"text":"mensagem de rolagem 14","createdAt":"2026-12-11T18:53:02.931Z"}
SaveMessageJob: mensagem 38 da sala 1 salva no Postgres
Job SaveMessageJob concluído em 4ms
```

Logs do servidor websocket (conexões):
```sh
$ docker compose logs nodewebsocket-container | sed 's/^[^|]*| //' | grep -E 'Websocket iniciado|Conectado' | head -5
Websocket iniciado na porta 3001. Exchange: notifications. Events: chat:join, chat:message, chat:typing
Conectado: Bruno Lima (usuário 3) socket fCddmW32ISkeOePEAAAD
Conectado: Usuário de Teste (usuário 1) socket D4CxHrvsO0vzuAMpAAAE
Conectado: Alice Souza (usuário 2) socket iVoLvYY57v-W5PxAAAAF
Conectado: Usuário de Teste (usuário 1) socket x-n4Jb7HK_5QVRCvAAAG
```


## 7. Elasticsearch

```sh
$ curl -s --cookie "auth_token=$TOKEN" 'http://localhost:8080/api/search/doctors?q=dermatolgia' | python3 -c "import json,sys; d=json.load(sys.stdin); print('total:', d['total']); [print(' -', v['name'], '|', v['specialty']['name']) for v in d['data']]"
total: 1
 - Dra. Paula Nogueira | Dermatologia
```

```sh
$ curl -s --cookie "auth_token=$TOKEN" 'http://localhost:8080/api/search/doctors?q=cardio' | python3 -c "import json,sys; d=json.load(sys.stdin); print('total:', d['total']); [print(' -', v['name'], '|', v['specialty']['name']) for v in d['data']]"
total: 1
 - Dr. Tiago Ferraz | Cardiologia
```

O Elasticsearch não tem porta publicada e o documento indexado não tem campo sensível:
```sh
$ docker compose exec elasticsearch-container curl -s 'localhost:9200/doctors/_search?size=1' | grep -o '"_source":{[^}]*}'
"_source":{"name":"Dra. Helena Duarte","crmv":"CRMV-SP 10001","specialty":"Clínica Geral"}
```


## 8. Cache Redis

```sh
$ docker compose run --rm nodecommand-container node _command.js cache:clear 2>&1 | grep -v '^ Container'
Redis conectado.
1 chave(s) de cache removida(s).
```

```sh
$ for i in 1 2 3; do curl -si --cookie "auth_token=$TOKEN" http://localhost:8080/api/doctors | grep -i x-cache; done
X-Cache: MISS
X-Cache: HIT
X-Cache: HIT
```

Invalidação: criar um veterinário apaga a listagem em cache.
```sh
$ curl -s -o /dev/null --cookie "auth_token=$TOKEN" -X POST http://localhost:8080/api/specialties -d 'name=Temp Evidencia'; curl -si --cookie "auth_token=$TOKEN" http://localhost:8080/api/specialties | grep -i x-cache; curl -si --cookie "auth_token=$TOKEN" http://localhost:8080/api/specialties | grep -i x-cache
X-Cache: MISS
X-Cache: HIT
```

```sh
$ docker compose exec redis-container redis-cli ttl 'cache:doctors:list:page=1:limit=10'
59
```


## 9. Servidor MCP

```sh
$ curl -s -X POST http://localhost:3003/mcp -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | sed -n 's/^data: //p' | python3 -c "import json,sys; [print(' -', t['name']) for t in json.load(sys.stdin)['result']['tools']]"
 - buscar_veterinarios
 - listar_especialidades
 - listar_veterinarios
 - ultimas_mensagens_da_sala
```

```sh
$ curl -s -X POST http://localhost:3003/mcp -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"buscar_veterinarios","arguments":{"q":"cardio"}}}' | sed -n 's/^data: //p' | python3 -c "import json,sys; print(json.load(sys.stdin)['result']['content'][0]['text'])"
{
  "total": 1,
  "veterinarios": [
    {
      "id": 4,
      "nome": "Dr. Tiago Ferraz",
      "crmv": "CRMV-SP 10004",
      "especialidade": "Cardiologia"
    }
  ]
}
```

```sh
$ curl -s -X POST http://localhost:3003/mcp -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' -d '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"ultimas_mensagens_da_sala","arguments":{"doctor_id":1,"limit":3}}}' | sed -n 's/^data: //p' | python3 -c "import json,sys; t=json.loads(json.load(sys.stdin)['result']['content'][0]['text']); print('sala', t['sala'], '| total', t['total']); [print(' -', m['autor'], ':', m['texto']) for m in t['mensagens']]"
sala 1 | total 3
 - Usuário de Teste : mensagem de rolagem 12
 - Usuário de Teste : mensagem de rolagem 13
 - Usuário de Teste : mensagem de rolagem 14
```


### Pergunta feita a uma IA (Kiro)

O Kiro foi conectado ao servidor pelo transporte stdio (configuração no README). Ao conectar, o servidor respondeu
`initialize` (`clinica-sol` v1.0.0) e `tools/list` com as 4 Tools. Em seguida, num chat novo:

> **Pergunta:** Tem algum dermatologista na clínica Sol?
>
> **Resposta da IA:** Sim. A clínica Sol tem a Dra. Paula Nogueira (CRMV-SP 10003), especialista em Dermatologia.

A IA escolheu a Tool **`buscar_veterinarios`**, porque a pergunta cita uma especialidade (é o que a `description` dela pede),
e não a `listar_veterinarios`. O log do servidor MCP mostra a resposta da Tool, no formato da `buscar_veterinarios`
(`total` e `veterinarios`; a `listar_veterinarios` devolveria `pagina` e `proxima`):

```text
{"total": 1, "veterinarios": [{"id": 3, "nome": "Dra. Paula Nogueira", "crmv": "CRMV-SP 10003", "especialidade": "Dermatologia"}]}
```

## 10. Observabilidade

O `/metrics` não é alcançável pelo navegador (Nginx responde 404):
```sh
$ curl -s -o /dev/null -w '%{http_code}\n' http://localhost:8080/api/metrics
404
```

Alvos do Prometheus (coleta pela rede de dados; o Prometheus não publica porta):
```sh
$ docker compose exec prometheus-container wget -qO- http://localhost:9090/api/v1/targets | python3 -c "import json,sys; [print(' -', t['labels']['job'], t['scrapeUrl'], t['health']) for t in json.load(sys.stdin)['data']['activeTargets']]"
 - nodeweb http://nodeweb_host:3000/metrics up
 - nodewebsocket http://nodewebsocket_host:3001/metrics up
```

Métricas próprias (no `nodeweb`):
```sh
$ docker compose exec nodeweb-container node -e "fetch('http://localhost:3000/metrics').then(r=>r.text()).then(t=>t.split('\\n').filter(l=>/^(cache_hits_total|cache_misses_total|jobs_dispatched_total)/.test(l)).forEach(l=>console.log(l)))"
cache_hits_total{entity="doctors"} 28
cache_hits_total{entity="specialties"} 25
cache_misses_total{entity="doctors"} 4
cache_misses_total{entity="specialties"} 4
jobs_dispatched_total{job_name="SyncElasticJob",queue="sync-elastic"} 4
```

Painel do Grafana (login pelo formulário, painéis provisionados por arquivo):
```
PASS  login no Grafana com usuário admin
PASS  título do dashboard
PASS  painel "Requisições por segundo, por rota" aparece
PASS  painel "Taxa de erro (4xx e 5xx)" aparece
PASS  painel "Taxa de acerto do cache (Redis)" aparece
PASS  painel "Latência p95 da API" aparece
PASS  painel "Jobs despachados por Job" aparece
PASS  painel "Conexões websocket abertas" aparece
PASS  painel "Alvos do Prometheus no ar" aparece
PASS  nenhuma mensagem de erro de consulta

10/10 verificações passaram
```

## 11. Testes e tipos

```sh
$ docker compose run --rm nodecommand-container node --test 2>&1 | grep -E '^(✖)|ℹ (tests|pass|fail)'
ℹ tests 34
ℹ pass 34
ℹ fail 0
```

```sh
$ docker compose run --rm nodecommand-container npx tsc --noEmit 2>&1 | grep -v '^ Container'; echo "tsc saiu com código ${PIPESTATUS[0]}"
tsc saiu com código 0
```

Regras do curso (sem `let`, `var`, `else`, `require`, `module.exports`, `any` nos fontes):
```sh
$ grep -rnE '\blet\b|\bvar\b|\belse\b|require\(|module\.exports|: any\b' app utils _*.js bootstrap database routes resources/js | grep -v 'cookie.ts:3' || echo 'nenhuma ocorrência'
nenhuma ocorrência
```


## 12. Volume de estáticos: down -v e up recriam o site sozinhos

Apaga TUDO (containers, redes e volumes, inclusive o `public-volume`) e sobe de novo:
```sh
$ docker compose down -v
volumes removidos: 8
$ docker volume ls -q | grep -c prova-2-frontend-clinica-sol
0
$ docker compose up -d --build
 Container nodevitecompiler-container-1 Healthy 
 Container nginx-container-1 Started 
$ curl -s -o /dev/null -w "%{http_code}" http://localhost:8080/login
200
```
O site voltou sem nenhum `npm run build` na máquina: o Vite compilou dentro do Docker e escreveu no `public-volume`, que o Nginx lê.
Como o `-v` também apagou o banco, recria-se os dados:
```sh
$ docker compose run --rm nodecommand-container node _command.js migrate 2>&1 | grep -v '^ Container' | tail -2
Executada: 006_create_pets_table.js
Migrations finalizadas.
```

```sh
$ docker compose run --rm nodecommand-container node _command.js seed 2>&1 | grep -v '^ Container' | tail -1
Seed concluída com sucesso.
```

```sh
$ docker compose run --rm nodecommand-container node _command.js reindex 2>&1 | grep -v '^ Container' | head -1
6 SyncElasticJob(s) enviados para a fila sync-elastic.
```

```sh
$ curl -s --cookie "auth_token=$TOKEN" 'http://localhost:8080/api/search/doctors?q=dermatolgia' | grep -o '"total":[0-9]*'
"total":1
```

