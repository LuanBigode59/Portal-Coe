# PLANO DE TESTES DA CORREGEDORIA (QA & TESTES)

## 1. Testes de Acesso e Permissões (Banco e Frontend)
- **T1: Tentativa de bypass de URL:** Logar com usuário não-corregedoria (ex: Soldado padrão) e tentar forçar rota no navegador `/admin/corregedoria`. Frontend deve redirecionar/bloquear.
- **T2: Tentativa de bypass de API:** Logar com Soldado e enviar um Fetch customizado no console para o Supabase tentando puxar dados da tabela `internal_affairs_cases`. RLS deve barrar com erro e retornar payload vazio.
- **T3: Sigilo:** Criar um caso Sigiloso e logar com uma Secretaria que apenas protocolou, para validar se o nome das testemunhas e provas detalhadas aparecem mascaradas.

## 2. Testes do Fluxo de Procedimento (E2E Workflow)
- **T4: Criação a partir de Rascunho:** Preencher parte do formulário de nova denúncia, salvar rascunho, e posteriormente reabrir e completar a emissão.
- **T5: Adição de Múltiplos Envolvidos:** Associar 3 investigadores, 2 testemunhas (uma sendo militar da plataforma buscando por ID, e um civil apenas pelo nome) no mesmo caso.
- **T6: Diligências (Tasks):** Corregedor A designar uma diligência (Verificar CFTV) para Investigador B com prazo curto. Logar como Investigador B e conferir notificação.

## 3. Testes do Módulo de Upload (Evidence)
- **T7: Tipos não permitidos:** Tentar subir arquivos tipo .js e .exe. Sistema deve recusar no cliente.
- **T8: Tamanho excedido:** Tentar subir um vídeo de 1.2GB. Sistema deve alertar e impedir (limite de 500MB).
- **T9: Validação HASH/Criptográfica:** Subir um PDF legítimo de 2MB. O painel deve acusar que o Hash é válido. O QA tentará manipular os bytes do arquivo após baixar, para simular corrupção.
- **T10: Cadeia de Custódia (Upload/Download):** Subir arquivo com usuário A, visualizar a miniatura com usuário B e fazer download com usuário C. Na tela de Cadeia de Custódia o painel deve exibir 3 inserções exatas relatando o A (Upload), B (Visualizou) e C (Baixou).

## 4. Testes de Trâmite de Fechamento
- **T11: Decisão e Arquivamento:** Proceder com encerramento de um caso, inserindo decisão. Status muda para Arquivado. Editar inputs ou adicionar novas provas deve ser bloqueado na interface para usuários comuns, mas disponível via permissão (Botão de Reabertura) ao Corregedor-Geral.
- **T12: Logs de Auditoria:** Puxar o histórico da tabela `internal_affairs_audit_logs` e constatar se as alterações do teste T11 ficaram marcadas permanentemente ali (quem puniu e quando).

## 5. Responsividade UI
- **T13: Mobile/Tablet:** Acessar um painel de "Detalhe de Procedimento" no celular. Avaliar funcionamento das 11 abas sem quebra horizontal. Layout de botões de aprovar/negar grandes o suficiente (44px min).
