function normalizarChave(valor: string) {
  return valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
}
function valorComoTexto(valor: unknown): string {
  if (Array.isArray(valor)) return valor.map(valorComoTexto).filter(Boolean).join(", ");
  if (valor instanceof Date && !Number.isNaN(valor.getTime())) return String(valor.getDate()).padStart(2,"0")+"/"+String(valor.getMonth()+1).padStart(2,"0")+"/"+valor.getFullYear();
  if (valor && typeof valor === "object") {
    const data=valor as Record<string,unknown>;
    if(data["year"]!==undefined&&data["month"]!==undefined&&data["day"]!==undefined)return String(data["day"]).padStart(2,"0")+"/"+String(data["month"]).padStart(2,"0")+"/"+String(data["year"]);
    for(const chave of ["value","resposta","answer","response"])if(data[chave]!==undefined)return valorComoTexto(data[chave]);
    return "";
  }
  return valor===null||valor===undefined?"":String(valor).trim();
}
function respostasPlanilhas(payload:Record<string,unknown>){
 const wrappers=new Set(["answers","respostas","namedvalues","responses","respostasformulario","dados"]);
 const entradas:Array<readonly[string,string]>=[];
 function visitar(objeto:Record<string,unknown>){
  for(const[chave,valor]of Object.entries(objeto)){
   const normalizada=normalizarChave(chave);
   if(wrappers.has(normalizada)&&valor!==null&&typeof valor==="object"&&!Array.isArray(valor)){visitar(valor as Record<string,unknown>);continue;}
   const texto=valorComoTexto(valor);if(texto)entradas.push([normalizada,texto]);
  }
 }
 visitar(payload);return entradas;
}
function respostaPorRotulo(payload:Record<string,unknown>,rotulos:string[]){
 const respostas=respostasPlanilhas(payload),normalizados=rotulos.map(normalizarChave);
 for(const rotulo of normalizados){const exata=respostas.find(([chave])=>chave===rotulo);if(exata)return exata[1];}
 for(const rotulo of normalizados.filter(item=>item.length>=8)){const aproximada=respostas.find(([chave])=>chave.includes(rotulo));if(aproximada)return aproximada[1];}
 return "";
}
function respostaPorTipoDeData(payload:Record<string,unknown>,tipo:"inicio"|"fim"){
 const contexto=/(estagio|periodo|atividade|pratica)/;
 const respostas=respostasPlanilhas(payload);
 const achou=respostas.find(([chave])=>{
  if(!contexto.test(chave))return false;
  return tipo==="inicio"
   ? /(inicio|inico|inicial|comeco|comecou)/.test(chave)
   : /(fim|termino|final|encerramento)/.test(chave);
 });
 return achou?.[1]??"";
}
function formatarDataFormulario(valor:string){
 const texto=valor.trim(),br=texto.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
 if(br)return (br[1]??"").padStart(2,"0")+"/"+(br[2]??"").padStart(2,"0")+"/"+br[3];
 const iso=texto.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|T)/);
 if(iso)return iso[3]+"/"+iso[2]+"/"+iso[1];
 const data=new Date(texto);
 if(!Number.isNaN(data.getTime()))return String(data.getDate()).padStart(2,"0")+"/"+String(data.getMonth()+1).padStart(2,"0")+"/"+data.getFullYear();
 return texto;
}
export function extrairCamposDeclaracao(payload:Record<string,unknown>){
 const registro=respostaPorRotulo(payload,["numeroderegistronoconselho","numeroderegistroconselho","numeroderegistroprofissional","numeroderegistrodoconselho","numerodoregistrodoconselho","numerodeinscricaonoconselho","registroprofissional","registrodoconselho","registroconselho","registronoconselho","registrocoren","registrocrefito","registrocrn","registrocrp","registro","numerodocoren","numerodocrefito","numerodocrn","numerodocrp","coren","crefito","crn","crp"]);
 const inicio=respostaPorRotulo(payload,["datadeiniciodoestagio","datainiciodoestagio","datadeinicioestagio","datadeiniciodeestagio","datainiciodeestagio","iniciodeestagio","inicodoestagio","datainicialdoestagio","datainicialdeestagio","iniciodoestagio","dataqueiniciouestagio","periodoinicioestagio","datadeinicio","datainicio","inicioestagio","periodoinicio","inicio"])||respostaPorTipoDeData(payload,"inicio");
 const fim=respostaPorRotulo(payload,["datadeterminadoestagio","dataterminodoestagio","dataterminoestagio","datadeterminodeestagio","dataterminodeestagio","datadefimdeestagio","datafimdeestagio","fimdeestagio","terminodeestagio","datafinaldeestagio","terminodoestagio","datafinaldoestagio","datadefimdoestagio","datafimdoestagio","datadetermino","datatermino","datadefim","datafim","terminoestagio","finaldoestagio","periodofim","termino","fim"])||respostaPorTipoDeData(payload,"fim");
 return{coren:registro,data_inicio:inicio?formatarDataFormulario(inicio):"",data_fim:fim?formatarDataFormulario(fim):""};
}