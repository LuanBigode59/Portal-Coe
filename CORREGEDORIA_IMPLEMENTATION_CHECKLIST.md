# CHECKLIST DE IMPLEMENTAÇÃO DA CORREGEDORIA

Abaixo, a lista cronológica do que precisa ser desenvolvido após a aprovação deste planejamento.

- [ ] **Etapa 1 - Fundações e Banco de Dados (Supabase)**
  - [ ] Criar tabelas core: `internal_affairs_cases`, `_people`, `_movements`.
  - [ ] Criar tabelas auxiliares: `_evidence`, `_statements`, `_tasks`, `_decisions`.
  - [ ] Criar tabela de auditoria e segurança: `_audit_logs`, `_evidence_access_logs`.
  - [ ] Estruturar RLS (Row Level Security) para todas as tabelas acima baseando-se em Roles e Nível de Sigilo.
  - [ ] Provisionar Bucket restrito `internal-affairs-evidence` no Supabase Storage e associar políticas de permissão.

- [ ] **Etapa 2 - Atualização Global de Permissões**
  - [ ] Adicionar suporte a perfis da Corregedoria no banco (colunas adicionais na tabela `profiles` ou tabela de permissions dedicada).
  - [ ] Adaptar o `AuthContext.jsx` para carregar flags da Corregedoria.
  - [ ] Injetar o ícone da Corregedoria na Sidebar via `Sidebar.jsx`, controlando a visibilidade pela nova flag.

- [ ] **Etapa 3 - Construção de Componentes UI**
  - [ ] Base Layout `InternalAffairsLayout` herdando padrões de `AdminLayout`.
  - [ ] Componentes de Tag/Badges visuais para Prioridade, Status e Sigilo.
  - [ ] `EvidenceUploader`: Componente robusto de upload de arquivos drag&drop.
  - [ ] `PersonSelector`: Autocomplete/Search de perfis e input para não-cadastrados (civis).
  - [ ] `CaseTimeline`: Componente visual cronológico customizado baseado nos `movements`.

- [ ] **Etapa 4 - Rota 1: Dashboard e Visão Geral**
  - [ ] Layout principal com KPIs.
  - [ ] Gráficos estatísticos e atalhos de "Casos Atrasados".

- [ ] **Etapa 5 - Rota 2: Listagem e Novo Procedimento**
  - [ ] `CorregedoriaProcedimentos.jsx` com DataTable filtrável e exportação.
  - [ ] `CorregedoriaNovoProcedimento.jsx`: Formulário gigante englobando (Origem, Envolvidos, Descrição) com capacidade de Rascunho.

- [ ] **Etapa 6 - Rota 3: Detalhes do Caso e Módulos Auxiliares**
  - [ ] `CorregedoriaDetalhesProcedimento.jsx` e gestão de Abas.
  - [ ] Aba **Provas**: Integração com o EvidenceUploader. Hash calculator, gerador temporário de URL.
  - [ ] Aba **Oitivas**: Relato escrito ou anexação de vídeo.
  - [ ] Aba **Linha do Tempo**: Disparo visual.
  - [ ] Aba **Decisões/Recursos**: Despachos finais.

- [ ] **Etapa 7 - Notificações e Polimento**
  - [ ] Integração com sistema de Websockets/Triggers via Supabase ou NotificationContext local para alertas à equipe.
  - [ ] Teste massivo de acessibilidade (mobile) focando em Tabelas no celular.
  - [ ] Validação rigorosa dos logs da caixa-preta (Audit).

## FIM DA FASE DE PLANEJAMENTO.
**Aguardando aprovação para iniciar a Etapa 1.**
