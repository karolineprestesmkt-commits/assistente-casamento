# Chat operacional de eventos com n8n, Google Sheets e Gemini

Assistente de chat que ajuda os líderes de setor de uma pousada numa ilha, com acesso só por barco, a acompanhar a operação de um evento. Desenvolvi o projeto para o Green Haven Hostel Ilha Anchieta, em Ubatuba/SP, e o usei pela primeira vez num casamento com 70 convidados.

Cada setor (bar, restaurante, recepção, manutenção, marinharia e meio ambiente) entra com o próprio acesso e faz perguntas em linguagem natural, como "posso usar o trator sexta às 12h?", "quem fica na acomodação X?" ou "o que falta perguntar para os noivos?". O assistente responde com base na planilha operacional do evento, marca tarefas como resolvidas e inclui tarefas novas, sempre depois de pedir confirmação.

## Como funciona

![Fluxo do chat no n8n](docs/fluxo-n8n.png)

*O fluxo no n8n: login, leitura das abas da planilha, assistente com Gemini e as ações na planilha (baixa, tarefa nova e histórico).*

```mermaid
flowchart LR
    A[Página HTML<br/>login por setor] -->|POST| B[Webhook n8n]
    B --> C[Normaliza e embaralha a senha<br/>SHA-256 com sal]
    C --> D{Autenticar<br/>trava após 5 erros}
    D -->|erro| E[Resposta 401]
    D -->|login| F[Resposta OK]
    D -->|chat| G[Lê 10 abas do<br/>Google Sheets]
    G --> H[Montar contexto<br/>filtra por perfil e<br/>busca trechos da pergunta]
    H --> I[Agente Gemini<br/>com memória da conversa]
    I --> J[Conferir ação<br/>valida setor e código]
    J -->|resolver| K[Atualiza a tarefa]
    J -->|nova| L[Inclui uma linha<br/>na aba TAREFAS]
    J -->|nenhuma| M[Resposta do chat]
    K --> M
    L --> M
    M --> N[Registra pergunta e<br/>resposta na aba HISTÓRICO]
```

### Planilha como base de dados

Todas as informações do evento ficam numa planilha do Google Sheets, com as abas abaixo (os modelos estão em `planilha-modelo/`):

| Aba | Conteúdo |
|---|---|
| RESUMO | Números e horários gerais (convidados, hospedados, staff) |
| EQUIPE | Equipe própria, com valores visíveis só para a coordenação |
| TAREFAS | Tarefas por setor, com código, data, horário, status e quem resolveu |
| PENDÊNCIAS | Divergências entre documentos e perguntas para o cliente |
| TRAVESSIAS | Barcos de ida e volta, com uso do trator no píer |
| ROTEIRO | Cronograma do dia do evento |
| CARDÁPIOS e ITENS | Refeições e itens de cada fornecedor |
| MAPA DE CAMAS | Hóspedes por acomodação |
| DOCUMENTOS | Lista de correções e texto dos documentos originais do cliente |
| HISTÓRICO | Perguntas e respostas do chat, com acesso, data e ação realizada (sem senha) |

A planilha é a fonte oficial das informações. A lista de correções prevalece sobre os documentos originais, e o assistente segue essa ordem de prioridade.

### Decisões de projeto

- **Filtro antes da IA.** Valores, dados pessoais e abas restritas são retirados do contexto pelo código antes de chegarem ao Gemini. Assim, o modelo não tem como vazar o que não recebeu.
- **Busca de trechos.** O código procura as palavras da pergunta nas tarefas, nas travessias e nos documentos e coloca as linhas encontradas no topo do contexto. Com isso, o prompt caiu de cerca de 110 mil para 25 mil caracteres, e o modelo deixou de pular tarefas que ficavam no meio de um contexto longo.
- **A IA não escreve direto na planilha.** O modelo apenas devolve uma marca, como `[[RESOLVER:MAN-10|Nome]]` ou `[[NOVA:MAN|11/12|15h|Tarefa|Local]]`. Antes de gravar, o nó `Conferir ação` verifica se o código existe e se o setor tem permissão.
- **Texto corrido.** As respostas são escritas como mensagens de WhatsApp, sem tabelas, porque a equipe usa o chat pelo celular.

## Perfis de acesso

| Perfil | Vê | Pode marcar e incluir tarefas |
|---|---|---|
| Coordenação | Tudo, inclusive os valores | Em todos os setores |
| Setor | Toda a operação, sem os valores | Só no próprio setor |
| Convidado | A operação, sem dados pessoais, mapa de camas ou documentos | Não pode |

## Segurança

- **Senhas:** nunca ficam em texto aberto. O n8n compara apenas o hash SHA-256 com sal, e o hash de cada senha nova é gerado com `scripts/gerar_hash.py`.
- **Tentativas de login:** depois de 5 erros seguidos, o acesso fica bloqueado por 15 minutos.
- **Histórico do n8n:** as execuções bem-sucedidas não são salvas, para que a senha digitada não fique registrada no log. O histórico das conversas fica na aba HISTÓRICO da planilha, sem a senha.
- **Página:** é publicada no Netlify com cabeçalhos de segurança (`web/netlify.toml`), que impedem a indexação e a abertura dentro de outro site e só permitem conexão com o n8n.
- **Planilha:** deve ser compartilhada só com quem opera o evento, porque qualquer pessoa com o link consegue ver o conteúdo.

## Como montar o seu

1. Crie a planilha a partir dos modelos em `planilha-modelo/`.
2. No n8n, importe `n8n/workflow.json`.
3. Conecte as credenciais do Google Sheets e do Gemini.
4. Troque `ID_DA_PLANILHA` pelo ID da sua planilha.
5. Em `Preparar entrada`, troque o sal `evento|` por um texto seu e use o mesmo em `scripts/gerar_hash.py`.
6. Gere o hash de cada senha e cole-o no nó `Autenticar`.
7. Em `Montar contexto`, ajuste a constante `EVENTO` e as regras fixas do local.
8. Publique o workflow e copie a URL de produção do webhook.
9. Em `web/index.html`, cole a URL em `COLE_AQUI_A_URL_DO_WEBHOOK_N8N` e coloque o seu `logo.png` na mesma pasta.
10. Publique a pasta `web/` no Netlify.

## Ferramentas

n8n (nós Webhook, Code, Crypto, Google Sheets e AI Agent), Google Gemini 3.5 Flash Lite, Google Sheets, HTML, CSS e JavaScript puros e Netlify.

## Próximos passos

- Criar uma pasta por evento no Google Drive, com um agente que lê os documentos do cliente e monta a planilha operacional sozinho.
- Migrar para um n8n próprio, rodando localmente.

---

Projeto de Karoline Prestes.
