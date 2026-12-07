# Chat operacional de eventos com n8n, Google Sheets e Gemini

Assistente de chat para os líderes de setor de uma pousada em ilha (acesso só por barco) acompanharem a operação de um evento. Construí para o Green Haven Hostel Ilha Anchieta, em Ubatuba/SP, e usei pela primeira vez num casamento para 70 convidados.

Cada setor (bar, restaurante, recepção, manutenção, marinharia, meio ambiente) entra com o próprio acesso e pergunta em linguagem natural: "posso usar o trator sexta às 12h?", "quem fica na acomodação X?", "o que falta perguntar para os noivos?". O assistente responde com base na planilha operacional do evento, marca tarefas como resolvidas e inclui tarefas novas, sempre depois de pedir confirmação.

## Como funciona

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
    J -->|nova| L[Inclui linha na TAREFAS]
    J -->|nenhuma| M[Resposta do chat]
    K --> M
    L --> M
    M --> N[Registra pergunta e<br/>resposta na aba HISTÓRICO]
```

### Planilha como base de dados

O evento vive numa planilha do Google Sheets com estas abas (modelos em `planilha-modelo/`):

| Aba | Conteúdo |
|---|---|
| RESUMO | Números e horários gerais (convidados, hospedados, staff) |
| EQUIPE | Equipe própria, com valores visíveis só para a coordenação |
| TAREFAS | Tarefas por setor, com código, data, horário, status e quem resolveu |
| PENDÊNCIAS | Divergências entre documentos e perguntas para o cliente |
| TRAVESSIAS | Barcos de ida e volta, com uso do trator no píer |
| ROTEIRO | Cronograma do dia do evento |
| CARDÁPIOS, ITENS | Refeições e itens de cada fornecedor |
| MAPA DE CAMAS | Hóspedes por acomodação |
| DOCUMENTOS | Lista de correções e texto dos documentos originais do cliente |
| HISTÓRICO | Cada pergunta e resposta do chat, com acesso, data e ação feita (sem senha) |

A planilha é a fonte da verdade. A lista de correções vale sobre os documentos originais, e o assistente segue essa ordem de confiança.

### Decisões de projeto

- **Filtro antes da IA.** Valores, dados pessoais e abas restritas saem do contexto no código, antes de chegar ao Gemini. O modelo não tem como vazar o que não recebeu.
- **Busca de trechos.** O código procura as palavras da pergunta nas tarefas, travessias e documentos e coloca as linhas encontradas no topo do contexto. Isso reduziu o prompt de cerca de 110 mil para 25 mil caracteres e corrigiu respostas em que o modelo leve pulava tarefas no meio de um contexto longo.
- **A IA não escreve direto na planilha.** O modelo só devolve uma marca, como `[[RESOLVER:MAN-10|Nome]]` ou `[[NOVA:MAN|11/12|15h|Tarefa|Local]]`. O nó `Conferir ação` valida se o código existe e se o setor tem permissão antes de gravar.
- **Texto corrido.** As respostas saem como mensagem de WhatsApp, sem tabelas, porque a equipe usa no celular.

## Perfis de acesso

| Perfil | Vê | Pode marcar e incluir tarefas |
|---|---|---|
| Coordenação | Tudo, inclusive valores | Todos os setores |
| Setor | Toda a operação, sem valores | Só o próprio setor |
| Convidado | Operação sem dados pessoais, mapa de camas nem documentos | Nada |

## Segurança

- **Senhas:** nunca ficam em texto aberto. O n8n compara um SHA-256 com sal, e as senhas novas são geradas com `scripts/gerar_hash.py`.
- **Tentativas de login:** depois de 5 erros seguidos, o acesso fica bloqueado por 15 minutos.
- **Histórico do n8n:** execuções bem-sucedidas não ficam salvas, então a senha digitada não fica no log. O histórico das conversas fica na aba HISTÓRICO da planilha, sem senha.
- **Página:** publicada no Netlify com cabeçalhos de segurança (`web/netlify.toml`): sem indexação, sem iframe e com conexão permitida só para o n8n.
- **Planilha:** precisa ser compartilhada só com quem opera o evento, porque quem tiver o link vê o que está nela.

## Como montar o seu

1. Crie a planilha a partir dos modelos em `planilha-modelo/`.
2. No n8n, importe `n8n/workflow.json`.
3. Conecte as credenciais do Google Sheets e do Gemini.
4. Troque `ID_DA_PLANILHA` pelo ID da sua planilha.
5. Em `Preparar entrada`, troque o sal `evento|` por um texto seu e use o mesmo em `scripts/gerar_hash.py`.
6. Gere o hash de cada senha e cole no nó `Autenticar`.
7. Em `Montar contexto`, ajuste a constante `EVENTO` e as regras fixas do local.
8. Publique o workflow e copie a URL de produção do webhook.
9. Em `web/index.html`, cole a URL em `COLE_AQUI_A_URL_DO_WEBHOOK_N8N` e coloque o seu `logo.png` na mesma pasta.
10. Publique a pasta `web/` no Netlify.

## Ferramentas

n8n (webhook, Code, Crypto, Google Sheets, AI Agent), Google Gemini 3.5 Flash Lite, Google Sheets, HTML, CSS e JavaScript puros, Netlify.

## O que vem a seguir

- Uma pasta por evento no Google Drive, com um agente que lê os documentos do cliente e monta a planilha operacional sozinho.
- Migrar para um n8n próprio, rodando localmente.

---

Projeto de Karoline Prestes.
