import { createFileRoute, Link } from "@tanstack/react-router";
import { PaginaLegal } from "@/components/PaginaLegal";
import { LGPD } from "@/lib/lgpd-config";

export const Route = createFileRoute("/termos")({
  head: () => ({
    meta: [
      { title: "Termos de Uso | Sistema Integrado de Cursos FACESF" },
      { name: "description", content: "Regras de uso do Sistema Integrado de Cursos FACESF." },
    ],
  }),
  component: Termos,
});

function Termos() {
  return (
    <PaginaLegal titulo="Termos de Uso">
      <p>
        Ao acessar o <strong>Sistema Integrado de Cursos FACESF</strong>, você concorda com estes Termos. Se não
        concordar, não utilize o sistema.
      </p>

      <h2>1. O que é o sistema</h2>
      <p>
        Ferramenta institucional da {LGPD.controladora} para gerar, numerar, arquivar e enviar ofícios de estágio,
        declarações de preceptoria e declarações de avaliação, e para apoiar a gestão acadêmica e da clínica-escola.
      </p>

      <h2>2. Quem pode usar</h2>
      <p>O acesso é restrito a pessoas autorizadas pela FACESF (coordenações, equipes e colaboradores). A conta é pessoal e intransferível.</p>

      <h2>3. Responsabilidades do usuário</h2>
      <ul>
        <li>manter a senha em sigilo e avisar a FACESF imediatamente em caso de uso indevido;</li>
        <li>usar o sistema apenas para as finalidades institucionais, respeitando a LGPD e o sigilo profissional;</li>
        <li>conferir os dados e o conteúdo dos documentos antes de assiná-los, enviá-los ou usá-los oficialmente;</li>
        <li>não tentar burlar controles de acesso, extrair dados em massa, interferir no funcionamento ou testar a segurança sem autorização;</li>
        <li>não inserir dados falsos, de terceiros sem fundamento legítimo, nem conteúdo ilícito ou ofensivo.</li>
      </ul>

      <h2>4. Documentos gerados</h2>
      <p>Os documentos são produzidos a partir de modelos e de dados informados em formulários. A FACESF e o usuário devem revisar as informações antes de usá-las. Documentos já gerados não são alterados automaticamente quando os modelos mudam.</p>

      <h2>5. Dados pessoais</h2>
      <p>O tratamento de dados segue a <Link to="/privacidade">Política de Privacidade</Link>. Titulares podem exercer seus direitos pelo <Link to="/lgpd">formulário LGPD</Link>.</p>

      <h2>6. Propriedade intelectual</h2>
      <p>Marcas, logotipos, modelos de documentos, textos e o código do sistema pertencem à FACESF ou a seus licenciantes. É proibido copiar ou distribuir esse material fora das finalidades institucionais.</p>

      <h2>7. Disponibilidade</h2>
      <p>Buscamos manter o sistema disponível, mas ele pode ficar indisponível por manutenção, falhas de terceiros (como serviços de e-mail e hospedagem) ou casos fora do nosso controle. Prazos de envio automático podem variar.</p>

      <h2>8. Suspensão de acesso</h2>
      <p>A FACESF pode suspender ou encerrar o acesso de quem violar estes Termos, a lei ou a segurança do sistema, inclusive bloqueando endereços IP.</p>

      <h2>9. Limitação de responsabilidade</h2>
      <p>Na medida permitida pela lei, a FACESF não responde por danos decorrentes de dados incorretos informados pelos usuários, do uso indevido de credenciais ou de falhas de serviços de terceiros, sem prejuízo dos direitos previstos em lei.</p>

      <h2>10. Alterações</h2>
      <p>Podemos atualizar estes Termos. A versão vigente fica nesta página, com a data da última atualização. O uso contínuo após a atualização indica concordância.</p>

      <h2>11. Lei aplicável e foro</h2>
      <p>Estes Termos seguem a legislação brasileira. Fica eleito o foro da comarca de sede da FACESF (Belém do São Francisco/PE), salvo regra legal em contrário.</p>

      <h2>12. Contato</h2>
      <p>{LGPD.telefone} · <a href={`mailto:${LGPD.emailEncarregado}`}>{LGPD.emailEncarregado}</a></p>
    </PaginaLegal>
  );
}
