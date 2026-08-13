# FLUXO DE PROCEDIMENTO DA CORREGEDORIA (WORKFLOW)

Este documento detalha o ciclo de vida padrão de um procedimento (denúncia, investigação, punição/arquivamento).

## 1. Etapa de Registro (Intake)
- **Ação:** Criação de uma "Nova Denúncia" (Manual pela Secretaria ou via canal anônimo se implementado no futuro).
- **Status inicial:** `Rascunho` (se incompleta) ou `Aguardando Análise`.
- **Triggers:** Geração de notificação no painel do Corregedor-Geral e Corregedor de plantão; registro na tabela `internal_affairs_movements` (Movimentação: Abertura).

## 2. Etapa de Triagem (Triage)
- **Ação:** O Corregedor assume o caso ou delega.
- **Trâmites:** 
  - Altera status para `Em Andamento`.
  - Classifica a Prioridade e Nível de Sigilo.
  - O sistema aciona os e-mails/notificações internos caso haja designação explícita para Investigadores.

## 3. Etapa de Coleta de Provas e Instrução (Fact-finding)
- **Ações Paralelas:**
  - **Upload de Provas:** Investigadores adicionam documentos e mídias. O sistema registra a cadeia de custódia (hash SHA-256 no envio, logs em todo acesso).
  - **Diligências:** Criação de "Tasks/Diligências" (ex: Solicitar câmera corporal) com prazos internos. Dispara avisos caso o prazo de cumprimento atrase.
  - **Oitivas e Depoimentos:** Agendamento de audiências, com subsequente preenchimento de termos de declaração. Assinaturas eletrônicas e mudança de status do depoimento.

## 4. Etapa Relatar e Recomendar (Reporting)
- **Ação:** O Corregedor ou Investigador encarregado emite um Relatório Final ou Recomendação, atrelando as Provas mais relevantes.
- **Mudança de Status:** `Aguardando Decisão`.

## 5. Etapa de Decisão (Decision)
- **Ação:** A autoridade competente (Corregedor-Geral ou Comandante Superior) registra o Despacho Final.
- **Opções:** 
  - Sugere penalidade/repreensão.
  - Sugere absorção/nulidade.
  - Redireciona para Justiça comum.
- **Mudança de Status:** O procedimento reflete a decisão (ex: `Decisão Aplicada`), iniciando o cômputo do prazo decadencial para Recursos.

## 6. Etapa de Recurso (Appeals - Opcional)
- **Condição:** Caso a defesa/investigado impetre Recurso dentro do prazo.
- **Ação:** O recurso reabre partes restritas do trâmite.
- **Mudança de Status:** `Em Fase de Recurso`.
- **Resultado Final:** Mantém-se ou anula-se a decisão prévia.

## 7. Etapa de Arquivamento (Closure)
- **Ação:** O procedimento é transitado em julgado internamente.
- **Sistema atua:** Bloqueia edição de dados. Marca data e hora de encerramento.
- **Mudança de Status:** `Arquivado`.
- **Reabertura:** Somente autorizada por Perfil de Corregedor-Geral, registrando o "Porquê" explicitamente na auditoria (ex: Surgimento de fatos novos).
