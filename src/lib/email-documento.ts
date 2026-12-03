export type ReferenciaEmail={tipoDocumento:"declaracoes"|"declaracoes_resposta";registroId:string;automatico:boolean};
export function validarReferenciaEmail(input:unknown):ReferenciaEmail{
 if(!input||typeof input!=="object"||Array.isArray(input))throw new Error("Recarregue o sistema antes de enviar o documento.");
 const p=input as Record<string,unknown>,tipo=p["tipoDocumento"],id=p["registroId"],automatico=p["automatico"];
 if((tipo!=="declaracoes"&&tipo!=="declaracoes_resposta")||typeof id!=="string"||
    !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id)||typeof automatico!=="boolean")
  throw new Error("Recarregue o sistema antes de enviar o documento.");
 return{tipoDocumento:tipo,registroId:id,automatico};
}
export type DocumentoAutorizado={origem:string;curso?:string|null};
export async function enviarDocumentoAutorizado<T>(input:unknown,deps:{carregar:(tipo:ReferenciaEmail["tipoDocumento"],id:string)=>Promise<DocumentoAutorizado|null>;enviar:(documento:DocumentoAutorizado)=>Promise<T>}):Promise<T>{
 const ref=validarReferenciaEmail(input);
 if(ref.tipoDocumento==="declaracoes_resposta")throw new Error("Recarregue a página e solicite o envio no andamento do documento.");
 if(ref.automatico)throw new Error("O envio automático é processado pela fila do servidor. Recarregue a página.");
 let documento:DocumentoAutorizado|null;
 try{documento=await deps.carregar(ref.tipoDocumento,ref.registroId);}catch{throw new Error("Não foi possível verificar o documento para envio.");}
 if(!documento)throw new Error("Documento não encontrado ou sem permissão.");
 if(ref.automatico&&documento.origem==="lovable_migracao")throw new Error("Este documento histórico só pode ser enviado por uma ação manual.");
 return deps.enviar(documento);
}
