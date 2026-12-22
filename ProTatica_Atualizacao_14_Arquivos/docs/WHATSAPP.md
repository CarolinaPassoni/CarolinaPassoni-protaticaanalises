# WhatsApp — relatório em PDF para o treinador

Quando uma análise é concluída, a PROTÁTICA pode enviar automaticamente o PDF
do relatório para o WhatsApp do treinador (ele cadastra o número e autoriza o
envio na tela de configurações; sem consentimento, nada é enviado). Os envios
ficam numa fila com histórico, e um envio com resultado incerto **não** é
reenviado automaticamente, para não duplicar a mensagem.

> **Decisão atual: usar a Evolution API (gratuita).** O passo a passo completo
> está na Opção 2 abaixo, com `docker-compose.yml` de exemplo em
> `deploy/evolution/` no repositório. A Opção 1 (Meta oficial) fica documentada
> como alternativa futura para uso comercial em escala.

Existem dois providers, escolhidos pela variável `WHATSAPP_PROVIDER`:

| | `meta` (padrão) | `evolution` |
|---|---|---|
| O que é | API oficial WhatsApp Business (Meta Cloud API) | Evolution API, open source e self-hosted |
| Custo | Template de utilidade ≈ R$ 0,035/mensagem no Brasil; 1.000 mensagens de serviço grátis/mês por conta | Gratuito (só o custo do servidor onde ela roda) |
| Risco | Nenhum — é o canal oficial | **Risco de banimento do número** (modo não oficial) |
| Pré-requisito | Conta Meta Business, número dedicado, template aprovado | Servidor com Docker + parear o número por QR code |

> **Recomendação:** para uso comercial com clientes, prefira o provider `meta`.
> O `evolution` serve para piloto/teste sem custo, **sempre com um número
> dedicado** (nunca o número pessoal ou o principal da empresa), porque a Meta
> pode banir números que usam automação não oficial, principalmente com volume
> alto ou mensagens para quem não autorizou.

---

## Opção 1 — Meta oficial (`WHATSAPP_PROVIDER=meta`)

### Passo a passo

1. Crie/acesse a conta no [Meta Business Suite](https://business.facebook.com)
   e verifique a empresa (CNPJ) em *Configurações da empresa*.
2. Em [developers.facebook.com](https://developers.facebook.com), crie um app
   do tipo *Business* e adicione o produto **WhatsApp**.
3. Em *WhatsApp > Configuração da API*, adicione um **número de telefone
   dedicado** (não pode estar em uso no app comum do WhatsApp) e conclua a
   verificação por SMS/ligação. Anote o **Phone Number ID** (ID numérico, não
   é o telefone).
4. Gere um **token permanente**: em *Configurações da empresa > Usuários do
   sistema*, crie um usuário do sistema, atribua o app e a conta WhatsApp e
   gere o token com as permissões `whatsapp_business_messaging` e
   `whatsapp_business_management`. (O token temporário da tela de testes expira
   em 24h — não use em produção.)
5. Crie o **template de mensagem** em *WhatsApp Manager > Modelos de
   mensagem*: categoria **Utilidade**, idioma `pt_BR`, cabeçalho do tipo
   **Documento** e corpo com **uma variável** `{{1}}` (o sistema preenche com
   "Equipe A x Equipe B"). Exemplo de corpo:
   `Seu relatório PROTÁTICA de {{1}} ficou pronto. O PDF está anexado.`
   Aguarde a aprovação da Meta e anote o **nome exato** do template
   (ex.: `relatorio_pos_jogo`).
6. Configure as variáveis no Render (passo a passo abaixo):
   `WHATSAPP_PROVIDER=meta`, `WHATSAPP_ACCESS_TOKEN`,
   `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_GRAPH_VERSION` (ex.: `v27.0`),
   `WHATSAPP_REPORT_TEMPLATE` e `WHATSAPP_TEMPLATE_LANGUAGE=pt_BR`.

### Custos (referência Brasil)

- Template de utilidade (é o caso do relatório): cerca de **R$ 0,035 por
  mensagem** entregue.
- **1.000 mensagens de serviço gratuitas por mês** por conta WhatsApp Business
  (conversas iniciadas pelo cliente dentro da janela de 24h).
- Confira os preços vigentes na página de preços da plataforma WhatsApp
  Business, pois a Meta reajusta por país/categoria.

---

## Opção 2 — Evolution API gratuita (`WHATSAPP_PROVIDER=evolution`)

A [Evolution API](https://github.com/EvolutionAPI/evolution-api) é um projeto
open source que expõe uma API REST sobre uma sessão do WhatsApp Web. É
gratuita, mas **não é oficial**: o número pareado pode ser banido pela Meta.
Use um **número dedicado ao piloto**, volume baixo e só envie para treinadores
que autorizaram (o consentimento já é exigido pela tela da PROTÁTICA).

### Passo a passo (Docker)

1. Num servidor/VPS com Docker (pode ser um serviço separado no Render, uma
   VPS barata ou uma máquina local com acesso público HTTPS), suba a
   Evolution API usando o exemplo pronto do repositório
   (`deploy/evolution/docker-compose.yml`): copie a pasta, crie um `.env` ao
   lado com `EVOLUTION_API_KEY=<chave forte>` e rode `docker compose up -d`.
   O arquivo de exemplo é este:

   ```yaml
   services:
     evolution-api:
       image: atendai/evolution-api:latest
       ports:
         - "8080:8080"
       environment:
         - AUTHENTICATION_API_KEY=troque-por-uma-chave-forte
         - DATABASE_ENABLED=false
       volumes:
         - evolution_instances:/evolution/instances
   volumes:
     evolution_instances:
   ```

   Consulte a documentação oficial do projeto para a versão e as variáveis
   atuais (banco/Redis são opcionais para um piloto pequeno, mas recomendados
   para persistência). **Nunca exponha a Evolution sem `AUTHENTICATION_API_KEY`**
   e prefira HTTPS (proxy reverso) — quem tiver a chave controla o número.
2. Crie a instância (o nome vira `EVOLUTION_INSTANCE`, ex.: `protatica`):

   ```bash
   curl -X POST https://SEU-SERVIDOR/instance/create \
     -H "apikey: SUA_CHAVE" -H "Content-Type: application/json" \
     -d '{"instanceName":"protatica","integration":"WHATSAPP-BAILEYS","qrcode":true}'
   ```
3. Pareie o número dedicado escaneando o **QR code** retornado (ou pelo
   endpoint de conexão da instância) com o WhatsApp do aparelho:
   *Configurações > Aparelhos conectados > Conectar um aparelho*.
4. Configure as variáveis no Render: `WHATSAPP_PROVIDER=evolution`,
   `EVOLUTION_API_URL=https://SEU-SERVIDOR`, `EVOLUTION_API_KEY=SUA_CHAVE` e
   `EVOLUTION_INSTANCE=protatica`.

O sistema envia primeiro um texto de acompanhamento
(`POST /message/sendText/{instance}`) e depois o PDF como documento em base64
(`POST /message/sendMedia/{instance}`, `mediatype=document`).

---

## Ativação no Render

1. Abra o serviço **protatica-analises** no [Render](https://render.com) >
   **Environment**.
2. Adicione/ajuste as variáveis do provider escolhido (listas acima). As
   chaves já estão declaradas no `render.yaml` como `sync: false` — basta
   preencher os valores no painel. **Nunca** coloque tokens no código ou no
   GitHub.
3. Salve — o Render faz redeploy automático. Aguarde o deploy ficar *Live*.
4. Teste: entre na PROTÁTICA, cadastre seu número de WhatsApp nas
   configurações do treinador, autorize o envio e conclua uma análise. O PDF
   deve chegar no WhatsApp e o histórico de envios mostrar o status
   `accepted`. Se a tela disser "Integração pendente", alguma variável está
   faltando ou inválida — confira nome e valor de cada uma.

## Problemas comuns

- **"Integração pendente"**: variável faltando/inválida (ex.: Phone Number ID
  com letras, Graph version sem o formato `vNN.N`, URL da Evolution sem
  `https://`).
- **Meta rejeita o template**: nome/idioma diferentes do aprovado, ou template
  ainda em análise.
- **Evolution para de enviar**: sessão desconectada (celular sem internet,
  logout dos aparelhos conectados) — repareie pelo QR code; ou número banido
  (risco do modo não oficial).
