# PERMISSÕES E PERFIS DA CORREGEDORIA

A segurança de acesso da Corregedoria deve ser blindada através do Row Level Security (RLS) do Supabase. Nenhuma restrição dependerá unicamente de ocultar elementos na interface (UI).

## Perfis (Roles Administrativos Específicos)

Serão adicionadas flags booleanas ou um array de `roles` na tabela de perfis (ou num tabela `internal_affairs_permissions`), determinando o papel do militar na Corregedoria.

### 1. Corregedor-Geral
- **Acesso:** Total (Ler, Escrever, Excluir logicamente, Modificar configurações).
- **Sigilo:** Acesso a todos os casos (Comum, Restrito, Sigiloso, Altamente Sigiloso).
- **Poderes exclusivos:** Reabrir casos arquivados; visualizar e reverter soft-deletes de provas; gerar relatórios gerenciais altamentes sigilosos; autorizar download restrito.

### 2. Corregedor
- **Acesso:** Moderado/Alto.
- **Poderes:** Criar e tramitar casos, registrar decisões administrativas preliminares, assinalar responsáveis, convocar diligências, realizar e registrar depoimentos.
- **Limitações:** Não pode reabrir casos nem invalidar provas sem justificativa/validação superior. Acesso aos casos "Altamente Sigilosos" apenas se estiverem associados diretamente a ele.

### 3. Investigador
- **Acesso:** Operacional.
- **Poderes:** Ver apenas os casos em que está explicitamente assinalado como `assigned_to` ou listado na equipe da investigação. Pode fazer upload de provas, relatar diligências e marcar depoimentos.
- **Limitações:** Não pode registrar Decisão, nem Arquivar casos. Não tem acesso a Casos Sigilosos nos quais não atua.

### 4. Secretaria (Corregedoria)
- **Acesso:** Entrada de dados (Protocolo).
- **Poderes:** Cadastrar denúncias iniciais; cadastrar pessoas; agendar audiências na agenda geral.
- **Limitações:** Não enxerga os conteúdos das denúncias "Sigilosas" após tramitadas. Não tem acesso às provas.

### 5. Comando
- **Acesso:** Visualização macro.
- **Poderes:** Acompanhar status, receber relatórios e estatísticas.
- **Limitações:** Sem permissão de escrita, alteração de provas ou movimentação de trâmites. Não visualiza testemunhas de casos em andamento (sigilosos).

### 6. Auditor (Leitura Estrita)
- **Acesso:** Restrito a metadados e logs.
- **Poderes:** Acessar a `internal_affairs_audit_logs` e `internal_affairs_evidence_access_logs`.
- **Limitações:** Não interage com o trâmite ou aprovações de recursos.

### 7. Usuário Padrão (Sem Acesso de Corregedoria)
- **Limitação Total:** Bloqueado via RLS a todas as tabelas de `internal_affairs_*`, exceto se houver uma interface de "Consulta de Protocolo" onde o usuário possa ler o andamento estrito de um caso onde é O Denunciante (RLS matching `user_id` e `case.created_by` e `case.confidentiality_level != 'Altamente Sigiloso'`).

## Graus de Sigilo

1. **Comum:** Visível a todo o departamento da Corregedoria (Corregedor, Secretaria, Investigador).
2. **Restrito:** Visível a Corregedores, e Investigadores diretamente vinculados ao caso.
3. **Sigiloso:** Nomes de Envolvidos são mascarados (ex: "Testemunha 01"). Acesso a provas restrito; downloads são proibidos via frontend, requerendo permissão.
4. **Altamente Sigiloso:** Visível apenas ao Corregedor-Geral e Corregedor diretamente apontado como líder da investigação. Restringe até mesmo Comando e Auditoria não explícitos.

## Implementação RLS (Supabase)

Todas as políticas do banco de dados validarão via funções de JWT e tabela auxiliar.
**Exemplo (pseudo-código):**
```sql
CREATE POLICY "Investigadores veem casos aos quais estão atrelados"
ON internal_affairs_cases
FOR SELECT
USING (
  (auth.uid() = assigned_to)
  OR
  (auth.uid() IN (SELECT user_id FROM internal_affairs_permissions WHERE role = 'Corregedor-Geral'))
);
```
