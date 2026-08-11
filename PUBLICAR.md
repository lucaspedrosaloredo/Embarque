# Como colocar o Embarque no ar

Passo a passo para a primeira publicação. Leva uns 15 minutos e é tudo pelo navegador.

> Os nomes dos botões podem mudar com o tempo. Se algo não bater com o que você está
> vendo, descreva a tela para o Claude que ele te orienta.

---

## Parte 1 — Conta na Vercel

1. Abra `vercel.com` e clique em **Sign Up**.
2. Escolha **Continue with GitHub** — assim ela já nasce ligada ao seu repositório.
3. Autorize o acesso quando o GitHub perguntar.
4. Escolha o plano **Hobby** (gratuito).

## Parte 2 — Banco de dados

5. No painel, abra a aba **Storage**.
6. Clique em **Create Database** e escolha **Neon** (aparece como Postgres).
7. Nome: `embarque-db`. Região: a mais próxima do Brasil (normalmente
   **Washington, D.C. — iad1**).
8. Confirme.

Você **não precisa copiar nada**: a Vercel guarda o endereço do banco e entrega para o
projeto sozinha, na variável `DATABASE_URL`.

## Parte 3 — Publicar o projeto

9. Clique em **Add New → Project**.
10. Encontre **Embarque** na lista e clique em **Import**.
11. Em **Branch**, escolha `claude/embarque-analysis-roadmap-hf5cl3` (é onde o código está).
12. Conecte o banco `embarque-db` ao projeto, se ele já não aparecer conectado.
13. Em **Environment Variables**, cadastre as duas abaixo.

| Nome          | Valor                                                              |
| ------------- | ------------------------------------------------------------------ |
| `AUTH_SECRET` | `MGqkVJXjjJ+tyMCe4U3mgdEgP5IwkH0qpV0NnZrDnAOEwWpLbi/Au/gFKuJ9tU6o` |
| `SETUP_TOKEN` | `UyjozsWhEvvlzKZoqi/gPVuD`                                          |

> Esses valores foram gerados aleatoriamente para você. Como estão escritos aqui neste
> arquivo, **troque os dois** assim que o sistema estiver funcionando — é só gerar outros
> e atualizar na Vercel. O `SETUP_TOKEN` pode até ser apagado depois que seu usuário ADM
> existir.

14. Clique em **Deploy** e espere uns dois minutos.

## Parte 4 — Criar seu usuário

15. Abra o endereço que a Vercel te deu. Você vai cair direto na tela de **Instalação**.
16. Em "Senha de instalação", cole o valor do `SETUP_TOKEN`.
17. Preencha seu nome, seu e-mail e escolha uma senha sua (mínimo 8 caracteres).
18. Clique em **Criar administrador**.

Pronto — você entra direto no painel. A partir daqui a página de instalação some sozinha.

## Parte 5 — Primeiro uso

19. Em **Veículos**, cadastre uma jardineira.
20. Em **Pontos de embarque**, cadastre os locais de parada.
21. Em **Usuários**, cadastre um motorista (anote a senha para passar para ele).
22. Em **Viagens → Nova viagem**, crie uma viagem e adicione alguns passageiros.
23. Abra o mesmo endereço **no celular**, entre com o usuário do motorista e veja a lista
    de embarque.

---

## Dali em diante

Toda vez que o Claude fizer uma alteração, a Vercel republica sozinha em cerca de um
minuto. Você só recarrega a página.

## Dois cuidados para depois

- **Banco de teste separado.** Hoje o endereço de teste (preview) e o de produção usam o
  mesmo banco. Enquanto for só você experimentando, tudo bem. Quando a empresa começar a
  usar de verdade, peça ao Claude para separar — senão um teste pode bagunçar dado real.
- **Troque os segredos** que estão escritos neste arquivo, como explicado na Parte 3.
