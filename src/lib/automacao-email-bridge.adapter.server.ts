import {handleEmailBridge,type EnvelopeEmail} from "./automacao-email-bridge.server";
import {SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY} from "./supabase-config";
import {ErroAutomacao} from "./automacao-erros";
import {enviarMimeGmailPsicologia,gmailPsicologiaConfigurado,GmailPsicologiaError} from "./gmail-psicologia.server";
type BridgeRuntime={lovableKey?:string|undefined;gmailKey?:string|undefined;request?:(url:string,init?:RequestInit)=>Promise<Response>};
export async function executarBridgeEmail(request:Request,runtime:BridgeRuntime={lovableKey:process.env["LOVABLE_API_KEY"],gmailKey:process.env["GOOGLE_MAIL_API_KEY"]}):Promise<Response>{
 const {lovableKey,gmailKey}=runtime,requester=runtime.request??fetch;
 let upstreamStatus="not_called";
 async function worker(ticket:string,etapa:"envelope"|"enviar"){
  upstreamStatus="network_error";
  const response=await requester(SUPABASE_URL+"/functions/v1/documentos-worker/email",{method:"POST",redirect:"manual",signal:AbortSignal.timeout(15000),headers:{"content-type":"application/json",apikey:SUPABASE_PUBLISHABLE_KEY},body:JSON.stringify({ticket,etapa})});
  upstreamStatus=String(response.status);
  if(response.status===401)return null;
  if(!response.ok)throw new ErroAutomacao("storage_indisponivel");
  return response.json();
 }
 const resultado=await handleEmailBridge(request,{
  configurado:!!(lovableKey&&gmailKey)||gmailPsicologiaConfigurado(),
  consumir:async ticket=>(await worker(ticket,"envelope")) as EnvelopeEmail|null,
  autorizar:async ticket=>!!(await worker(ticket,"enviar"))?.autorizado,
  lerPdf:async e=>{
   const response=await requester(e.pdf_url,{redirect:"manual",signal:AbortSignal.timeout(15000)});
   if(!response.ok||Number(response.headers.get("content-length")??0)>8000000)throw new ErroAutomacao("storage_indisponivel");
   const reader=response.body?.getReader();if(!reader)throw new ErroAutomacao("storage_indisponivel");
   const chunks:Uint8Array[]=[];let size=0;while(true){const{done,value}=await reader.read();if(done)break;size+=value.length;if(size>8000000){await reader.cancel();throw new ErroAutomacao("pdf_invalido");}chunks.push(value);}
   const bytes=new Uint8Array(size);let offset=0;for(const part of chunks){bytes.set(part,offset);offset+=part.length;}return bytes;
  },
  enviarMime:async (raw,remetente,psicologia)=>{
   if(psicologia){
    try{return await enviarMimeGmailPsicologia(raw,requester);}catch(error){
     if(error instanceof GmailPsicologiaError)throw new ErroAutomacao(error.codigo,error.incerto);
     throw new ErroAutomacao("gmail_indisponivel",true);
    }
   }
   if(!lovableKey||!gmailKey)throw new ErroAutomacao("gmail_ausente");
   const conta=remetente?encodeURIComponent(remetente):"me";
   let response:Response;
   try{response=await requester("https://connector-gateway.lovable.dev/google_mail/gmail/v1/users/"+conta+"/messages/send",{method:"POST",redirect:"manual",signal:AbortSignal.timeout(30000),headers:{Authorization:"Bearer "+lovableKey,"X-Connection-Api-Key":gmailKey!,"content-type":"application/json"},body:JSON.stringify({raw})});}catch{throw new ErroAutomacao("gmail_indisponivel",true);}
   if(!response.ok)throw new ErroAutomacao([401,403].includes(response.status)?"gmail_ausente":"gmail_recusado",response.status>=500||response.status===408);
   try{return await response.json();}catch{throw new ErroAutomacao("gmail_indisponivel",true);}
  },
 });
 resultado.headers.set("x-facesf-upstream-status",upstreamStatus);
 return resultado;
}
