# PLANO DE ARMAZENAMENTO DE ARQUIVOS (FILE STORAGE) E CADEIA DE CUSTÓDIA

## 1. Diretrizes de Storage no Supabase
Os arquivos probatórios serão hospedados no Supabase Storage.
- **Nome do Bucket:** `internal-affairs-evidence` (ou nome equivalente configurado no painel).
- **Acesso ao Bucket:** Totalmente RESTRICTED (não-público). Apenas leitura e escrita via políticas explícitas (RLS atrelado à permissão do usuário solicitante).
- **Obtenção de Mídia:** Nenhuma imagem ou vídeo renderizará com link padrão `.../public/...`. O frontend usará `createSignedUrl` de vida curtíssima (60 segundos ou o tempo exato para o componente carregar e injetar num Blob/ObjectURL).

## 2. Tipos de Mídia e Limites (Configuráveis)
O painel de `Configurações da Corregedoria` possuirá constantes para o front-end validar antes do stream:
- `imagens` (jpg, jpeg, png, webp) -> 15 MB
- `documentos` (pdf, txt, pacote Office) -> 30 MB
- `áudios` (mp3, wav, etc) -> 100 MB
- `vídeos` (mp4, webm) -> 500 MB (Requer multipart upload ou tratamento via TUS client se o Supabase Storage permitir grandes volumes, mas o padrão será upload direto com barra de progresso do axios/fetch).

## 3. Segurança no Front-end e Back-end
- **Blacklist:** `exe`, `bat`, `js`, `dll` e mimes duvidosos rechaçados via `file.type` e extensão de arquivo.
- **Sanitização de Nomes:** O arquivo de origem "prova_do_meu_celular.jpg" será renomeado na hora do upload para um UUID gerado aleatoriamente (`[case_id]/[uuid].jpg`), prevenindo "path traversal" ou identificação facilitada. O nome real original fica guardado no Banco de Dados (`internal_affairs_evidence.title` ou `original_filename`).
- **Validação Cruzada:** Ao enviar, o back-end (Supabase edge function ou database trigger hook) confere MIME type *real* antes de perpetuar o metadado.

## 4. Cálculo de HASH e Autenticidade
Antes da transmissão (upload) ser concluída:
1. O Frontend utilizará a Web Crypto API (`crypto.subtle.digest('SHA-256', fileBuffer)`) para extrair o Hash do arquivo.
2. Esse Hash é gravado em `internal_affairs_evidence.file_hash`.
3. Para atestar originalidade, a qualquer tempo um botão "Verificar Integridade" no frontend baixará o arquivo, recalculará o Hash na hora, e conferirá com o guardado no momento original do upload. Se não bater, acusa corrupção/adulteração da prova.

## 5. Cadeia de Custódia Log
Toda vez que uma URL temporária de prova for gerada (para ver ou baixar):
- É disparado um "Insert" em `internal_affairs_evidence_access_logs`.
- Campos do log: `quem`, `quando`, `ip`, `ação (Visualizou ou Baixou)`.

## 6. Versionamento e Invalidação (Deleção Segura)
- Arquivos de prova não são deletados com `DELETE` destrutivo do Supabase Storage.
- A função de exclusão apenas atualizará a tabela `internal_affairs_evidence` marcando a data de `deleted_at`, ocultando-a da lista padrão.
- Se houver recadastro (uma foto melhor, ou documento retificado), o arquivo antigo é mantido e um novo é criado, vinculando-se (caso seja implementada a tabela de versões).
- Motivo da exclusão é salvo (ex: "Arquivo enviado na denúncia errada").
