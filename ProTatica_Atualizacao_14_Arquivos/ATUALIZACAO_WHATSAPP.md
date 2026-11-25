# ProTática 6.10.23 • Categorias e WhatsApp

## O que foi alterado

A página inicial ganhou uma apresentação responsiva com campo tático ilustrado, recursos da plataforma e três categorias: Base / Regional, Pro / Clube e Enterprise. Os preços e botões de compra foram retirados das telas de contratação. Cada categoria abre uma negociação no WhatsApp comercial **(28) 99986-3947** (5528999863947).

Na página inicial interna há o painel **Relatório no WhatsApp do treinador**. Cada conta cadastra seu destinatário, confirma a autorização e ativa o envio automático. O número comercial não é usado automaticamente como destinatário dos relatórios.

O relatório PDF é colocado numa fila persistente após a conclusão bem-sucedida de uma nova análise. O servidor verifica a fila a cada 15 segundos enquanto estiver em execução. A funcionalidade não monitora o horário de término da partida nem inicia análises por conta própria. Preferências alteradas valem para as próximas análises; relatórios antigos não são disparados em lote.

## Como instalar no Render

1. Faça uma cópia do código atual e preserve as variáveis e o banco Turso existentes.
2. Envie os arquivos deste pacote ao repositório conectado ao seu serviço Render, respeitando as pastas. Não envie node_modules, banco local nem credenciais.
3. Mantenha o Build Command: `npm ci && npm run build` e Start Command: `npm start`.
4. Faça o deploy e aguarde o serviço ficar Live. `/healthz` deve informar a versão 6.10.23.
5. As duas novas tabelas são criadas automaticamente no mesmo banco, sem apagar registros anteriores.
6. Abra a página inicial e a área de planos. Confira as categorias e o telefone dos botões.

Este pacote parte da versão 6.10.22 enviada nesta conversa. Se o repositório em produção recebeu outras alterações depois, faça a comparação antes de substituir os arquivos. A integração Gemini existente foi preservada.

## Ativar o envio oficial do WhatsApp

É necessário um número remetente habilitado na WhatsApp Business Platform, um token válido com permissão de envio e um modelo aprovado pela Meta. O telefone usado nos botões de negociação pode continuar sendo o número comercial existente; o remetente da API é configurado separadamente.

Em Render > serviço ProTática > Environment, adicione:

| Variável | Valor |
| --- | --- |
| `WHATSAPP_ACCESS_TOKEN` | Token da conta empresarial com permissão de envio. Use um token adequado para produção, não o temporário de testes. |
| `WHATSAPP_PHONE_NUMBER_ID` | ID numérico do número remetente na Meta. Não é o telefone com DDD. |
| `WHATSAPP_GRAPH_VERSION` | Versão Graph API habilitada e suportada pelo aplicativo, por exemplo `v27.0`. |
| `WHATSAPP_REPORT_TEMPLATE` | Nome exato do modelo aprovado, por exemplo `relatorio_pos_jogo`. |
| `WHATSAPP_TEMPLATE_LANGUAGE` | Código do idioma aprovado. Padrão: `pt_BR`. |

Salve e faça um novo deploy. Não coloque tokens no GitHub, no navegador ou no ZIP.

### Modelo de mensagem

Crie um modelo com **cabeçalho do tipo Documento**, idioma Português (Brasil) e **um único parâmetro de texto no corpo**. Submeta a categoria apropriada à aprovação da Meta.

Nome sugerido: `relatorio_pos_jogo`

Corpo sugerido:

> O relatório pós-jogo de {{1}} está pronto. Consulte no PDF as observações e evidências para a revisão da comissão técnica.

Exemplo do parâmetro {{1}}: `Equipe A x Equipe B`.

Anexe um PDF de exemplo no processo de aprovação do modelo. O ProTática enviará o PDF de cada análise no cabeçalho e os nomes das equipes no parâmetro {{1}}. Modelos com outros parâmetros precisam de ajuste no código. O uso da API pode gerar cobrança pela Meta.

### Configuração pelo treinador

1. Entre na conta do treinador e abra a página inicial interna.
2. Expanda **Relatório no WhatsApp do treinador**.
3. Digite o destinatário com código do país e DDD, por exemplo `5528999999999`.
4. Confirme a autorização do treinador para receber os relatórios dessa conta.
5. Marque o envio automático e salve.
6. Conclua uma nova análise e acompanhe o histórico do painel.

Enquanto a integração não estiver configurada, é possível salvar o número, mas a automação não pode ser ativada. O sistema não simula sucesso. Em conta de testes Meta, o destinatário também precisa estar autorizado no ambiente de testes.

## Histórico e limites

- Na fila: aguarda processamento.
- Preparando envio: geração do PDF e comunicação com a Meta.
- Aceito pelo WhatsApp: a API retornou um identificador de mensagem. Não confirma entrega nem leitura no aparelho.
- Falha no envio: houve rejeição ou falha antes da confirmação de envio.
- Resultado não confirmado: resposta perdida ou interrupção; verifique no provedor antes de reenviar por outro meio.
- Cancelado: o envio foi desativado ou o destinatário mudou antes do processamento.

Não há repetição automática de falhas ou resultados incertos. Isso evita disparos duplicados. A alteração de destinatário cancela os itens ainda na fila para o número anterior. Uma mensagem que já está sendo transmitida não pode ser cancelada pelo painel.

A fila usa o banco já configurado no sistema e retoma os itens pendentes quando o serviço volta. Se o Render estiver suspenso ou desligado, não haverá processamento até o serviço voltar. Resultados interrompidos em processamento são marcados como não confirmados após dez minutos. O PDF é enviado privadamente como mídia, sem criar link público para o relatório.

As categorias comerciais são a apresentação da proposta. Os limites e permissões das contas existentes continuam geridos pelo administrador; esta atualização não altera automaticamente assinaturas contratadas.

## Validação

Executar `npm test` para os testes existentes e os novos testes de WhatsApp, com transporte simulado e banco isolado. Executar `npm run lint` para conferir os tipos e `npm run build` para gerar a aplicação.

Os testes verificam: telefone e autorização, configuração obrigatória, isolamento entre contas, fila sem duplicação, cancelamento, PDF real com upload simulado, formato da mensagem, resultado incerto e rotas autenticadas. Nenhuma mensagem real é enviada pelos testes. A entrega real precisa ser validada após configurar as credenciais e o modelo aprovado.

Validação desta entrega: 28 testes aprovados, dois testes externos ignorados; conferência de tipos e build de produção concluídos. A prévia em navegador não pôde ser verificada por indisponibilidade da infraestrutura de prévia.
