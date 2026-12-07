import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import facesf from "@/assets/facesf.png.asset.json";
import { LGPD } from "@/lib/lgpd-config";

export function PaginaLegal({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="flex items-center justify-between gap-4 border-b border-border/60 px-6 py-4 md:px-12">
        <img src={facesf.url} alt="FACESF" className="h-12 w-auto" />
        <Link to="/auth" className="text-sm font-medium text-primary hover:underline">
          Voltar ao login
        </Link>
      </header>
      <main className="mx-auto w-full max-w-3xl px-6 py-10">
        <h1 className="text-3xl font-semibold leading-tight">{titulo}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Versão {LGPD.versao} · Atualizada em {LGPD.atualizadoEm}
        </p>
        <div className="legal-texto mt-8 space-y-4 text-[15px] leading-relaxed [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_a]:text-primary [&_a]:underline">
          {children}
        </div>
      </main>
      <footer className="border-t border-border/60 px-6 py-6 text-center text-sm text-muted-foreground">
        <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2">
          <Link to="/privacidade" className="hover:underline">Política de Privacidade</Link>
          <Link to="/termos" className="hover:underline">Termos de Uso</Link>
          <Link to="/lgpd" className="hover:underline">Seus direitos (LGPD)</Link>
        </nav>
        <p className="mt-3">{LGPD.controladora} · CNPJ {LGPD.cnpj}</p>
      </footer>
    </div>
  );
}
