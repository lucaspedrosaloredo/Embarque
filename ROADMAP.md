# Roadmap do Embarque

Etapas em ordem. Cada uma só começa quando a anterior estiver funcionando e testada.

**A meta é chegar rápido na etapa 5.** Ali o sistema já substitui a prancheta de papel —
que é o problema real. Tudo depois disso é melhoria.

Legenda: ⬜ a fazer · 🔄 em andamento · ✅ pronto

---

## Etapa 0 — Provar que o caminho de publicação funciona ✅

**Por que primeiro:** o dono trabalha só pelo navegador. Antes de escrever qualquer regra
de negócio, precisamos ter certeza de que o caminho GitHub → Vercel → banco funciona. Se
tiver algum problema nesse encanamento, é muito melhor descobrir agora, com uma página
vazia, do que depois com o sistema inteiro pronto.

- Remover a estrutura antiga (NestJS) da sessão 1
- Criar o projeto Next.js + TypeScript + Tailwind
- Configurar o Prisma apontando para o Postgres da nuvem
- Fazer as migrações rodarem no build da Vercel
- Publicar uma página simples que mostre "conectado ao banco: sim"

**Como saber que terminou:** o dono abre o endereço da Vercel no celular e vê a página
confirmando que o banco respondeu.

---

## Etapa 1 — Login e os dois perfis ✅

- Tabela `Usuario` com `perfil` (ADM ou MOTORISTA) e senha com hash
- Tela de login
- Criar o primeiro ADM por uma rota protegida por senha de ambiente (`SETUP_TOKEN`),
  já que não existe terminal
- Bloquear todas as páginas para quem não está logado
- ADM e MOTORISTA caem em telas iniciais diferentes

**Como saber que terminou:** dá para entrar com o ADM, sair, e o sistema recusa senha
errada. Quem não está logado não consegue abrir nenhuma página interna.

---

## Etapa 2 — Cadastros básicos ✅

São os dados que a viagem precisa para existir.

- **Veículos**: nome, placa, capacidade
- **Pontos de embarque**: nome do local
- **Usuários**: o ADM cadastra os motoristas

Tudo restrito ao ADM — e restrito **no servidor**, não só escondendo o menu.

**Como saber que terminou:** o ADM cadastra uma jardineira, dois pontos e um motorista. O
motorista consegue entrar com a senha dele e **não** enxerga essas telas.

---

## Etapa 3 — Criar viagens ✅

- Tabela `Viagem`: data e hora de saída, veículo, motorista responsável, situação
  (planejada, em andamento, concluída, cancelada)
- Tela do ADM para criar, editar e cancelar viagens
- Lista das próximas viagens

**Como saber que terminou:** o ADM cria a viagem de amanhã, escolhe a jardineira e o
motorista, e ela aparece na lista.

---

## Etapa 4 — Montar a lista de passageiros ✅

- Tabela `PassageiroViagem`: nome, documento, ponto de embarque, situação de pagamento
- O ADM adiciona, edita e remove passageiros de uma viagem
- Avisar quando o número de passageiros passar da capacidade do veículo

**Como saber que terminou:** o ADM digita 10 passageiros numa viagem, cada um com seu
ponto de embarque, e a lista aparece certinha.

---

## Etapa 5 — Tela do motorista: marcar o embarque 🎯 ✅

**Esta é a versão mínima útil. Aqui o sistema já substitui o papel.**

- O motorista entra e vê **só as viagens dele**
- Abre a viagem do dia e vê a lista, agrupada por ponto de embarque
- Marca "embarcou" com um toque — o sistema grava **quem marcou e a que horas**
- Dá para desmarcar em caso de engano
- Contador de quantos embarcaram de quantos
- Tela desenhada para **celular** primeiro: letra grande, botão grande, funciona com uma mão

**Como saber que terminou:** o motorista abre no celular, marca os passageiros, e o ADM vê
no computador quem embarcou e a que horas — em tempo real.

> A partir daqui a empresa já pode largar a prancheta. Vale usar de verdade numa viagem e
> ouvir o motorista antes de continuar.

---

## Etapa 6 — Cobrança e pagamento ✅

O motorista é quem cobra no embarque, então esta etapa mexe nas duas telas.

- O ADM marca cada passageiro como pago ou pendente ao montar a lista
- Na tela do motorista, quem está devendo aparece **em destaque**, para ele não esquecer
  de cobrar
- O motorista marca "recebi" com um toque, ali no ponto de embarque
- Toda marcação grava **quem marcou e a que horas** — é a prestação de contas do motorista
- Total de pagos e pendentes na viagem, e quanto o motorista recebeu naquela viagem
- O ADM pode corrigir uma marcação errada do motorista

**Como saber que terminou:** o motorista recebe de um passageiro devedor, marca no celular,
e o ADM vê no escritório que aquele passageiro foi pago — com o nome do motorista e o
horário.

> Por que isso não está na etapa 5: a etapa 5 já entrega o fim da prancheta, que é a dor
> maior. Separar a cobrança deixa a etapa 5 menor e mais rápida de colocar em uso. Se na
> prática a cobrança for tão urgente quanto o embarque, dá para juntar as duas.

---

## Etapa 7 — Histórico e consultas ✅

- Viagens já concluídas ficam consultáveis
- Buscar por data, motorista ou veículo
- Ver o histórico de embarque de uma viagem antiga, com os horários

**Como saber que terminou:** o ADM acha uma viagem do mês passado e vê quem embarcou e
quando.

---

## Etapa 8 — Acabamento 🔄

Feito enquanto a publicação na Vercel não acontecia:

- ✅ Imprimir a lista de embarque (plano B se o celular falhar), com quadradinhos
  para marcar à mão e linha para a assinatura do motorista
- ✅ Editar viagem e editar passageiro, para corrigir um nome digitado errado sem
  precisar apagar e cadastrar de novo
- ✅ Cada pessoa troca a própria senha, conferindo a senha atual antes

Ainda a fazer, e de preferência guiado pelo que incomodar no uso real:

- Importar passageiros de uma planilha
- Relatório de passageiros por mês
- Melhorias de visual e usabilidade

---

## Ideias guardadas para o futuro

Coisas que já foram conversadas e **conscientemente deixadas de fora** por enquanto:

- **Cobrança online** (pix ou cartão dentro do sistema) — envolve dinheiro real e muito
  mais cuidado. Só se o negócio pedir.
- **Funcionar sem internet** no embarque — hoje o sinal é bom nos pontos. É bem difícil de
  fazer; só vale se virar um problema real.
- **Passageiro com login próprio** para ver a viagem dele — exigiria um terceiro perfil.
- **Mais de uma unidade / filial** — hoje é uma só.
- **Marcação de poltrona** — hoje o lugar é livre.
