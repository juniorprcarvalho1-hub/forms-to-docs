import { enviarDocumentoAutorizado, validarReferenciaEmail, type ReferenciaEmail } from "./email-documento";
import { cursoPsicologia, EMAIL_PSICOLOGIA_FACESF, NOME_PSICOLOGIA_FACESF } from "./email-preceptoria";
import { enviarMimeGmailPsicologia } from "./gmail-psicologia.server";
import { comContaAtiva } from "./conta-ativa";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ControleDatabase } from "./controle-usuarios.db";
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type Entrada = ReferenciaEmail & {
  to: string;
  assunto: string;
  corpo: string;
  nomeArquivo: string;
  pdfBase64: string;
};

const GATEWAY = "https://connector-gateway.lovable.dev/google_mail/gmail/v1";

function base64Utf8(texto: string) {
  return btoa(Array.from(new TextEncoder().encode(texto), (b) => String.fromCharCode(b)).join(""));
}

/** Cabeçalhos com acento precisam do formato RFC 2047. */
function cabecalho(valor: string) {
  return /^[\x00-\x7F]*$/.test(valor) ? valor : `=?UTF-8?B?${base64Utf8(valor)}?=`;
}

/** Envia o documento em anexo pela conta Gmail conectada ao sistema. */
export const enviarEmailComPdf = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: Entrada) => {
    validarReferenciaEmail(input);
    if (!input || typeof input.to !== "string" || !input.to.includes("@")) {
      throw new Error("E-mail de destino inválido.");
    }
    if (!input.pdfBase64) throw new Error("Documento em PDF ausente.");
    return input;
  })
  .handler(async ({ data, context }) =>
    comContaAtiva(
      () =>
        (context.supabase as unknown as SupabaseClient<ControleDatabase>).rpc(
          "status_acesso_usuario",
          { p_ip: "" },
        ),
      async () => enviarDocumentoAutorizado(data, {
        carregar: async (tipo, id) => {
          const result = tipo === "declaracoes"
            ? await context.supabase.from("declaracoes").select("origem,curso").eq("id", id).maybeSingle()
            : await context.supabase.from("declaracoes_resposta").select("origem").eq("id", id).maybeSingle();
          if (result.error) throw new Error("Documento indisponível.");
          return result.data;
        },
        enviar: async (documento) => {
        if(data.tipoDocumento==="declaracoes_resposta"){
          const {error}=await (context.supabase as unknown as SupabaseClient<any>).rpc("automacao_pedir_envio",{p_documento:data.registroId});
          if(error)throw new Error("Não foi possível agendar o envio. Confira o andamento do documento.");
          return {enviado:false as const,agendado:true as const};
        }
        const psicologia = data.tipoDocumento === "declaracoes" && cursoPsicologia(documento.curso);
        const lovableKey = process.env["LOVABLE_API_KEY"];
        const gmailKey = process.env["GOOGLE_MAIL_API_KEY"];
        if (!psicologia && (!lovableKey || !gmailKey)) {
          throw new Error("A conta de e-mail do sistema não está conectada.");
        }

        const limite = `lim_${Math.random().toString(36).slice(2)}`;
        const anexo = data.pdfBase64.replace(/^data:[^,]+,/, "");
        const mime = [
          ...(psicologia ? [`From: ${cabecalho(NOME_PSICOLOGIA_FACESF)} <${EMAIL_PSICOLOGIA_FACESF}>`] : []),
          `To: ${data.to}`,
          `Subject: ${cabecalho(data.assunto)}`,
          "MIME-Version: 1.0",
          `Content-Type: multipart/mixed; boundary="${limite}"`,
          "",
          `--${limite}`,
          'Content-Type: text/plain; charset="UTF-8"',
          "Content-Transfer-Encoding: base64",
          "",
          base64Utf8(data.corpo),
          "",
          `--${limite}`,
          "Content-Type: application/pdf",
          "Content-Transfer-Encoding: base64",
          `Content-Disposition: attachment; filename="${data.nomeArquivo}"`,
          "",
          anexo.replace(/(.{76})/g, "$1\r\n"),
          "",
          `--${limite}--`,
          "",
        ].join("\r\n");

        const raw = base64Utf8(mime).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

        if (psicologia) {
          await enviarMimeGmailPsicologia(raw);
          return { enviado: true as const };
        }

        const resposta = await fetch(`${GATEWAY}/users/me/messages/send`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${lovableKey}`,
            "X-Connection-Api-Key": gmailKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ raw }),
        });

        if (!resposta.ok) {
          throw new Error("Não foi possível enviar o e-mail. Confira a conexão do Gmail.");
        }

        return { enviado: true as const };
        },
      }),
    ),
  );


type EntradaRascunho = ReferenciaEmail & {
  to: string;
  assunto: string;
  corpo: string;
  corpoHtml: string;
  nomeArquivo: string;
  pdfBase64: string;
};

/** Cria um rascunho Gmail com o PDF anexado, sem enviar a mensagem. */
export const criarRascunhoEmailComPdf = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: EntradaRascunho) => {
    validarReferenciaEmail(input);
    if (!input || typeof input.to !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.to.trim())) {
      throw new Error("E-mail de destino inválido.");
    }
    if (!input.pdfBase64) throw new Error("Documento em PDF ausente.");
    if (!input.corpo || !input.corpoHtml) throw new Error("Texto do e-mail ausente.");
    return { ...input, to: input.to.trim() };
  })
  .handler(async ({ data, context }) =>
    comContaAtiva(
      () =>
        (context.supabase as unknown as SupabaseClient<ControleDatabase>).rpc(
          "status_acesso_usuario",
          { p_ip: "" },
        ),
      async () => enviarDocumentoAutorizado(data, {
        carregar: async (tipo, id) => {
          const result = await context.supabase.from(tipo).select("origem").eq("id", id).maybeSingle();
          if (result.error) throw new Error("Documento indisponível.");
          return result.data;
        },
        enviar: async () => {
          const lovableKey = process.env["LOVABLE_API_KEY"];
          const gmailKey = process.env["GOOGLE_MAIL_API_KEY"];
          if (!lovableKey || !gmailKey) {
            throw new Error("A conta de e-mail do sistema não está conectada.");
          }

          const limite = `lim_${Math.random().toString(36).slice(2)}`;
          const anexo = data.pdfBase64.replace(/^data:[^,]+,/, "").replace(/\s/g, "");
          const nomeArquivo = data.nomeArquivo.replace(/[\r\n"]/g, "_");
          const nomeAscii = nomeArquivo.replace(/[^\x20-\x7E]/g, "_");
          const mime = [
            `To: ${data.to}`,
            `Subject: ${cabecalho(data.assunto)}`,
            "MIME-Version: 1.0",
            `Content-Type: multipart/mixed; boundary="${limite}"`,
            "",
            `--${limite}`,
            `Content-Type: multipart/alternative; boundary="${limite}_alt"`,
            "",
            `--${limite}_alt`,
            'Content-Type: text/plain; charset="UTF-8"',
            "Content-Transfer-Encoding: base64",
            "",
            base64Utf8(data.corpo),
            "",
            `--${limite}_alt`,
            'Content-Type: text/html; charset="UTF-8"',
            "Content-Transfer-Encoding: base64",
            "",
            base64Utf8(data.corpoHtml),
            "",
            `--${limite}_alt--`,
            "",
            `--${limite}`,
            "Content-Type: application/pdf",
            "Content-Transfer-Encoding: base64",
            `Content-Disposition: attachment; filename="${nomeAscii}"; filename*=UTF-8''${encodeURIComponent(nomeArquivo)}`,
            "",
            anexo.replace(/(.{76})/g, "$1\r\n"),
            "",
            `--${limite}--`,
            "",
          ].join("\r\n");

          const raw = base64Utf8(mime).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
          const resposta = await fetch(`${GATEWAY}/users/me/drafts`, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${lovableKey}`,
              "X-Connection-Api-Key": gmailKey,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ message: { raw } }),
          });

          if (!resposta.ok) {
            if (resposta.status === 403) {
              throw new Error("A conexão do Gmail não tem permissão para criar rascunhos com anexos. Reconecte a conta Gmail autorizando a criação de rascunhos.");
            }
            throw new Error("Não foi possível criar o rascunho no Gmail. Confira a conexão da conta.");
          }

          const resultado = await resposta.json() as { id?: string };
          if (!resultado.id) throw new Error("O Gmail não retornou o identificador do rascunho.");
          return {
            criado: true as const,
            url: `https://mail.google.com/mail/u/0/#drafts/${encodeURIComponent(resultado.id)}`,
          };
        },
      }),
    ),
  );
