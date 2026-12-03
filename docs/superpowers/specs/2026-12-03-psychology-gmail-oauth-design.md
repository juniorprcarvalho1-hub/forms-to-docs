# Envio independente do Gmail de Psicologia

## Intenção
Enviar declarações de Psicologia usando `clinicapsicologia.facesf@gmail.com` como uma conta Google independente, mantendo o remetente principal da Clínica no fluxo atual.

## Abordagens
- Reutilizar o conector Lovable com uma segunda chave: não serve ao escopo OAuth próprio escolhido e depende das permissões do conector.
- Trocar apenas o cabeçalho `From`: isso cria um alias visual, não autentica uma caixa Gmail independente.
- **Escolhida:** manter a Clínica no fluxo atual e usar a Gmail API com OAuth próprio limitado a `https://www.googleapis.com/auth/gmail.send` somente para Psicologia.

## Limites e segurança
- OAuth client secret e refresh token ficam somente em variáveis secretas do servidor; nenhum valor vai ao GitHub ou ao navegador.
- O refresh token precisa pertencer à conta de Psicologia e ter autorização de envio `gmail.send`.
- Declarações de outros cursos e respostas permanecem no fluxo atual.
- O recurso cobre envio; rascunhos seguem no fluxo atual porque `gmail.send` não permite criar rascunhos.
- A ativação depende de configurar as credenciais no servidor Lovable.

## Implementação
Adicionar um transporte servidor Gmail API reutilizável. Os roteadores manual e automático escolhem esse transporte com base no curso carregado no servidor. O fluxo principal da Clínica não muda.
