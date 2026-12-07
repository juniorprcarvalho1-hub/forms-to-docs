// Dados institucionais usados nas páginas de Privacidade, Termos e LGPD.
// Ajuste aqui (um único lugar) se o contato do encarregado mudar.
export const LGPD = {
  controladora: "Faculdade de Ciências Humanas e Exatas do Sertão do São Francisco – FACESF",
  cnpj: "09.801.291/0001-91",
  endereco: "Rua Trapiá, 201, Centro, Belém do São Francisco/PE, CEP 56440-000",
  telefone: "(87) 3876-1460",
  site: "www.facesf.com.br",
  // CONFIRMAR: e-mail do encarregado (DPO) pelo tratamento de dados pessoais.
  emailEncarregado: "clinicasaudeintegrada.facesf@gmail.com",
  atualizadoEm: "7 de dezembro de 2026",
  versao: "1.0",
} as const;

export const TIPOS_SOLICITACAO = [
  { valor: "confirmacao", rotulo: "Confirmar se tratam meus dados" },
  { valor: "acesso", rotulo: "Acessar meus dados" },
  { valor: "correcao", rotulo: "Corrigir dados incompletos, inexatos ou desatualizados" },
  { valor: "anonimizacao_eliminacao", rotulo: "Anonimizar, bloquear ou eliminar dados desnecessários" },
  { valor: "portabilidade", rotulo: "Portabilidade dos dados" },
  { valor: "eliminacao_consentimento", rotulo: "Eliminar dados tratados com meu consentimento" },
  { valor: "informacao_compartilhamento", rotulo: "Saber com quem meus dados foram compartilhados" },
  { valor: "revogacao", rotulo: "Revogar consentimento" },
  { valor: "oposicao", rotulo: "Opor-me a um tratamento" },
  { valor: "revisao_decisao", rotulo: "Revisar decisão tomada de forma automatizada" },
  { valor: "outro", rotulo: "Outro assunto sobre privacidade" },
] as const;

export const VINCULOS = [
  "Aluno(a) / estagiário(a)",
  "Professor(a) / orientador(a) / preceptor(a)",
  "Paciente ou responsável por paciente",
  "Supervisor(a) / instituição concedente de estágio",
  "Colaborador(a) da FACESF",
  "Outro",
] as const;
