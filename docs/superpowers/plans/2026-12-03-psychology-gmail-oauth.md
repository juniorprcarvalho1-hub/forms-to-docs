# OAuth Gmail de Psicologia — Plano de implementação

**Objetivo:** Enviar declarações de Psicologia por uma conta Gmail independente com OAuth próprio e escopo `gmail.send`.

**Arquitetura:** A Clínica mantém o transporte Lovable. Um helper servidor renova o token OAuth e envia MIME via Gmail API; os fluxos manual e automático selecionam esse helper pelo curso.

**Tecnologias:** TypeScript, TanStack Start, Supabase Edge Function, Gmail API REST.

**Design:** `docs/superpowers/specs/2026-12-03-psychology-gmail-oauth-design.md`

## Restrições
- Não colocar OAuth secrets ou refresh tokens no GitHub, navegador, logs ou respostas de erro.
- Não alterar transporte da Clínica nem remetentes dos demais documentos.
- Usar `https://www.googleapis.com/auth/gmail.send`.
- Não criar rascunhos pelo OAuth de Psicologia.

## Revisão
- Sem credenciais de Psicologia, não tentar enviar pela conta principal.
- Curso é consultado no servidor antes da seleção do remetente.
- Erros de token não revelam credenciais.

## Entregas
- [x] Implementar helper OAuth e envio da Gmail API.
- [x] Usar curso do banco no envio manual.
- [x] Passar curso do snapshot no envelope automático e roteá-lo na ponte.
- [x] Preservar Clinic/other docs.
- [x] Build local da implementação anterior e `git diff --check`.
- [ ] Configurar no servidor Lovable `GOOGLE_PSICOLOGIA_CLIENT_ID`, `GOOGLE_PSICOLOGIA_CLIENT_SECRET` e `GOOGLE_PSICOLOGIA_REFRESH_TOKEN`, autorizados pela conta de Psicologia.
- [ ] Fazer um envio real controlado depois de configurar os segredos.
