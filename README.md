# FinPilot AI

[**Abrir a demonstração**](https://finpilot-rodrigo.lovable.app) · [Servidor MCP em Python e guia de configuração](MCP_LOCAL.md) · [Especificação enviada ao Lovable](OpenSpec.md)

**US$ 300 disponíveis, US$ 5.430 em dívida.** O assistente mostra por que o limite do cartão não aumenta o dinheiro que você tem na conta. Experimente perguntar quanto foi gasto em alimentação em setembro.

![Consulta na versão publicada](conversa.jpg)

## Demonstração técnica complementar

Além do chat web, o repositório contém um [servidor Python independente](finpilot_mcp.py) para clientes MCP via STDIO. O navegador e o servidor usam cópias da mesma amostra sintética. **O chat não chama esse processo e não acessa contas externas.** Acesse as [respostas registradas via MCP](consultas_mcp.json) e execute `python test_finpilot.py` com Python 3.11+ para reproduzir o [teste de transporte](test_finpilot.py). As dez chamadas cobrem filtros, totais e rejeição de operações indevidas.

![Saldos da amostra fictícia](saldos.jpg)

Depois da primeira versão, foram acrescentados o servidor local, os testes Python, exemplos de consultas e as capturas do aplicativo. O ChatGPT (Codex) implementou e verificou essa parte complementar e auxiliou na publicação. As conexões Pluggy e Plaid permanecem como instruções para a etapa posterior. A amostra local não corresponde a uma extração do Sandbox.

## Aplicativo web

Assistente de consulta financeira em português — **demonstração com dados fictícios**.

- **Autor:** Rodrigo Dominguez (ADS/UCB)
- **Contexto:** projeto educacional DIO
- **Data de referência da demonstração:** 25/09/2026

> O app publicado é um frontend demonstrável. Não há autenticação, backend, chamadas
> externas, chaves de API nem modelo de IA ou MCP ativo. As respostas vêm de **regras
> locais** sobre uma amostra estática. Nenhuma operação bancária real é executada e o
> projeto **não** está conectado ao Plaid, ao Pluggy ou a qualquer instituição.

## Cenário

Um cliente que já está dentro do app de um banco digital quer consultar suas finanças,
em português, antes de fazer uma compra. A tela abre direto na conversa (não é uma
landing page), com a saudação
“Olá! Sou o FinPilot. O que você quer entender sobre suas finanças?” e cinco sugestões.

## A amostra de dados

Os dados ficam em `src/lib/finance/data.ts`, sempre em **centavos inteiros de USD**, e
são exibidos no formato `US$ 110,00`.

### Contas (quatro exemplos do guia DIO)

| Conta | Tipo | Saldo / Dívida | Disponível |
| --- | --- | --- | --- |
| Plaid Checking | Depósito | Saldo US$ 110,00 | US$ 100,00 |
| Plaid Saving | Depósito | Saldo US$ 210,00 | US$ 200,00 |
| Plaid Credit Card | Crédito | Dívida US$ 410,00 | Não informado |
| Plaid Business Credit Card | Crédito | Dívida US$ 5.020,00 | Crédito disponível US$ 4.980,00 |

Totais, sempre **separados** (nunca somados entre si):

- Total disponível em contas: **US$ 300,00** (Checking + Saving)
- Total de dívida em cartões: **US$ 5.430,00**

O crédito disponível do cartão empresarial aparece na linha da conta, mas não entra no
total disponível. Valor ausente é mostrado como “Não informado”.

Os nomes “Plaid …” são apenas os nomes dos exemplos do guia; não indicam conexão.

### Extrato sintético de exemplo

| Data | Descrição | Valor (USD) | Conta | Categoria | Situação |
| --- | --- | --- | --- | --- | --- |
| 25/09/2026 | Padaria | 12,50 | Checking | Alimentação | Confirmada |
| 24/09/2026 | Mercado | 42,50 | Checking | Alimentação | Confirmada |
| 23/09/2026 | Uber | 18,00 | Credit Card | Transporte | Confirmada |
| 22/09/2026 | Salário | -1.200,00 | Checking | Renda | Confirmada |
| 21/09/2026 | Cafeteria | 5,00 | Credit Card | Alimentação | Confirmada |
| 20/09/2026 | Cinema | 24,00 | Credit Card | Lazer | Confirmada |
| 19/09/2026 | Restaurante | 16,00 | Checking | Alimentação | **Pendente** |
| 18/09/2026 | Transferência | 100,00 | Checking | Transferência interna | Confirmada |
| 18/09/2026 | Transferência | -100,00 | Saving | Transferência interna | Confirmada |
| 17/09/2026 | Software | 49,00 | Business Credit Card | Serviços | Confirmada |
| 16/09/2026 | Metrô | 7,00 | Checking | Transporte | Confirmada |
| 31/08/2026 | Mercado | 20,00 | Checking | Alimentação | Confirmada |

Regras de leitura:

- Valor **positivo é saída**; **negativo é entrada**.
- **Pendências** (só o dia 19) ficam em linha separada e não entram no consumo confirmado.
- **Transferências internas** ficam fora do consumo.
- O extrato é parcial: **nenhum saldo é derivado dele**. Saldos vêm só do cadastro de contas.
- Períodos fora de 31/08/2026–25/09/2026 retornam “Nenhum dado encontrado”, sem estimativas.

Resultados que decorrem dessa amostra (cobertos pelos testes):

- Consumo confirmado na amostra inteira: US$ 178,00 em 8 lançamentos
  (Alimentação 80,00 · Serviços 49,00 · Transporte 25,00 · Lazer 24,00).
- Alimentação: US$ 80,00 confirmados + US$ 16,00 pendentes; só em setembro, US$ 60,00 confirmados.
- Entradas: US$ 1.200,00. Transferências internas: US$ 100,00 de saída e US$ 100,00 de entrada.

## Perguntas atendidas e endpoint futuro

Cada resposta mostra a origem (“Amostra local fictícia”), o período, a quantidade de
itens e o endpoint que um backend futuro usaria.

| Pergunta (exemplos) | O que responde | Endpoint futuro |
| --- | --- | --- |
| Mostrar minhas contas | Contas, tipos e moeda | `/accounts/get` |
| Consultar meus saldos | Saldos, disponíveis, dívidas e os dois totais separados | `/accounts/get` |
| Ver minhas últimas transações | As cinco mais recentes, em ordem | `/transactions/get` |
| Extrato de setembro da conta Checking · transações de 16/09 a 18/09 · transações pendentes | Extrato completo filtrado | `/transactions/get` |
| Quanto gastei com alimentação? · quanto gastei em setembro? | Gasto por categoria, confirmado × pendente | `/transactions/get` |
| Resumir minhas movimentações | Resumo, gráfico por categoria e três padrões derivados | `/transactions/get` |

Os três padrões do resumo são calculados dos próprios lançamentos: maior categoria de
consumo, maior saída individual e conta com mais consumo.

O assistente **recusa** pedidos de escrita (transferir, pagar, Pix, alterar conta…) e
perguntas que não reconhece, sempre sem inventar valores. Mensagens que parecem conter
senha, chave ou número de cartão não são gravadas no histórico.

## Melhoria de filtros

Além das cinco sugestões, o extrato e os gastos aceitam filtros em linguagem natural,
com tolerância a acentos e maiúsculas (“alimentacao” = “Alimentação”):

- **Conta:** Checking / corrente, Saving / poupança, Credit Card / cartão de crédito,
  Business / empresarial.
- **Período:** mês por nome (“setembro”, “agosto de 2026”), data única (“19/09/2026”,
  “dia 19”), intervalo (“de 16/09 a 20/09”), “hoje”, “ontem”, “este mês”, “mês passado”,
  “últimos 7 dias” — sempre relativos a 25/09/2026.
- **Categoria:** alimentação, transporte, lazer, serviços, renda, transferências.
- **Situação:** pendentes.

Sem período informado, vale a amostra inteira (31/08/2026 a 25/09/2026).

## Como o código está organizado

```text
src/lib/finance/
  data.ts        amostra fictícia (centavos)
  money.ts       formatação US$ 110,00
  service.ts     contrato FinanceService + implementação local
  intent.ts      leitura da pergunta (intenção, conta, período, categoria)
  analytics.ts   totais, classificação e padrões
  engine.ts      monta a resposta por regras locais
  history.ts     histórico no navegador (localStorage)
src/components/finpilot/   interface da conversa
src/test/finance.test.ts   testes dos totais e das regras
```

O serviço local é **substituível**: a interface só conhece `FinanceService`
(`getAccounts` e `getTransactions`). Para usar um backend no futuro, basta criar outra
implementação desse contrato e trocá-la em `src/components/finpilot/ChatApp.tsx`.

## Como executar

Requisitos: [Bun](https://bun.sh) (ou Node.js com npm).

```bash
bun install
bun run dev      # abre o app em http://localhost:8080
bun run test     # executa os testes (vitest)
```

Nenhuma variável de ambiente é necessária.

### Estados para demonstrar

- **Carregamento:** aparece “Consultando dados locais…” a cada pergunta.
- **Ausência de dados:** pergunte “extrato de janeiro”.
- **Recusa:** pergunte “transferir 50 para a poupança”.
- **Erro:** como não há servidor, digite “simular erro” para ver a falha e o botão
  “Tentar novamente” (a segunda tentativa responde normalmente). É uma falha simulada.
- **Histórico:** fica salvo só neste navegador; “Limpar histórico” apaga tudo.

## Validação realizada

Somente o que foi de fato executado durante a construção, em 12/12/2026:

- `bunx vitest run`: 19 testes aprovados (18 em `src/test/finance.test.ts` + 1 de rota).
  Cobrem formato monetário, totais 300 / 5.430, “Não informado”, cinco últimas em ordem,
  alimentação (80 + 16 pendente; 60 em setembro), resumo com gráfico e três padrões,
  filtros por conta, mês e intervalo, datas fora do intervalo, recusas e falha simulada.
- Verificação automatizada no navegador (Chromium, 1280 px e 360 px de largura): tela
  inicial, envio por botão, Enter e sugestão, Shift+Enter, bloqueio de mensagem vazia,
  carregamento, erro com nova tentativa, ausência de dados, recusa, histórico após
  recarregar, limpar histórico, menu no celular, ausência de rolagem horizontal em 360 px
  e nenhuma requisição externa de dados (apenas as fontes do Google Fonts).

Não foram feitos testes com usuários, com dados reais nem com integrações.

## Uso de IA no desenvolvimento

- **ChatGPT:** segundo o autor, auxiliou na elaboração da especificação (prompt) abaixo.
- **Lovable:** gerou o código, os testes e este README a partir do prompt.

A IA foi usada apenas para **construir** o projeto. O app em si não chama nenhum modelo
de IA: as respostas são regras locais determinísticas.

## Configuração futura (não implementada)

Nada disto está ativo neste repositório; são apenas anotações para uma etapa posterior.
Os blocos JSON são exemplos ilustrativos e não foram testados: o formato exato depende do
cliente MCP utilizado.

### Pluggy — MCP por HTTP

- URL: `https://mcp.pluggy.ai/mcp`
- Nenhuma chave é guardada neste projeto.

```json
{
  "mcpServers": {
    "pluggy": { "type": "http", "url": "https://mcp.pluggy.ai/mcp" }
  }
}
```

### Plaid — MCP local por STDIO

- Comando: `uvx mcp-server-plaid`
- Variáveis `PLAID_CLIENT_ID` e `PLAID_SECRET`, definidas **somente em ambiente seguro**
  e apenas com credenciais de **Sandbox**. Nunca no código, no README ou no navegador.

```json
{
  "mcpServers": {
    "plaid": {
      "command": "uvx",
      "args": ["mcp-server-plaid"],
      "env": {
        "PLAID_CLIENT_ID": "<definir no ambiente seguro>",
        "PLAID_SECRET": "<definir no ambiente seguro>"
      }
    }
  }
}
```

Os endpoints correspondentes seriam `/accounts/get` (contas e saldos) e
`/transactions/get` (extrato). Qualquer uso deve passar por um backend; segredos nunca
devem chegar ao frontend.

## Prompt utilizado

Texto enviado ao Lovable para gerar este projeto:

> FinPilot AI — Rodrigo Dominguez, ADS/UCB, projeto educacional DIO. Primeiro discuta brevemente no chat as decisões da Etapa 1 antes de implementar. Use esta especificação OpenSpec. Escopo fechado: só frontend demonstrável, sem autenticação, backend, chamadas externas, chaves ou custos extras. Não peça credenciais nem publique por conta própria.
>
> Cenário: cliente já no app de um banco digital quer consultar finanças em português antes de comprar. Interface de conversa pronta ao abrir, não landing. Visual editorial de fintech: monograma F original geométrico em verde, barra lateral verde petróleo profunda com Nova conversa e histórico acessível, painel branco, tipografia clara, ilustração vetorial de carteira com cartões e moeda em verde menta no cabeçalho de boas-vindas, sugestões como botões alinhados com ícones distintos, compositor fixo, menu responsivo, sem overflow mobile. Sempre visíveis “Demonstração · Dados fictícios” e data 25/09/2026, explicitar regras locais sem IA ou MCP ativos. Sem marca de integração ativa. Saudação “Olá! Sou o FinPilot. O que você quer entender sobre suas finanças?”. Sugestões que enviam: Mostrar minhas contas; Consultar meus saldos; Ver minhas últimas transações; Quanto gastei com alimentação?; Resumir minhas movimentações. Botão enviar, Enter, Shift+Enter quebra linha, bloquear vazio, loading, erro, ausência de dados, histórico local e limpar, sem registrar credenciais.
>
> Serviço local substituível por backend futuro, cálculos em centavos USD formato US$ 110,00. Quatro exemplos do guia DIO, sem alegar conexão Plaid. Plaid Checking saldo 110 disponível 100; Plaid Saving saldo 210 disponível 200; Plaid Credit Card dívida 410 disponível ausente; Plaid Business Credit Card dívida 5020 crédito disponível 4980. Totais separados disponível 300, dívida 5430. Ausente “Não informado”. Extrato sintético de exemplo: em setembro 2026 dias 25 padaria 12.50 Checking alimentação, 24 mercado 42.50 Checking alimentação, 23 Uber 18 Credit Card transporte, 22 salário -1200 Checking renda, 21 cafeteria 5 Credit Card alimentação, 20 cinema 24 Credit Card lazer, 19 restaurante 16 Checking alimentação PENDENTE, 18 transferência 100 Checking e -100 Saving transferência interna, 17 software 49 Business Credit Card serviços, 16 metrô 7 Checking transporte. 31 agosto 2026 20 mercado Checking alimentação. Só dia 19 pendente. Nenhum saldo derivado desse extrato parcial.
>
> Respostas por regras locais pt-BR com tolerância a acentos. Contas, tipos e moeda, saldos, cinco últimas em ordem, extrato completo filtrável por conta e período (inclusive mês), gasto por categoria, resumo com gráfico e três padrões derivados. Incluir período e quantidade. Positivo saída, negativo entrada, separar pendências, transferências fora do consumo. Nunca inventar valores, recusar escrita e intenções desconhecidas, datas fora do intervalo devem dar vazio. Mostrar origem e endpoint futuro /accounts/get ou /transactions/get. Nenhuma operação bancária real. Validar fluxos e incluir testes executáveis dos totais. README em português explicando amostra, melhoria de filtros, IA assistida por ChatGPT e Lovable, perguntas e endpoints, instruções de execução e configuração futura Pluggy MCP HTTP https://mcp.pluggy.ai/mcp sem chave e Plaid via uvx mcp-server-plaid STDIO com PLAID_CLIENT_ID e PLAID_SECRET somente em ambiente seguro Sandbox. Não colocar segredos. Documentar este prompt e não inventar evidências.

### Decisões da Etapa 1 (tomadas antes de implementar)

- Disponível US$ 300,00 soma só as contas de depósito; o crédito disponível dos cartões fica fora.
- Período padrão é a amostra inteira; mês e intervalos são filtros.
- Consumo considera apenas saídas confirmadas; pendências, renda e transferências internas ficam separadas.
- O estado de erro é demonstrado por uma falha simulada (“simular erro”), já que não há servidor.
- Histórico apenas no navegador, sem nenhum campo de credencial.
