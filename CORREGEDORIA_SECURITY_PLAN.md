# PLANO DE SEGURANÇA E AUDITORIA DA CORREGEDORIA

## 1. Princípio do Menor Privilégio
O sistema garantirá que:
- O módulo, por inteiro, é restrito apenas a cargos de alto nível do batalhão que estão com a flag de "Acesso Corregedoria" autorizada. 
- Até membros da corregedoria têm restrições cruzadas (ex: um investigador não tem acesso às provas de um caso Altamente Sigiloso onde ele não foi convocado).
- Todo token de autenticação JWT do Supabase será avaliado para cada requisição no banco.

## 2. Auditoria Imodificável (Immutable Logs)
A tabela `internal_affairs_audit_logs` servirá como "Caixa Preta".
- Nenhuma role terá permissão de DELETE ou UPDATE nesta tabela, apenas INSERT.
- As chamadas sensíveis do banco (updates em status do caso, troca de responsável, inserção de provas) podem usar **Database Triggers (Postgres Functions)** que geram a linha de log automaticamente, abstraindo a responsabilidade do Frontend. Assim, se um ataque forjar uma request e burlar o client React, o Banco de dados ainda loga e bloqueia ações indevidas.
- Os logs gravarão o IP e a estrutura antiga e nova (`old_values`, `new_values`) em JSONB para fácil renderização num componente `<DiffViewer />`.

## 3. Segurança de Tráfego e Redes
- O projeto atual já força requisições HTTPS geradas pelo ambiente da Netlify.
- Todas as APIs para upload passarão por tokens autenticados (Authorization Bearer), não ocorrendo uploads públicos nem anônimos (denúncia anônima de fato gera registro sem autenticação via endpoint Edge, mas as evidências não podem ser listadas por esse endpoint aberto).

## 4. Proteção de Dados Sensíveis
- Casos classificados como **Sigilosos** não terão o nome dos envolvidos (Denunciante, Investigados) enviados no payload para instâncias do frontend caso o usuário consultante não possua a prerrogativa adequada, minimizando exposição em payloads do navegador (Redux, React Query, DevTools). A anonimização pode ocorrer por Database Views ou Functions, exibindo "[Protegido por Sigilo]" no campo `nome`.

## 5. Bloqueio por Afastamento/Exoneração
O contexto de autenticação global já trata bloqueio de militares "Exonerados". 
- Se um militar for suspenso, seu JWT deverá ter suas claims revogadas (se possível via Netlify/Supabase sync), removendo instantaneamente seu acesso ao sistema de Corregedoria enquanto responde ao seu trâmite disciplinar.
