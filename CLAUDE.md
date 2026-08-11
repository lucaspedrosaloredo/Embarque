# Embarque

Instruções para o Claude nas próximas sessões deste projeto. Leia este arquivo antes de
começar qualquer trabalho.

---

## 1. O que é o projeto

Sistema para controlar o **embarque de passageiros em jardineiras** de uma empresa de
turismo.

Hoje o controle é feito **em papel, numa prancheta**: alguém imprime a lista de passageiros
e vai riscando quem embarcou. O sistema substitui essa prancheta.

**O fluxo central, que justifica o projeto inteiro:**

1. O ADM cadastra a viagem (data, hora, veículo, motorista).
2. O ADM digita os passageiros dessa viagem.
3. No dia, o motorista abre a viagem **no celular** e marca quem embarcou.
4. O sistema guarda **a hora exata** de cada marcação.

### Decisões de escopo já tomadas com o cliente

| Assunto              | Decisão                                                               |
| -------------------- | --------------------------------------------------------------------- |
| Unidades / filiais   | **Uma só.** Nenhuma tela pergunta "de qual unidade".                  |
| Pagamento            | Apenas marcar **pago / pendente** à mão. Sem cobrança online.         |
| Quem cobra           | **O motorista.** Ele recebe no embarque e marca "pago" no celular.    |
| Poltrona / assento   | **Não existe.** Lugar é livre.                                        |
| Ponto de embarque    | **Existe.** A jardineira para em vários pontos para pegar gente.      |
| Passageiro faz login | **Não.** Passageiro é só um nome na lista, não é usuário do sistema.  |
| Funcionar sem sinal  | **Não é necessário.** A internet funciona bem nos pontos de embarque. |
| Importar planilha    | Fora do escopo inicial. Pode virar melhoria depois.                   |

### Pontos ainda a confirmar

- **A viagem tem nome ou destino?** O cliente não marcou essa opção, então assumimos que a
  jardineira faz sempre o mesmo trajeto e que `data + hora + veículo` já identificam a
  viagem. Existe um campo de observação livre caso ele mude de ideia.
- **A forma de pagamento importa?** Hoje o motorista só marca "recebi". Se depois o
  escritório precisar separar dinheiro de pix, é só acrescentar um campo — o registro de
  quem recebeu e quando já vai existir.

---

## 2. Quem usa o sistema

São **dois perfis**, e só dois. Não invente perfis novos sem o cliente pedir.

### ADM

O dono ou quem trabalha no escritório. **Faz tudo.**

- Cadastra e edita usuários (inclusive motoristas), veículos e pontos de embarque
- Cria, edita e cancela viagens
- Digita e remove passageiros da lista de uma viagem
- Marca pagamento como pago ou pendente, e pode **corrigir** o que o motorista marcou
- Vê todas as viagens, de todos os motoristas, e todo o histórico

### MOTORISTA

Quem está dirigindo no dia. Usa **pelo celular**, em pé, no ponto de embarque.

- Vê **apenas as viagens em que ele é o motorista responsável**
- Abre a lista de passageiros dessa viagem
- Marca "embarcou" e desmarca em caso de erro
- **É o responsável pela cobrança**: vê quem está devendo e marca "pago" quando recebe o
  dinheiro no embarque
- **Não pode**: criar ou editar viagens, mexer em veículos, mexer em usuários, nem ver
  viagens de outros motoristas

Toda marcação de embarque ou de pagamento grava **quem marcou e a que horas**. Isso não é
vigilância: é a prestação de contas do motorista com o escritório, e protege ele em caso de
dúvida sobre um valor recebido.

### A regra de ouro das permissões

> Esconder um botão na tela **não é** controle de acesso. É só conveniência visual.

Toda regra de permissão precisa existir **nos dois lugares**:

1. **No servidor** — é a checagem que vale. Toda função que grava ou lê dado sensível
   confere quem é o usuário logado antes de fazer qualquer coisa. Se o motorista pedir uma
   viagem que não é dele, o servidor recusa, mesmo que ele altere o endereço no navegador.
2. **Na tela** — esconde ou desabilita o que a pessoa não pode fazer, para ela não clicar
   em algo que vai dar erro.

Se você só fizer o item 2, o sistema está inseguro.

---

## 3. Stack

| Peça           | Tecnologia                        | Motivo da escolha                                              |
| -------------- | --------------------------------- | -------------------------------------------------------------- |
| Aplicação      | Next.js (App Router) + TypeScript | Tela e servidor no mesmo projeto: um deploy, uma linguagem     |
| Hospedagem     | Vercel                            | Publica sozinha a cada push no GitHub, sem terminal            |
| Banco          | PostgreSQL gerenciado (Neon)      | Criado e administrado pelo navegador                           |
| Acesso a dados | Prisma                            | Schema legível; ensina modelagem de dados                      |
| Login          | Cookie de sessão assinado (jose)  | Poucas linhas, sem depender de biblioteca em versão beta       |
| Estilo         | Tailwind CSS                      | Estilo direto no HTML, fácil de deixar responsivo para celular |

### Restrição inegociável do ambiente

**O dono do projeto trabalha exclusivamente pelo Claude Code na web. Ele não roda comandos
no terminal, nunca.**

Consequências práticas, que valem para toda decisão futura:

- As migrações do banco rodam **durante o build na Vercel** (`prisma migrate deploy` no
  comando de build), não na máquina de ninguém.
- Nada que só funcione rodando um comando local pode virar parte do fluxo normal.
- Se for preciso rodar algo uma vez só (ex.: criar o primeiro usuário ADM), isso vira uma
  página ou rota protegida por senha de ambiente — não um script de terminal.
- Quem roda comandos para verificar o trabalho é **o Claude**, dentro da sessão.

---

## 4. Como rodar o projeto

### O fluxo real do dono (pelo navegador)

1. Pede a alteração ao Claude nesta sessão.
2. O Claude escreve o código e faz commit na branch.
3. A Vercel detecta o push e publica sozinha.
4. Ele abre o endereço da Vercel no navegador (ou no celular) e testa.

Cada branch ganha um endereço de teste próprio na Vercel (_preview_), separado do
endereço de produção. Dá para testar sem quebrar o que está no ar.

### Comandos locais (para o Claude usar na verificação)

```bash
pnpm install              # instala as dependências
pnpm dev                  # sobe o site em http://localhost:3000
pnpm build                # compila; é o que a Vercel roda ao publicar
pnpm lint                 # procura erros de estilo e código
pnpm test                 # roda os testes automáticos
pnpm prisma migrate dev   # cria/atualiza as tabelas no banco de desenvolvimento
pnpm prisma studio        # abre uma tela para olhar os dados
```

### Variáveis de ambiente

Ficam no painel da Vercel (Settings → Environment Variables). Nunca no código, nunca
commitadas.

| Nome           | Para que serve                                     |
| -------------- | -------------------------------------------------- |
| `DATABASE_URL` | Endereço do banco Postgres                         |
| `AUTH_SECRET`  | Chave que assina a sessão de login                 |
| `SETUP_TOKEN`  | Senha temporária para criar o primeiro usuário ADM |

---

## 5. Convenções que o Claude deve seguir

### Sobre como conversar

- **Explique em português simples.** O dono é iniciante em programação e quer aprender
  fazendo. Prefira uma frase clara a um termo técnico correto e opaco.
- **Diga o que cada comando faz antes de rodar**, e o que ele vai mudar.
- **Explique o porquê das decisões**, não só o quê. Quando houver mais de um caminho,
  diga qual você escolheu e o que descartou.
- **Não esconda problemas.** Se algo não foi testado, se um teste falhou, ou se você fez
  uma suposição, diga com todas as letras.

### Sobre o código

- **Nomes de domínio em português**: `Viagem`, `Passageiro`, `Veiculo`, `PontoEmbarque`,
  `embarcou`, `embarcadoEm`. Termos técnicos ficam em inglês (`build`, `commit`, `deploy`).
  Isso deixa o código legível para quem está aprendendo.
- **Comentários em português**, e só onde explicam o _porquê_. Código óbvio não precisa de
  comentário.
- **Prefira o simples.** Este projeto tem dois perfis e cinco tabelas. Não traga padrões de
  sistema grande (camadas extras, abstrações "para o futuro") sem necessidade real e
  presente.
- **Toda permissão é checada no servidor.** Ver a seção 2.
- **Nada de segredo no código.** Senhas e chaves só em variáveis de ambiente.
- **Senha nunca é guardada em texto puro** — sempre com hash.

### Sobre o processo

- **Uma etapa do ROADMAP.md por vez.** Terminar e conferir antes de puxar a próxima.
- **Verifique antes de dizer que funciona.** Rode `pnpm build`, `pnpm lint` e os testes.
  Se der para testar o comportamento de verdade, teste.
- **Commits em português**, com mensagem explicando o que muda e por quê.
- **Atualize o ROADMAP.md** marcando a etapa concluída.
- **Peça confirmação antes de mudanças grandes** de rumo (trocar stack, refazer o modelo de
  dados, apagar código já funcionando).

---

## 6. Histórico de decisões

**Sessão 1** — Foi criada uma estrutura com backend NestJS separado, banco PostgreSQL local
via Docker e um sistema completo de papéis e permissões em tabelas. Esse trabalho está no
commit `f1a7175`.

**Sessão 2** — Descoberto que o dono trabalha **apenas pelo navegador**, e que existem
**apenas dois perfis**. A estrutura anterior foi descartada por dois motivos:

1. Um backend NestJS separado precisa de servidor tradicional e de comandos no terminal
   para as migrações — incompatível com o requisito de trabalhar só pelo navegador.
2. Tabelas de papéis e permissões são desnecessárias para dois perfis fixos; um campo
   `perfil` no usuário resolve, e é muito mais simples de entender.

O que se aproveitou daquela sessão: o entendimento do domínio e a regra de validar
permissão no servidor **e** na tela.

**Sessão 3** — Construídas as etapas 0 a 7. Três decisões técnicas tomadas durante o
trabalho, que fogem do que estava escrito antes:

1. **Login sem Auth.js.** O plano previa Auth.js, mas a versão compatível com o Next.js 16
   ainda está em beta. Como o login aqui é simples (e-mail e senha, dois perfis), foi feito
   à mão: senha com bcrypt e sessão num cookie assinado com a biblioteca `jose`. São ~60
   linhas em `lib/sessao.ts`, sem risco de uma dependência beta quebrar o sistema.
2. **Next.js 16 renomeou `middleware` para `proxy`.** Por isso o arquivo na raiz se chama
   `proxy.ts`. Ele só confere se existe cookie; a autorização de verdade está em
   `lib/autorizacao.ts`.
3. **Prisma 7 exige um adaptador de banco.** A URL não fica mais no `schema.prisma`, e sim
   no `prisma.config.ts`; o client é criado com `PrismaPg`. O client gerado vai para
   `generated/`, que não é versionado — ele é regerado a cada instalação e build.

Valor em dinheiro é guardado em **centavos, como número inteiro** (`valorCentavos`), para
evitar erro de arredondamento e problemas ao mandar o valor da tela para o servidor.
