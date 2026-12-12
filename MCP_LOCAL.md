# FinPilot AI • Laboratório MCP local

**Rodrigo Dominguez · ADS na Universidade Católica de Brasília · Desafio DIO**

O cliente está no chat de um banco digital e quer entender o que ainda tem disponível antes de uma compra. A referência é 25/09/2026. As quatro contas reproduzem os exemplos da página 26 do [guia da DIO](https://hermes.dio.me/files/assets/0e56ff91-f2bd-4f37-bd37-a330f5a844f2.pdf). As 12 movimentações são uma amostra didática construída para este projeto. Nenhum registro veio de uma conta real ou de uma sessão autenticada da Plaid.

## Dois modos de demonstração

O navegador usa regras em português e dados locais. O servidor Python oferece uma demonstração separada do protocolo MCP por STDIO. Um cliente compatível com MCP pode listar as ferramentas e consultá-las. O navegador não acessa processos locais. O experimento não requer dependências externas nem dados pessoais.

| Pergunta | Ferramenta local | Origem e cálculo | Endpoint previsto na Plaid |
|---|---|---|---|
| Quanto tenho disponível? | contas | Soma de available somente nos depósitos | POST /accounts/get |
| Qual é minha dívida? | contas | Soma de debt dos cartões | POST /accounts/get |
| Quais foram as últimas compras? | extrato | Filtrar conta, datas e status, ordenar pela data | POST /transactions/get |
| Quanto gastei em setembro? | resumo | Somar apenas consumo confirmado em centavos | POST /transactions/get |

### Como testar no Windows

Na pasta destes arquivos, com Python 3.11 ou superior, execute `python test_finpilot.py`. O teste inicia o servidor como subprocesso, negocia a versão 2025-06-18, lista três ferramentas e executa dez chamadas, incluindo datas e contas inválidas e a recusa de uma tentativa de pagamento. Trata-se de um teste de transporte JSON-RPC local, sem certificação externa de conformidade.

Para outro cliente MCP, cadastre um servidor STDIO. Use o caminho absoluto do Python exibido por `(Get-Command python).Source` e como argumento o caminho absoluto de `finpilot_mcp.py`. Reinicie o cliente, verifique a lista com `/mcp` se disponível e peça para usar `resumo` com `start="2026-09-01"` e `end="2026-09-25"`. As datas são inclusivas e o filtro opcional account aceita checking, saving, card ou business. O servidor retorna centavos. A interface formata dólares.

## Conferência da amostra

| Conta | Saldo ou dívida | Disponível para saque | Crédito disponível |
|---|---:|---:|---:|
| Plaid Checking | US$ 110,00 | US$ 100,00 | — |
| Plaid Saving | US$ 210,00 | US$ 200,00 | — |
| Plaid Credit Card | US$ 410,00 de dívida | — | Não informado |
| Plaid Business Credit Card | US$ 5.020,00 de dívida | — | US$ 4.980,00 |

Dinheiro disponível é US$ 300,00. A dívida soma US$ 5.430,00. O limite remanescente de crédito não entra no saldo disponível. O extrato parcial não explica todo o saldo.

| Consumo confirmado | 31/08 a 25/09 | 01/09 a 25/09 |
|---|---:|---:|
| Alimentação | US$ 80,00 | US$ 60,00 |
| Serviços | US$ 49,00 | US$ 49,00 |
| Transporte | US$ 25,00 | US$ 25,00 |
| Lazer | US$ 24,00 | US$ 24,00 |
| **Total** | **US$ 178,00** | **US$ 158,00** |

Três observações da amostra completa de 12 registros:

1. Alimentação concentra 44,94% do consumo confirmado (80/178), a maior participação.
2. Software é a maior despesa individual confirmada (US$ 49,00). Uma ocorrência não demonstra recorrência.
3. Transporte e lazer juntos equivalem a serviços (US$ 25,00 + US$ 24,00 = US$ 49,00).

Pelo sinal adotado, valores positivos saem da conta e negativos entram. O salário de US$ 1.200,00 é entrada. As duas pontas da transferência interna de US$ 100,00 e o restaurante pendente de US$ 16,00 ficam fora do consumo.

## Conexões externas • roteiro para o laboratório

**Pluggy.** Cadastre no cliente MCP o transporte Streamable HTTP, endereço `https://mcp.pluggy.ai/mcp`, sem chave. Verifique se o servidor está disponível e pergunte “O que é um Item e como ele se relaciona com contas? Cite as páginas consultadas.” Segundo a [documentação Pluggy](https://v2.docs.pluggy.ai/pt/docs/connections/item), o Item representa uma conexão autorizada a um conector de uma instituição. Uma conexão pode dar acesso a várias contas. A documentação foi consultada pela web. Não houve sessão MCP ativa com a Pluggy.

**Plaid.** Use exclusivamente Sandbox. Obtenha as credenciais na área Developers → Keys do painel da Plaid. Instale uv se necessário, confirme `uvx --version` e localize o executável com `(Get-Command uvx).Source`. Em um servidor local STDIO informe esse caminho como comando e `mcp-server-plaid` como argumento. Configure PLAID_CLIENT_ID e PLAID_SECRET no mecanismo privado de ambiente do cliente. Consulte a [página do pacote](https://pypi.org/project/mcp-server-plaid/). Nunca envie os valores ao chat ou ao repositório.

Reinicie, confira o catálogo de ferramentas, crie um Item fictício com o produto transactions e sem webhook. Mantenha o token exclusivamente no servidor. Confira [contas](https://plaid.com/docs/api/accounts/) e [transações](https://plaid.com/docs/api/products/transactions/), percorrendo as páginas do período. Para PRODUCT_NOT_READY, aguarde e tente novamente com limite de tentativas. Para erros de autenticação, pare e revise o Sandbox em ambiente privado. Nenhuma dessas operações externas foi executada neste projeto. Um backend futuro precisa proteger credenciais, autenticar usuários e isolar cada sessão.

**Assistência de IA.** ChatGPT (Codex) auxiliou na especificação, no servidor, nos testes e na documentação. Lovable gerou a interface do projeto. Os números são resultados de cálculos sobre dados fictícios.
