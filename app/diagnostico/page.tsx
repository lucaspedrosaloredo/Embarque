import { prisma } from '@/lib/prisma';

// Sem cache: queremos o estado real do banco a cada visita, não uma resposta
// guardada de antes.
export const dynamic = 'force-dynamic';

type Diagnostico = {
  bancoRespondeu: boolean;
  tabelasCriadas: boolean;
  totalUsuarios: number | null;
  erro: string | null;
};

async function verificarBanco(): Promise<Diagnostico> {
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch (erro) {
    return {
      bancoRespondeu: false,
      tabelasCriadas: false,
      totalUsuarios: null,
      erro: erro instanceof Error ? erro.message : 'Erro desconhecido',
    };
  }

  // O banco respondeu. Falta saber se as migrações rodaram e criaram as tabelas.
  try {
    const totalUsuarios = await prisma.usuario.count();
    return { bancoRespondeu: true, tabelasCriadas: true, totalUsuarios, erro: null };
  } catch (erro) {
    return {
      bancoRespondeu: true,
      tabelasCriadas: false,
      totalUsuarios: null,
      erro: erro instanceof Error ? erro.message : 'Erro desconhecido',
    };
  }
}

function Item({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <span
        aria-hidden
        className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
          ok ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
        }`}
      >
        {ok ? '✓' : '✕'}
      </span>
      <span>{children}</span>
    </li>
  );
}

export default async function Home() {
  const diagnostico = await verificarBanco();
  const tudoCerto = diagnostico.bancoRespondeu && diagnostico.tabelasCriadas;

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-8 p-6">
      <header>
        <h1 className="text-3xl font-bold">Embarque</h1>
        <p className="mt-1 text-gray-600">
          Controle de embarque de passageiros em jardineiras.
        </p>
      </header>

      <section className="rounded-xl border border-gray-200 p-5">
        <h2 className="mb-4 font-semibold">Diagnóstico da instalação</h2>

        <ul className="flex flex-col gap-3 text-sm">
          <Item ok={diagnostico.bancoRespondeu}>
            Conexão com o banco de dados
            {diagnostico.bancoRespondeu ? ' funcionando' : ' falhou'}
          </Item>
          <Item ok={diagnostico.tabelasCriadas}>
            Tabelas criadas pelas migrações
            {diagnostico.tabelasCriadas ? ' — tudo certo' : ' — ainda não rodaram'}
          </Item>
        </ul>

        {diagnostico.erro && (
          <p className="mt-4 rounded-lg bg-red-50 p-3 font-mono text-xs text-red-800">
            {diagnostico.erro}
          </p>
        )}

        {tudoCerto && (
          <p className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-900">
            Fundação pronta. Usuários cadastrados no momento:{' '}
            <strong>{diagnostico.totalUsuarios}</strong>.
          </p>
        )}
      </section>

      <footer className="text-sm text-gray-500">
        Etapa 0 do roadmap: provar que o caminho GitHub → Vercel → banco funciona.
      </footer>
    </main>
  );
}
