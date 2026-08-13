# MODELO DE DADOS DA CORREGEDORIA INTERNA

Tabelas a serem criadas no Supabase (PostgreSQL):

## 1. `internal_affairs_cases` (Procedimentos / Casos)
- `id` (uuid, PK)
- `number` (varchar, único, ex: "SIND-2026-001", pode ser gerado no trâmite oficial, nulo no rascunho)
- `type` (varchar) - ex: "Sindicância", "Investigação Preliminar", "Ocorrência"
- `origin` (varchar) - ex: "Denúncia Anônima", "Cidadão", "Policial"
- `title` (varchar)
- `summary` (text)
- `description` (text)
- `fact_date` (timestamptz)
- `fact_location` (varchar)
- `unit` (varchar) - Unidade de origem/lotação
- `priority` (varchar) - "Baixa", "Média", "Alta", "Urgente"
- `confidentiality_level` (varchar) - "Comum", "Restrito", "Sigiloso", "Altamente Sigiloso"
- `status` (varchar) - "Rascunho", "Em Andamento", "Aguardando Decisão", "Arquivado", etc.
- `deadline` (timestamptz)
- `assigned_to` (uuid, FK `profiles(id)`) - Responsável pelo caso
- `created_by` (uuid, FK `profiles(id)`)
- `created_at` (timestamptz)
- `updated_at` (timestamptz)
- `archived_at` (timestamptz, nulo)
- `archived_reason` (text, nulo)

## 2. `internal_affairs_people` (Envolvidos)
Pessoas cadastradas que não necessariamente são militares (ex: civis, testemunhas).
- `id` (uuid, PK)
- `profile_id` (uuid, nulo, FK `profiles(id)`) - Vincula se for militar da plataforma.
- `name` (varchar)
- `document` (varchar) - CPF/RG/Matrícula
- `phone` (varchar)
- `email` (varchar)
- `role_description` (varchar) - "Cidadão", "Especialista", etc.
- `created_at` (timestamptz)

## 3. `internal_affairs_case_people` (Vínculo Procedimento <-> Pessoa)
- `id` (uuid, PK)
- `case_id` (uuid, FK `internal_affairs_cases(id)`)
- `person_id` (uuid, FK `internal_affairs_people(id)`)
- `involvement_type` (varchar) - "Investigado", "Denunciante", "Testemunha"
- `is_anonymous` (boolean) - Se true, oculta nome nas exibições para não autorizados.
- `notes` (text)
- `created_at` (timestamptz)
- `created_by` (uuid)

## 4. `internal_affairs_movements` (Linha do Tempo)
- `id` (uuid, PK)
- `case_id` (uuid, FK `internal_affairs_cases(id)`)
- `user_id` (uuid, FK `profiles(id)`)
- `type` (varchar) - "Status Alterado", "Responsável Designado", "Prova Adicionada", "Anotação"
- `description` (text)
- `metadata` (jsonb) - Armazena estado antigo/novo.
- `created_at` (timestamptz)

## 5. `internal_affairs_evidence` (Provas)
- `id` (uuid, PK)
- `case_id` (uuid, FK `internal_affairs_cases(id)`)
- `title` (varchar)
- `description` (text)
- `category` (varchar) - "Imagem", "Vídeo", "Áudio", "Documento"
- `storage_path` (varchar) - Caminho no bucket privado
- `mime_type` (varchar)
- `file_size` (integer)
- `file_hash` (varchar) - SHA-256 do arquivo original
- `obtained_at` (timestamptz)
- `obtained_source` (varchar)
- `confidentiality_level` (varchar) - Segue ou sobrescreve o sigilo do caso
- `status` (varchar) - "Validadas", "Contestada", "Pendente"
- `created_by` (uuid, FK `profiles(id)`)
- `created_at` (timestamptz)
- `updated_at` (timestamptz)
- `deleted_at` (timestamptz) - Soft delete

## 6. `internal_affairs_evidence_versions` (Versões de Provas)
- `id` (uuid, PK)
- `evidence_id` (uuid, FK `internal_affairs_evidence(id)`)
- `storage_path` (varchar)
- `file_hash` (varchar)
- `reason` (varchar)
- `created_by` (uuid)
- `created_at` (timestamptz)

## 7. `internal_affairs_evidence_access_logs` (Auditoria de Acesso a Provas)
- `id` (uuid, PK)
- `evidence_id` (uuid, FK `internal_affairs_evidence(id)`)
- `user_id` (uuid, FK `profiles(id)`)
- `action` (varchar) - "Visualizou", "Baixou"
- `ip_address` (varchar)
- `user_agent` (varchar)
- `created_at` (timestamptz)

## 8. `internal_affairs_statements` (Depoimentos)
- `id` (uuid, PK)
- `case_id` (uuid, FK `internal_affairs_cases(id)`)
- `person_id` (uuid, FK `internal_affairs_people(id)`)
- `conducted_by` (uuid, FK `profiles(id)`)
- `scheduled_at` (timestamptz)
- `location` (varchar)
- `status` (varchar) - "Agendado", "Realizado", "Cancelado"
- `transcript` (text)
- `signed_at` (timestamptz)
- `signature_hash` (varchar) - Validação criptográfica da assinatura
- `created_at` (timestamptz)

## 9. `internal_affairs_tasks` (Diligências)
- `id` (uuid, PK)
- `case_id` (uuid, FK `internal_affairs_cases(id)`)
- `title` (varchar)
- `description` (text)
- `assigned_to` (uuid, FK `profiles(id)`)
- `deadline` (timestamptz)
- `status` (varchar)
- `result` (text)
- `created_at` (timestamptz)
- `completed_at` (timestamptz)

## 10. `internal_affairs_decisions` (Decisões)
- `id` (uuid, PK)
- `case_id` (uuid, FK `internal_affairs_cases(id)`)
- `decision_maker` (uuid, FK `profiles(id)`)
- `type` (varchar) - "Arquivamento", "Punição", "Advertência"
- `summary` (text)
- `grounds` (text) - Fundamentação
- `consequences` (text)
- `appeal_deadline` (timestamptz)
- `status` (varchar)
- `created_at` (timestamptz)

## 11. `internal_affairs_appeals` (Recursos)
- `id` (uuid, PK)
- `decision_id` (uuid, FK `internal_affairs_decisions(id)`)
- `case_id` (uuid, FK `internal_affairs_cases(id)`)
- `filed_by` (uuid, FK `internal_affairs_people(id)`)
- `grounds` (text)
- `status` (varchar) - "Recebido", "Defrido", "Indeferido"
- `reviewed_by` (uuid, FK `profiles(id)`)
- `review_notes` (text)
- `created_at` (timestamptz)
- `resolved_at` (timestamptz)

## 12. `internal_affairs_audit_logs` (Logs Globais do Módulo)
- `id` (uuid, PK)
- `user_id` (uuid, nulo se sistema)
- `action` (varchar)
- `entity_type` (varchar) - Ex: "internal_affairs_cases"
- `entity_id` (uuid)
- `old_values` (jsonb)
- `new_values` (jsonb)
- `reason` (varchar)
- `ip_address` (varchar)
- `created_at` (timestamptz)

## 13. `internal_affairs_settings` (Configurações)
- `key` (varchar, PK)
- `value` (jsonb)
- `updated_at` (timestamptz)
- `updated_by` (uuid)
