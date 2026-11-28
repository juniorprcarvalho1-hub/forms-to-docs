import { BarraSemestre, useSemestreDocumentos, baixarDocumentosEmLote } from "@/components/BarraSemestre";
import { listarPaginas } from "@/lib/semestre-documentos";
import { salvarConteudoDocumental } from "@/lib/salvar-conteudo-documental";
import { gerarPdfAtual } from "@/lib/pdf-atual";
import {AndamentoDocumento} from "@/components/AndamentoDocumento";
import {caminhoPrivadoDocumento} from "@/lib/documento-path";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Download, Eye, Mail, Pencil, Printer, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { RichEditor } from "@/components/RichEditor";
import { EscalaA4 } from "@/components/PaginaA4";
import { supabase } from "@/integrations/supabase/client";
import {
  mensagemEmailDeclaracao,
  montarDeclaracaoHtml,
  pendenciaDeclaracao,

  ORDEM_MODELOS_DECLARACAO,
  ROTULOS_DECLARACAO,
  type ConfiguracoesDeclaracao,
  type Declaracao,
  type ModeloDeclaracao,
} from "@/lib/declaracoes";
import { formatarData } from "@/lib/oficios";
import { baixarBlob, gerarPdfDeHtml, imprimirBlob } from "@/lib/pdf";
import { uploadArquivo, urlAssinada } from "@/lib/storage";
import { buscarFontesDeclaracaoAtuais } from "@/lib/documentos-data";
import { criarRascunhoEmailComPdf } from "@/lib/email.functions";

export const Route = createFileRoute("/_authenticated/declaracoes")({
  head: () => ({
    meta: [
      { title: "Declarações de Preceptoria | Sistema de Ofícios" },
      {
        name: "description",
        content:
          "Declarações de preceptoria geradas automaticamente a partir do formulário do preceptor.",
      },
      { property: "og:title", content: "Declarações de Preceptoria" },
      {
        property: "og:description",
        content: "Certificados de preceptoria gerados automaticamente pelo sistema.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DeclaracoesPage,
});

function DeclaracoesPage() {
  const queryClient = useQueryClient();
  const criarRascunho = useServerFn(criarRascunhoEmailComPdf);
  const [busca, setBusca] = useState("");
  const [aberto, setAberto] = useState<Declaracao | null>(null);
  const [htmlAberto, setHtmlAberto] = useState("");
  const [editando, setEditando] = useState<Declaracao | null>(null);
  const [conteudo, setConteudo] = useState("");
  const [excluindo, setExcluindo] = useState<Declaracao | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const { data: config } = useQuery({
    queryKey: ["configuracoes"],
    queryFn: async () => {
      const { data, error } = await supabase.from("configuracoes").select("*").maybeSingle();
      if (error) throw error;
      return data as unknown as ConfiguracoesDeclaracao | null;
    },
  });

  const { data: modelos = [] } = useQuery({
    queryKey: ["modelos_declaracao"],
    queryFn: async () => {
      const { data, error } = await supabase.from("modelos_declaracao").select("*");
      if (error) throw error;
      return ((data ?? []) as unknown as ModeloDeclaracao[]).sort(
        (a, b) =>
          ORDEM_MODELOS_DECLARACAO.indexOf(a.chave) - ORDEM_MODELOS_DECLARACAO.indexOf(b.chave),
      );
    },
  });

  const { data: declaracoes = [], isLoading } = useQuery({
    queryKey: ["declaracoes"],
    queryFn: ({ signal }) => listarPaginas<Declaracao>((inicio, fim) => supabase
        .from("declaracoes")
        .select("*")
        .order("created_at", { ascending: false })
        .order("id")
        .range(inicio, fim)
        .abortSignal(signal)),
  });

  const recorte = useSemestreDocumentos(declaracoes, (item) => item.data_emissao);
  const [progresso, setProgresso] = useState("");
  const filtrados = (() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return recorte.itens;
    return recorte.itens.filter((d) =>
      [d.nome, d.coren, d.curso, d.email].join(" ").toLowerCase().includes(termo),
    );
  })();

  function gerarHtmlComFontes(
    declaracao: Declaracao,
    fontesConfig: ConfiguracoesDeclaracao,
    fontesModelos: ModeloDeclaracao[],
  ): string | null {
    try {
      return montarDeclaracaoHtml(declaracao, fontesConfig, fontesModelos);
    } catch {
      return null;
    }
  }

  async function obterPdf(item: Declaracao, htmlVisualizado?: string): Promise<Blob> {
    return gerarPdfAtual(async () => {
      const fontes = await buscarFontesDeclaracaoAtuais();
      const html = gerarHtmlComFontes(item, fontes.config, fontes.modelos);
      if (!html) throw new Error(pendenciaDeclaracao(item) ?? "Não foi possível gerar a declaração.");
      return html;
    }, gerarPdfDeHtml, htmlVisualizado);
  }

  async function comPdf(item: Declaracao, acao: "baixar" | "imprimir", htmlVisualizado?: string) {
    if (ocupado) return;
    setOcupado(true);
    try {
      const pdf = await obterPdf(item, htmlVisualizado);
      if (acao === "baixar") baixarBlob(pdf, (item.nome || "documento").replace(/[\\/:*?"<>|]/g, "-") + ".pdf");
      else imprimirBlob(pdf);
    } catch (erro) {
      toast.error(erro instanceof Error ? erro.message : "Falha ao gerar o PDF.");
    } finally {
      setOcupado(false);
    }
  }

  async function baixarLote(itens: Declaracao[]) {
    if (ocupado || !itens.length) return;
    setOcupado(true);
    try {
      await baixarDocumentosEmLote(itens, recorte.semestre, "declaracoes", obterPdf, (item) => item.nome, setProgresso);
    } catch (erro) {
      toast.error(erro instanceof Error ? erro.message : "Não foi possível baixar o pacote.");
    } finally {
      setProgresso("");
      setOcupado(false);
    }
  }

  async function enviarPorEmail(declaracao: Declaracao) {
    if (!config) return;
    if (!declaracao.email) {
      toast.error("Esta declaração não tem e-mail do preceptor.");
      return;
    }
    const janela = window.open("about:blank", "_blank");
    if (!janela) {
      toast.error("Permita janelas pop-up para abrir o rascunho do Gmail.");
      return;
    }
    setOcupado(true);
    try {
      const fontes = await buscarFontesDeclaracaoAtuais();
      const html = gerarHtmlComFontes(declaracao, fontes.config, fontes.modelos);
      if (!html) throw new Error(pendenciaDeclaracao(declaracao) ?? "Não foi possível gerar a declaração.");
      const blob = await gerarPdfDeHtml(html);
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let binario = "";
      for (let inicio = 0; inicio < bytes.length; inicio += 0x8000) {
        binario += String.fromCharCode(...bytes.subarray(inicio, inicio + 0x8000));
      }
      const pdfBase64 = btoa(binario);
      const arquivo = `Declaracao-${(declaracao.nome || "Preceptor").replace(/[^\w.-]+/g, "-")}.pdf`;
      const { assunto, corpo, corpo_html } = mensagemEmailDeclaracao(declaracao);
      const rascunho = await criarRascunho({
        data: {
          tipoDocumento: "declaracoes",
          registroId: declaracao.id,
          automatico: false,
          to: declaracao.email,
          assunto,
          corpo,
          corpoHtml: corpo_html,
          nomeArquivo: arquivo,
          pdfBase64,
        },
      });
      janela.location.href = rascunho.url;
      toast.success("Rascunho aberto no Gmail com a declaração em PDF anexada. Revise e clique em Enviar.");
    } catch (err) {
      janela.close();
      toast.error(err instanceof Error ? err.message : "Falha ao preparar o rascunho do Gmail.");
    } finally {
      setOcupado(false);
    }
  }

  async function abrirEditor(declaracao: Declaracao) {
    setOcupado(true);
    try {
      const fontes = await buscarFontesDeclaracaoAtuais();
      const html = gerarHtmlComFontes(declaracao, fontes.config, fontes.modelos);
      if (!html) throw new Error(pendenciaDeclaracao(declaracao) ?? "Não foi possível gerar a declaração.");
      setConteudo(html);
      setEditando(declaracao);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao carregar o modelo atual.");
    } finally {
      setOcupado(false);
    }
  }

  async function abrirVisualizacao(declaracao: Declaracao) {
    setOcupado(true);
    try {
      const fontes = await buscarFontesDeclaracaoAtuais();
      const html = gerarHtmlComFontes(declaracao, fontes.config, fontes.modelos);
      if (!html) throw new Error(pendenciaDeclaracao(declaracao) ?? "Não foi possível gerar a declaração.");
      setHtmlAberto(html);
      setAberto(declaracao);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao carregar o modelo atual.");
    } finally {
      setOcupado(false);
    }
  }


  async function salvarEdicao() {
    if (!editando || ocupado) return;
    setOcupado(true);
    try {
      const salvo = await salvarConteudoDocumental("declaracoes", editando, conteudo);
      await queryClient.cancelQueries({ queryKey: ["declaracoes"] });
      queryClient.setQueryData<Declaracao[]>(["declaracoes"], (lista) =>
        lista?.map((item) => item.id === salvo.id ? salvo : item),
      );
      if (aberto?.id === salvo.id) {
        setAberto(salvo);
        setHtmlAberto(salvo.conteudo_html ?? "");
      }
      setEditando(null);
      toast.success("Documento salvo.");
      void queryClient.invalidateQueries({ queryKey: ["declaracoes"] });
      void queryClient.invalidateQueries({ queryKey: ["automacao"] });
    } catch (erro) {
      toast.error(erro instanceof Error ? erro.message : "Não foi possível salvar.");
    } finally {
      setOcupado(false);
    }
  }

  async function excluir() {
    if (!excluindo) return;
    setOcupado(true);
    const { error } = await supabase.from("declaracoes").delete().eq("id", excluindo.id);
    setOcupado(false);
    setExcluindo(null);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Declaração excluída.");
    queryClient.invalidateQueries({ queryKey: ["declaracoes"] });
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-normal">Declarações de Preceptoria</h1>
        <p className="text-sm text-muted-foreground">
          {filtrados.length} declaração(ões) recebida(s) do formulário do preceptor.
        </p>
      </div>

      <BarraSemestre
        busca={busca} atualizarBusca={setBusca} placeholder="Pesquisar por preceptor, curso, registro ou e-mail"
        atual={recorte.atual} semestre={recorte.semestre} opcoes={recorte.opcoes} trocar={recorte.trocar}
        total={recorte.itens.length} marcados={recorte.selecionados.length} ocupado={ocupado || isLoading}
        selecionando={recorte.selecionando} iniciarSelecao={recorte.iniciarSelecao} cancelarSelecao={recorte.cancelarSelecao}
        progresso={progresso} baixarSemestre={() => void baixarLote(recorte.itens)}
        baixarSelecionados={() => void baixarLote(recorte.selecionados)}
      />

      <div className="surface-card overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              {recorte.selecionando && (<TableHead className="w-10">
                <input type="checkbox" className="size-4 accent-primary" aria-label="Selecionar documentos visíveis"
                  disabled={ocupado || !filtrados.length}
                  checked={filtrados.length > 0 && filtrados.every((item) => recorte.marcados.has(item.id))}
                  onChange={(e) => recorte.alternar(filtrados.map((item) => item.id), e.target.checked)} />
              </TableHead>)}
              <TableHead>Preceptor(a)</TableHead>
              <TableHead className="hidden md:table-cell">Registro</TableHead>
              <TableHead className="hidden lg:table-cell">Curso</TableHead>
              <TableHead className="w-40">Período</TableHead>
              <TableHead className="w-64 text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtrados.map((d) => (
              <TableRow key={d.id}>
                {recorte.selecionando && (<TableCell>
                  <input type="checkbox" className="size-4 accent-primary" aria-label={"Selecionar " + d.nome}
                    checked={recorte.marcados.has(d.id)} disabled={ocupado}
                    onChange={(e) => recorte.alternar([d.id], e.target.checked)} />
                </TableCell>)}
                <TableCell className="font-medium">{d.nome}<AndamentoDocumento tipo="declaracoes" id={d.id}/></TableCell>
                <TableCell className="hidden md:table-cell">{d.coren}</TableCell>
                <TableCell className="hidden max-w-xs truncate lg:table-cell">
                  {d.curso}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {d.data_inicio} a {d.data_fim}
                </TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  <Button variant="ghost" size="icon" title="Visualizar" onClick={() => abrirVisualizacao(d)}>
                    <Eye className="size-4" />
                  </Button>
                  <Button variant="ghost" size="icon" title="Editar" onClick={() => abrirEditor(d)}>
                    <Pencil className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Baixar PDF"
                    disabled={ocupado}
                    onClick={() => comPdf(d, "baixar")}
                  >
                    <Download className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Enviar por e-mail"
                    disabled={ocupado}
                    onClick={() => enviarPorEmail(d)}
                  >
                    <Mail className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Imprimir"
                    disabled={ocupado}
                    onClick={() => comPdf(d, "imprimir")}
                  >
                    <Printer className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Excluir"
                    className="text-destructive hover:text-destructive"
                    onClick={() => setExcluindo(d)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {!isLoading && filtrados.length === 0 && (
              <TableRow>
                <TableCell colSpan={5 + Number(recorte.selecionando)} className="py-12 text-center text-muted-foreground">
                  Nenhuma declaração encontrada.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!aberto} onOpenChange={(v) => !v && setAberto(null)}>
        <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Declaração de {aberto?.nome}</DialogTitle>
          </DialogHeader>
          {aberto && config && (
            <>
              <EscalaA4 className="rounded-lg border bg-muted/30 p-2">
                <article
                  className="print-area prose-oficio pagina-a4"
                  dangerouslySetInnerHTML={{ __html: htmlAberto }}
                />
              </EscalaA4>
              <div className="flex flex-wrap justify-end gap-2">
                <span className="mr-auto self-center text-xs text-muted-foreground">
                  Recebida em {formatarData(aberto.created_at.slice(0, 10))}
                </span>
                <Button
                  variant="outline"
                  onClick={() => {
                    const alvo = aberto;
                    setAberto(null);
                    abrirEditor(alvo);
                  }}
                >
                  <Pencil className="size-4" /> Editar
                </Button>
                <Button
                  variant="outline"
                  onClick={() => enviarPorEmail(aberto)}
                  disabled={ocupado}
                >
                  <Mail className="size-4" /> Enviar por e-mail
                </Button>
                <Button
                  variant="outline"
                  onClick={() => comPdf(aberto, "imprimir", htmlAberto)}
                  disabled={ocupado}
                >
                  <Printer className="size-4" /> Imprimir
                </Button>
                <Button onClick={() => comPdf(aberto, "baixar", htmlAberto)} disabled={ocupado}>
                  <Download className="size-4" /> Baixar PDF
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!editando} onOpenChange={(v) => !v && !ocupado && setEditando(null)}>
        <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar declaração de {editando?.nome}</DialogTitle>
          </DialogHeader>
          <RichEditor disabled={ocupado}
            value={conteudo}
            onChange={setConteudo}
            minHeight={420}
            rotulos={ROTULOS_DECLARACAO}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditando(null)}>
              Cancelar
            </Button>
            <Button onClick={salvarEdicao} disabled={ocupado}>
              {ocupado ? "Salvando…" : "Salvar declaração"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!excluindo} onOpenChange={(v) => !v && setExcluindo(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir declaração de {excluindo?.nome}?</AlertDialogTitle>
            <AlertDialogDescription>
              O documento será removido permanentemente do sistema. Essa ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={excluir}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
