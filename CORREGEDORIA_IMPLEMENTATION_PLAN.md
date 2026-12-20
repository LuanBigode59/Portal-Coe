# PLANO DE IMPLEMENTAÇÃO DA CORREGEDORIA INTERNA

## 1. Resumo do Sistema Atual
O sistema atual é um portal administrativo militar para o 4º BPChq — COE (Comandos e Operações Especiais), desenvolvido em React (Vite) no frontend e utilizando Supabase como backend as a service (autenticação, banco de dados PostgreSQL e storage) hospedado na Netlify. O sistema de autenticação classifica os perfis em hierarquias militares (Soldados, NCOs, Oficiais, Comando e Admins), validando permissões baseado em patentes e funções. Possui funcionalidades como bater ponto, escalar serviço, relatórios, cursos, provas, proctoring (LiveKit) e notificações em tempo real. O design utiliza TailwindCSS, focando num tema escuro com tons verde militar e dourado (cores institucionais).

## 2. Arquivos e Tecnologias Existentes
- **Frontend**: React 18, Vite, React Router, TailwindCSS.
- **Backend/DB/Auth/Storage**: Supabase.
- **Contextos**: `AuthContext` (permissões, sessão), `NotificationContext` (alertas globais).
- **Componentes Base**: `Sidebar.jsx`, badges de status, modais customizados, uploaders simples.
- **Hospedagem**: Netlify.

## 3. Arquitetura Proposta
O módulo da Corregedoria Interna será um ecossistema à parte dentro do painel administrativo, porém herdando o layout e o contexto de autenticação existentes. O módulo usará uma arquitetura focada na **cadeia de custódia** e no **princípio do menor privilégio**. 
- Todas as requisições serão protegidas no cliente e por Row Level Security (RLS) no banco de dados.
- Os arquivos (provas) utilizarão buckets privados no Supabase Storage com controle de acesso por URLs assinadas.
- Será criado um dashboard independente para concentrar métricas e KPIs da Corregedoria.

## 4. Rotas
Adicionaremos as seguintes rotas no React Router (`App.jsx`), protegidas por um middleware de permissão de Corregedoria:
- `/admin/corregedoria`: Dashboard e métricas.
- `/admin/corregedoria/procedimentos`: Listagem geral com filtros.
- `/admin/corregedoria/procedimentos/novo`: Formulário de registro.
- `/admin/corregedoria/procedimentos/:id`: Painel principal do procedimento com abas (Resumo, Envolvidos, Linha do Tempo, Provas, etc).
- `/admin/corregedoria/investigacoes`: Tela focada em diligências pendentes.
- `/admin/corregedoria/depoimentos`: Lista de oitivas agendadas/concluídas.
- `/admin/corregedoria/provas`: Central de arquivos validados e contestados.
- `/admin/corregedoria/audiencias`: Calendário de pautas e deliberações.
- `/admin/corregedoria/decisoes`: Despachos administrativos e punições sugeridas.
- `/admin/corregedoria/recursos`: Trâmites recursais pendentes.
- `/admin/corregedoria/arquivados`: Casos arquivados, acesso restrito.
- `/admin/corregedoria/relatorios`: Exportação de dados e KPIs.
- `/admin/corregedoria/configuracoes`: Configuração de tipos, limites, alertas.

## 5. Páginas (Views)
- `CorregedoriaDashboard.jsx`: Visão geral e estatísticas.
- `CorregedoriaProcedimentos.jsx`: Datatable interativa de procedimentos.
- `CorregedoriaNovoProcedimento.jsx`: Formulário step-by-step ou seccionado (Origem, Envolvidos, Fato).
- `CorregedoriaDetalhesProcedimento.jsx`: Interface complexa com 11 abas.
- `CorregedoriaArquivados.jsx`: Lista focada em read-only, com botão de reabertura para admins.
- E assim por diante para cada rota mencionada.

## 6. Componentes Reutilizáveis a Serem Criados
- `InternalAffairsLayout`: Container base herdeiro do `AdminLayout`.
- `CaseStatusBadge`, `PriorityBadge`, `ConfidentialityBadge`: Badges de sinalização visual padronizados.
- `EvidenceUploader`: Componente drag&drop robusto, capaz de sanitizar arquivos, gerar hashes SHA-256 e fazer envios parciais.
- `EvidencePreview`: Visualizador multimídia de provas com controle de download e logs.
- `EvidenceChainOfCustody`: Componente de auditoria temporal.
- `StatementForm`, `TaskCard`, `HearingCalendar`, `DecisionForm`, `AppealForm`.
- `PersonSelector`: Autocomplete integrado com os usuários (Profiles) e entidades cadastradas.
- `DeadlineIndicator`: Componente visual p/ prazos urgentes/atrasados.

## 7. Banco de Dados
A tabela principal será `internal_affairs_cases`, ancorando tabelas relacionadas como `internal_affairs_people` (envolvidos), `internal_affairs_evidence` (provas) e `internal_affairs_movements` (movimentações e auditoria). O modelo foca em deleção lógica (soft delete) e relacionamento rigoroso, impedindo remoção de históricos. Ver `CORREGEDORIA_DATA_MODEL.md` para os esquemas completos.

## 8. Armazenamento de Arquivos
- **Storage Private**: Utilização de bucket Supabase restrito.
- **Upload Seguro**: Validação rigorosa de MIME-Types, limites de MB configuráveis, cálculo de hash SHA-256 via Web Crypto API no front antes do upload, e bloqueio de tipos nocivos (.exe, .bat, etc).
- Veja detalhes no `CORREGEDORIA_FILE_STORAGE_PLAN.md`.

## 9. Permissões
- Um novo modelo de Roles (Corregedor-Geral, Corregedor, Investigador, Secretaria, Auditor).
- Políticas (RLS) baseadas em Grau de Sigilo (Comum, Restrito, Sigiloso, Altamente Sigiloso).
- Veja `CORREGEDORIA_PERMISSIONS.md`.

## 10. Fluxo do Procedimento
- Rascunho -> Abertura Formal -> Investigação/Diligências/Provas/Depoimentos -> Decisão Administrativa -> Recurso (Opcional) -> Arquivamento.
- Veja `CORREGEDORIA_WORKFLOW.md`.

## 11. Auditoria
- Toda ação de mutação (INSERT/UPDATE/DELETE) será gravada em `internal_affairs_audit_logs`.
- Toda leitura em evidências sensíveis será salva em `internal_affairs_evidence_access_logs`.

## 12. Segurança
- Validações de sigilo e mascaramento de nomes na interface.
- URL presigned curtas (ex: 60 segundos) para download e stream de áudio/vídeo.
- Bloqueio de deleção permanente, exigindo aprovação via sistema para invalidação de prova.

## 13. Migrações Necessárias
- Criação das novas tabelas no banco de dados.
- Criação do novo bucket privado.
- Configuração das Políticas de RLS da Corregedoria.

## 14. Etapas de Implementação
1. Aprovação do plano atual.
2. Scripts de configuração de banco de dados (Tabelas e RLS).
3. Adaptação dos Tipos/Perfis de Usuário no sistema existente.
4. Criação da Rota Base e Navegação na Sidebar.
5. Desenvolvimento dos Componentes de UI (Badges, PersonSelector).
6. Construção da página "Visão Geral" e da tela de "Listagem".
7. Construção do Módulo de "Novo Procedimento".
8. Tela de "Detalhes do Procedimento" (Abas e layouts estáticos).
9. Módulo de Provas e Uploaders (Criptografia, Hashes, Bucket).
10. Módulos Auxiliares (Depoimentos, Decisões, Diligências, Recursos).
11. Implementação das Notificações e do Dashboard com gráficos.
12. Testes Integrados e Correções Finais.

## 15. Testes
Os testes englobarão validação de regras de acesso (quem pode ver o quê), integridade do fluxo de upload/download de provas, cálculos de hash corretos, auditoria automática nos logs, e testes de responsividade em todas as rotas (Mobile/Tablet/Desktop). Ver `CORREGEDORIA_TEST_PLAN.md`.

## 16. Critérios de Aceite
- RLS do Supabase bloqueando requisições ilegítimas na camada de dados.
- Cadeia de custódia implementada; nenhuma alteração destrutiva sem rastro.
- Upload e leitura restrita a URLs assinadas e limitadas no tempo.
- Componentes e navegação incorporados de forma orgânica ao layout atual sem quebrar recursos já presentes (ex: provas e ponto).

## 17. Riscos Técnicos
- O Supabase Storage e seu RLS devem ser exaustivamente bem configurados para evitar quebra de sigilo por acesso direto via link (anônimo).
- Lidar com uploads muito grandes (vídeos de 500MB) no frontend com instabilidades de rede e possíveis expirações de sessão.
- Sobrecarga de dados com o registro intenso de logs de auditoria; estratégia de arquivamento de logs precisará ser revista em caso de longo prazo.

## 18. Dúvidas para Aprovação
- Haverá perfis de 'Corregedor' limitados por companhia específica, ou todo Corregedor visualiza a unidade inteira, diferindo apenas pelos graus de sigilo?
- Como prefere tratar a questão de usuários "excluídos/exonerados" que ainda mantêm casos abertos?
- Para a assinatura de depoimentos, será usada senha local da plataforma (ex: prompt de senha), apenas um clique do usuário autenticado, ou token específico?
