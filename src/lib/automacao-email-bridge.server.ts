import {bytesBase64} from "./automacao-bytes.ts";
import {ErroAutomacao} from "./automacao-erros.ts";
import {cursoPsicologia,remetentePreceptoria} from "./email-preceptoria.ts";
export type EnvelopeEmail={tipo?:"declaracoes"|"declaracoes_resposta";curso?:string;corpo_html?:string;job_id:string;to:string;message_id:string;assunto:string;corpo:string;pdf_url:string;pdf_sha256:string};
export type EmailBridgePorts={configurado:boolean;consumir:(ticket:string)=>Promise<EnvelopeEmail|null>;lerPdf:(envelope:EnvelopeEmail)=>Promise<Uint8Array>;autorizar:(ticket:string)=>Promise<boolean>;enviarMime:(raw:string,remetente?:string,psicologia?:boolean)=>Promise<{id:string}>};
const json=(body:unknown,status=200)=>Response.json(body,{status,headers:{"cache-control":"no-store"}});
function validarEnvelope(e:EnvelopeEmail|null):e is EnvelopeEmail{
 if(!e||(e.tipo!==undefined&&e.tipo!=="declaracoes"&&e.tipo!=="declaracoes_resposta")||
  (e.tipo==="declaracoes"&&(typeof e.corpo_html!=="string"||!e.corpo_html.trim()||e.corpo_html.length>30000||typeof e.curso!=="string"||e.curso.length>200))||
  typeof e.job_id!=="string"||!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(e.job_id)||
  typeof e.to!=="string"||e.to.length>254||!/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(e.to)||
  e.message_id!=="<facesf."+e.job_id+"@sintegradocursosfacesf.com.br>"||
  typeof e.assunto!=="string"||!e.assunto.trim()||e.assunto.length>1000||
  typeof e.corpo!=="string"||e.corpo.length>20000||typeof e.pdf_sha256!=="string"||!/^[a-f0-9]{64}$/.test(e.pdf_sha256))return false;
 try{const u=new URL(e.pdf_url),path=decodeURIComponent(u.pathname);return u.origin==="https://auxsyadqijcjngmujagx.supabase.co"&&!u.username&&!u.password&&!u.hash&&path.startsWith("/storage/v1/object/sign/oficios/")&&path.endsWith(".pdf")&&!path.includes("..")&&!!u.searchParams.get("token");}catch{return false;}
}
function base64Utf8(text:string){return bytesBase64(new TextEncoder().encode(text));}
function assuntoMime(text:string){
 const pieces:string[]=[];let part="";
 for(const char of text){if(new TextEncoder().encode(part+char).length>42){pieces.push(part);part=char;}else part+=char;}
 if(part)pieces.push(part);
 return pieces.map(s=>"=?UTF-8?B?"+base64Utf8(s)+"?=").join("\r\n ");
}
function mimeMensagem(e:EnvelopeEmail,bytes:Uint8Array):string{
 const boundary="facesf_"+crypto.randomUUID().replaceAll("-","");
 const alternative=boundary+"_alt";
 const preceptoria=e.tipo==="declaracoes";
 const texto=(tipo:"plain"|"html",conteudo:string)=>[
  'Content-Type: text/'+tipo+'; charset="UTF-8"',
  "Content-Transfer-Encoding: base64","",base64Utf8(conteudo).replace(/(.{76})/g,"$1\r\n"),"",
 ];
 const corpo=preceptoria?[
  'Content-Type: multipart/alternative; boundary="'+alternative+'"',"",
  "--"+alternative,...texto("plain",e.corpo),
  "--"+alternative,...texto("html",e.corpo_html!),"--"+alternative+"--","",
 ]:texto("plain",e.corpo);
 const mime=[
  ...(preceptoria?(r=>["From: "+assuntoMime(r.nome)+" <"+r.email+">"])(remetentePreceptoria(e.curso)):[]),
  "To: "+e.to,"Message-ID: "+e.message_id,"Subject: "+assuntoMime(e.assunto),"MIME-Version: 1.0",
  'Content-Type: multipart/mixed; boundary="'+boundary+'"',"","--"+boundary,...corpo,
  "--"+boundary,"Content-Type: application/pdf","Content-Transfer-Encoding: base64",
  'Content-Disposition: attachment; filename="'+(preceptoria?"declaracao-preceptoria.pdf":"declaracao-avaliacao.pdf")+'"',
  "",bytesBase64(bytes).replace(/(.{76})/g,"$1\r\n"),"","--"+boundary+"--","",
 ].join("\r\n");
 return base64Utf8(mime).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
}
export async function handleEmailBridge(request:Request,ports:EmailBridgePorts):Promise<Response>{
 if(request.method!=="POST")return json({codigo:"metodo_invalido",incerto:false},405);
 if(!request.headers.get("content-type")?.includes("application/json"))return json({codigo:"formato_invalido",incerto:false},415);
 let ticket:string;
 try{
  const reader=request.body?.getReader();if(!reader)return json({codigo:"ticket_invalido",incerto:false},400);
  let body="",size=0;const decoder=new TextDecoder();
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>4096){await reader.cancel();return json({codigo:"ticket_invalido",incerto:false},413);}body+=decoder.decode(value,{stream:true});}
  body+=decoder.decode();const p=JSON.parse(body);
  if(!p||typeof p!=="object"||Array.isArray(p)||Object.keys(p).length!==1||typeof p.ticket!=="string"||!/^[a-f0-9]{64}$/.test(p.ticket))return json({codigo:"ticket_invalido",incerto:false},400);
  ticket=p.ticket;
 }catch{return json({codigo:"ticket_invalido",incerto:false},400);}
 if(!ports.configurado)return json({codigo:"gmail_ausente",incerto:false},503);
 let sending=false;
 try{
  const envelope=await ports.consumir(ticket);
  if(!validarEnvelope(envelope))return json({codigo:"ticket_invalido",incerto:false},401);
  let bytes:Uint8Array;try{bytes=await ports.lerPdf(envelope);}catch{throw new ErroAutomacao("storage_indisponivel");}
  // O worker valida o A4 antes de arquivar e novamente antes de emitir a autorização.
  // O hash abaixo vincula o anexo ao mesmo arquivo validado pelo worker.
  if(bytes.length<8||bytes.length>8000000||new TextDecoder().decode(bytes.subarray(0,5))!=="%PDF-")throw new ErroAutomacao("pdf_invalido");
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new Uint8Array(bytes).buffer)),b=>b.toString(16).padStart(2,"0")).join("");
  if(hash!==envelope.pdf_sha256)throw new ErroAutomacao("pdf_invalido");
  const raw=mimeMensagem(envelope,bytes);
  if(!await ports.autorizar(ticket))return json({codigo:"ticket_invalido",incerto:false},401);
  const sender=envelope.tipo==="declaracoes"?remetentePreceptoria(envelope.curso):undefined;
  const psicologia=envelope.tipo==="declaracoes"&&cursoPsicologia(envelope.curso);
  sending=true;const receipt=await ports.enviarMime(raw,sender&&!psicologia?sender.email:undefined,psicologia);
  if(!receipt||typeof receipt.id!=="string"||!/^[A-Za-z0-9_-]{1,256}$/.test(receipt.id))throw new ErroAutomacao("gmail_indisponivel",true);
  return json({id:receipt.id});
 }catch(error){
  const codigo=error instanceof ErroAutomacao?error.codigo:sending?"gmail_indisponivel":"storage_indisponivel";
  const incerto=error instanceof ErroAutomacao?error.incerto:sending;
  return json({codigo,incerto},codigo==="pdf_invalido"||codigo==="pdf_layout"?422:503);
 }
}
