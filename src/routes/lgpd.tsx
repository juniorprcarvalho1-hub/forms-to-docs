import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PaginaLegal } from "@/components/PaginaLegal";
import { supabase } from "@/integrations/supabase/client";
import { LGPD, TIPOS_SOLICITACAO, VINCULOS } from "@/lib/lgpd-config";

export const Route = createFileRoute("/lgpd")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Seus direitos (LGPD) | Sistema Integrado de Cursos FACESF" },
      { name: "description", content: "Solicite acesso, correção ou eliminação de seus dados pessoais." },
    ],
  }),
  component: Lgpd,
});

type Cliente = { from: (t: string) => { insert: (v: unknown) => Promise<{ error: { message: string } | null }> } };

function Lgpd() {
  const [enviado, setEnviado] = useState(false);
  const [carregando, setCarregando] = useState(false);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (String(f.get("site") ?? "") !== "") return; // campo-armadilha contra robôs
    setCarregando(true);
    const { error } = await (supabase as unknown as Cliente).from("solicitacoes_lgpd").insert({
      nome: String(f.get("nome") ?? "").trim(),
      email: String(f.get("email") ?? "").trim(),
      telefone: String(f.get("telefone") ?? "").trim() || null,
      vinculo: String(f.get("vinculo") ?? ""),
      tipo: String(f.get("tipo") ?? ""),
      descricao: String(f.get("descricao") ?? "").trim(),
    });
    setCarregando(false);
    if (error) {
      toast.error("Não foi possível enviar. Tente novamente ou escreva para o e-mail do encarregado.");
      return;
    }
    setEnviado(true);
  }

  return (
    <PaginaLegal titulo="Seus direitos (LGPD)">
      <p>
        Use este formulário para exercer seus direitos como titular de dados pessoais. Vamos analisar seu pedido e
        responder no e-mail informado, no prazo previsto em lei. Para sua segurança, <strong>não envie CPF, senhas ou
        documentos neste formulário</strong>: se precisarmos confirmar sua identidade, entraremos em contato.
      </p>
      <p>
        Prefere e-mail? Escreva para <a href={`mailto:${LGPD.emailEncarregado}`}>{LGPD.emailEncarregado}</a>. Veja
        também a <Link to="/privacidade">Política de Privacidade</Link>.
      </p>

      {enviado ? (
        <div role="status" className="rounded-lg border border-border bg-card p-5">
          <h2 className="!mt-0">Pedido recebido</h2>
          <p>Registramos sua solicitação. Responderemos no e-mail informado.</p>
        </div>
      ) : (
        <form onSubmit={enviar} className="space-y-4 rounded-lg border border-border bg-card p-5">
          <div className="space-y-1.5">
            <Label htmlFor="nome">Nome completo</Label>
            <Input id="nome" name="nome" required minLength={3} maxLength={150} autoComplete="name" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">E-mail para resposta</Label>
            <Input id="email" name="email" type="email" required maxLength={200} autoComplete="email" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="telefone">Telefone (opcional)</Label>
            <Input id="telefone" name="telefone" maxLength={30} autoComplete="tel" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="vinculo">Seu vínculo com a FACESF</Label>
            <select id="vinculo" name="vinculo" required defaultValue="" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
              <option value="" disabled>Selecione</option>
              {VINCULOS.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tipo">O que você deseja?</Label>
            <select id="tipo" name="tipo" required defaultValue="" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
              <option value="" disabled>Selecione</option>
              {TIPOS_SOLICITACAO.map((t) => <option key={t.valor} value={t.valor}>{t.rotulo}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="descricao">Detalhes do pedido</Label>
            <Textarea id="descricao" name="descricao" required minLength={10} maxLength={3000} rows={5} />
          </div>
          <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
            <label>Não preencha <input name="site" tabIndex={-1} autoComplete="off" /></label>
          </div>
          <Button type="submit" disabled={carregando}>{carregando ? "Enviando…" : "Enviar pedido"}</Button>
        </form>
      )}
    </PaginaLegal>
  );
}
