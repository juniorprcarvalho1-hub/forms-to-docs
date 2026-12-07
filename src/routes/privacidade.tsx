import { createFileRoute, Link } from "@tanstack/react-router";
import { PaginaLegal } from "@/components/PaginaLegal";
import { LGPD } from "@/lib/lgpd-config";

export const Route = createFileRoute("/privacidade")({
  head: () => ({
    meta: [
      { title: "Política de Privacidade | Sistema Integrado de Cursos FACESF" },
      { name: "description", content: "Como a FACESF trata dados pessoais no Sistema Integrado de Cursos, conforme a LGPD." },
    ],
  }),
  component: Privacidade,
});

function Privacidade() {
  return (
    <PaginaLegal titulo="Política de Privacidade">
      <p>
        Esta Política explica como o <strong>Sistema Integrado de Cursos FACESF</strong> coleta, usa, compartilha e
        protege dados pessoais, em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018 – LGPD).
      </p>

      <h2>1. Quem é o controlador</h2>
      <p>
        {LGPD.controladora}, CNPJ {LGPD.cnpj}, com sede na {LGPD.endereco}. Telefone: {LGPD.telefone}.
      </p>
      <p>
        <strong>Encarregado pelo tratamento de dados (DPO):</strong>{" "}
        <a href={`mailto:${LGPD.emailEncarregado}`}>{LGPD.emailEncarregado}</a>.
      </p>

      <h2>2. Dados que tratamos</h2>
      <ul>
        <li><strong>Acesso ao sistema:</strong> e-mail e identificador da conta, registros de autorização de acesso e endereço IP (para segurança e bloqueio de acessos indevidos).</li>
        <li><strong>Ofícios de estágio:</strong> nome, CPF, matrícula, curso, instituição e cargo, professor orientador e registro profissional, período, seguradora e apólice, entre outros dados informados nos formulários.</li>
        <li><strong>Declarações de preceptoria e de avaliação:</strong> nome e registro profissional do preceptor ou supervisor, e-mail, instituição, período e carga horária, nomes dos alunos e do estagiário.</li>
        <li><strong>Cadastro de pacientes da clínica-escola:</strong> nome, CPF, e-mail, telefone, data de nascimento, nome do responsável, endereço, curso e situação do atendimento. Esses dados podem se relacionar à saúde e, por isso, recebem proteção reforçada.</li>
        <li><strong>Pedidos de titulares (LGPD):</strong> nome, e-mail, vínculo com a FACESF e o conteúdo do pedido.</li>
      </ul>
      <p>Os formulários de coleta (Google Forms) são de responsabilidade da FACESF e alimentam este sistema automaticamente.</p>

      <h2>3. Para que usamos os dados e em que base legal</h2>
      <ul>
        <li><strong>Gerar, numerar, arquivar e enviar ofícios e declarações</strong> de estágio e de preceptoria: execução das atividades acadêmicas e de ensino da FACESF, cumprimento de obrigações legais e regulatórias e, quando cabível, execução de contrato ou de procedimentos preliminares (LGPD, art. 7º, II, V e IX).</li>
        <li><strong>Gerir pacientes da clínica-escola:</strong> tutela da saúde, em procedimento realizado por profissionais e serviços de saúde, e cumprimento de obrigação legal ou regulatória (LGPD, art. 11, II, "a" e "f"). Quando necessário, usamos o consentimento do titular ou do responsável.</li>
        <li><strong>Segurança do sistema, prevenção a fraudes e controle de acesso:</strong> legítimo interesse e exercício regular de direitos (LGPD, art. 7º, IX e VI).</li>
        <li><strong>Atender seus pedidos como titular:</strong> cumprimento de obrigação legal (LGPD, art. 18).</li>
      </ul>
      <p>Não vendemos dados pessoais e não os usamos para publicidade ou para decisões exclusivamente automatizadas.</p>

      <h2>4. Com quem compartilhamos</h2>
      <p>Compartilhamos dados apenas quando necessário para operar o sistema, com operadores que seguem padrões de segurança adequados:</p>
      <ul>
        <li><strong>Supabase</strong> (banco de dados, autenticação, arquivos e rotinas automáticas);</li>
        <li><strong>Cloudflare</strong> (hospedagem e entrega do site, e domínio);</li>
        <li><strong>Google</strong> (Google Forms e Gmail, usados para coleta dos formulários e envio de e-mails com os documentos);</li>
        <li><strong>Lovable</strong> (plataforma de desenvolvimento e serviço de envio de e-mail do sistema).</li>
      </ul>
      <p>Os documentos são enviados por e-mail ao próprio titular ou à instituição ou profissional a quem se destinam. Também podemos compartilhar dados com autoridades quando a lei exigir.</p>

      <h2>5. Transferência internacional</h2>
      <p>Alguns prestadores acima podem armazenar ou processar dados fora do Brasil. Nesses casos, adotamos as garantias previstas nos arts. 33 e seguintes da LGPD, como cláusulas contratuais e prestadores com padrões reconhecidos de proteção.</p>

      <h2>6. Por quanto tempo guardamos</h2>
      <p>Mantemos os dados pelo tempo necessário para cumprir as finalidades acima e as obrigações legais, regulatórias e acadêmicas (como a guarda de documentos de estágio e de prontuários, conforme normas aplicáveis). Depois disso, os dados são eliminados ou anonimizados, salvo se a lei autorizar a conservação.</p>

      <h2>7. Como protegemos</h2>
      <ul>
        <li>acesso ao painel apenas por contas autorizadas e com controle de permissões;</li>
        <li>comunicação criptografada (HTTPS) e regras de acesso no banco de dados;</li>
        <li>bloqueio de endereços IP suspeitos e separação de dados internos de uso exclusivo do sistema;</li>
        <li>registro e revisão periódica de acessos.</li>
      </ul>
      <p>Nenhum sistema é totalmente imune a incidentes. Se ocorrer um incidente que possa causar risco ou dano relevante, comunicaremos os titulares e a Autoridade Nacional de Proteção de Dados (ANPD), nos termos da LGPD.</p>

      <h2>8. Seus direitos</h2>
      <p>Você pode, a qualquer momento e mediante pedido: confirmar se tratamos seus dados; acessá-los; corrigi-los; pedir anonimização, bloqueio ou eliminação de dados desnecessários ou excessivos; solicitar portabilidade; pedir a eliminação de dados tratados com consentimento; saber com quem os compartilhamos; ser informado sobre a possibilidade de não consentir e suas consequências; revogar o consentimento; e se opor a tratamentos feitos em desacordo com a lei.</p>
      <p>Para exercer seus direitos, use o <Link to="/lgpd">formulário de solicitação</Link> ou escreva para <a href={`mailto:${LGPD.emailEncarregado}`}>{LGPD.emailEncarregado}</a>. Respondemos no prazo legal e podemos pedir informações para confirmar sua identidade. Você também pode apresentar reclamação à ANPD (<a href="https://www.gov.br/anpd" target="_blank" rel="noreferrer">gov.br/anpd</a>).</p>

      <h2>9. Crianças, adolescentes e responsáveis</h2>
      <p>Dados de pacientes menores de idade são tratados no melhor interesse da criança ou do adolescente e com o consentimento específico de pelo menos um dos pais ou do responsável legal, quando essa for a base aplicável.</p>

      <h2>10. Cookies e ferramentas de análise</h2>
      <p>O sistema usa apenas armazenamento essencial do navegador para manter sua sessão de login. <strong>Não utilizamos cookies de publicidade nem ferramentas de análise de comportamento (como Google Analytics)</strong>. Se isso mudar, atualizaremos esta Política e pediremos seu consentimento antes de ativar cookies não essenciais. A página carrega fontes do Google Fonts, o que pode expor seu endereço IP a esse serviço.</p>

      <h2>11. Alterações desta Política</h2>
      <p>Podemos atualizar esta Política para refletir mudanças no sistema ou na lei. A versão vigente fica sempre nesta página, com a data da última atualização.</p>

      <h2>12. Contato</h2>
      <p>Dúvidas sobre privacidade: <a href={`mailto:${LGPD.emailEncarregado}`}>{LGPD.emailEncarregado}</a> · {LGPD.telefone} · {LGPD.endereco}.</p>
    </PaginaLegal>
  );
}
