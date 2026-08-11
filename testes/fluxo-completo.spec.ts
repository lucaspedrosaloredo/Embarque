import { expect, test, type Page } from '@playwright/test';

/**
 * Percorre o caminho real do sistema, de ponta a ponta:
 *
 *   instalação → cadastros → viagem → passageiros → embarque → cobrança
 *
 * Roda contra um banco de dados vazio.
 */

const ADM = { nome: 'Dona Maria', email: 'maria@embarque.test', senha: 'Senha@123456' };
const MOTORISTA = { nome: 'Seu João', email: 'joao@embarque.test', senha: 'Senha@123456' };

/** Preenche e envia o login, sem julgar o resultado. */
async function tentarEntrar(page: Page, email: string, senha: string) {
  await page.goto('/login');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill(senha);
  await page.getByRole('button', { name: 'Entrar' }).click();
}

/**
 * Entra e espera a sessão existir de verdade. Sem esperar, o teste seguiria
 * para a próxima página antes de o cookie ser gravado e cairia no login.
 */
async function entrar(page: Page, email: string, senha: string) {
  await tentarEntrar(page, email, senha);
  await page.waitForURL((url) => !url.pathname.startsWith('/login'));
}

test.describe.configure({ mode: 'serial' });

test('instala o primeiro administrador', async ({ page }) => {
  await page.goto('/');

  // Sem ninguém cadastrado, o sistema leva direto para a instalação.
  await expect(page).toHaveURL(/\/instalacao/);

  await page.getByLabel('Senha de instalação').fill(process.env.SETUP_TOKEN ?? 'setup-local-123');
  await page.getByLabel('Seu nome').fill(ADM.nome);
  await page.getByLabel('Seu e-mail').fill(ADM.email);
  await page.getByLabel('Sua senha').fill(ADM.senha);
  await page.getByRole('button', { name: 'Criar administrador' }).click();

  await expect(page).toHaveURL(/\/painel/);
  await expect(page.getByRole('heading', { name: /Olá, Dona/ })).toBeVisible();
});

test('recusa a instalação depois que já existe um ADM', async ({ page }) => {
  await page.goto('/instalacao');
  await expect(page).toHaveURL(/\/login/);
});

test('recusa senha errada sem dizer se o e-mail existe', async ({ page }) => {
  await tentarEntrar(page, ADM.email, 'senha-errada-123');
  await expect(page.getByText('E-mail ou senha incorretos.')).toBeVisible();

  await tentarEntrar(page, 'ninguem@embarque.test', 'senha-errada-123');
  await expect(page.getByText('E-mail ou senha incorretos.')).toBeVisible();
});

test('o ADM cadastra veículo, ponto e motorista', async ({ page }) => {
  await entrar(page, ADM.email, ADM.senha);

  await page.goto('/veiculos');
  await page.getByLabel('Nome').fill('Jardineira 1');
  await page.getByLabel('Placa').fill('ABC1D23');
  await page.getByLabel('Capacidade (lugares)').fill('2');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText('ABC1D23')).toBeVisible();

  await page.goto('/pontos');
  await page.getByLabel('Nome do local').fill('Praça da Matriz');
  await page.getByLabel('Ordem na rota').fill('1');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText('Praça da Matriz')).toBeVisible();

  await page.goto('/usuarios');
  await page.getByLabel('Nome completo').fill(MOTORISTA.nome);
  await page.getByLabel('E-mail').fill(MOTORISTA.email);
  await page.getByLabel('Perfil').selectOption('MOTORISTA');
  await page.getByLabel('Senha').fill(MOTORISTA.senha);
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText(MOTORISTA.email)).toBeVisible();
});

test('o ADM cria a viagem e digita a lista de passageiros', async ({ page }) => {
  await entrar(page, ADM.email, ADM.senha);

  await page.goto('/viagens/nova');
  // Amanhã, para a viagem aparecer como próxima.
  const amanha = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const quando = `${amanha.toISOString().slice(0, 10)}T08:00`;

  await page.getByLabel('Data e hora da saída').fill(quando);
  await page.getByLabel('Motorista responsável').selectOption({ label: MOTORISTA.nome });
  await page.getByRole('button', { name: 'Criar viagem' }).click();

  await expect(page).toHaveURL(/\/viagens\/[a-z0-9]+$/);

  for (const [nome, valor] of [
    ['Ana Souza', '45,00'],
    ['Bruno Lima', '45,00'],
  ]) {
    await page.getByLabel('Nome', { exact: true }).fill(nome);
    await page.getByLabel('Ponto de embarque').selectOption({ label: 'Praça da Matriz' });
    await page.getByLabel('Valor (opcional)').fill(valor);
    await page.getByRole('button', { name: 'Adicionar' }).click();
    await expect(page.getByText(nome)).toBeVisible();
  }

  // O terceiro passageiro passa da capacidade de 2 lugares: precisa avisar.
  await page.getByLabel('Nome', { exact: true }).fill('Carla Dias');
  await page.getByRole('button', { name: 'Adicionar' }).click();
  await expect(page.getByText(/passou da capacidade/)).toBeVisible();
});

test('o motorista vê só a viagem dele e marca o embarque', async ({ page }) => {
  await entrar(page, MOTORISTA.email, MOTORISTA.senha);
  await expect(page).toHaveURL(/\/motorista/);

  await expect(page.getByText('0 de 3 embarcaram')).toBeVisible();
  await page.getByRole('link', { name: /embarcaram/ }).click();

  // A lista vem agrupada pelo ponto de embarque.
  await expect(page.getByRole('heading', { name: /Praça da Matriz/ })).toBeVisible();

  // Marca a Ana como embarcada.
  await page.getByRole('button', { name: /Ana Souza/ }).click();
  await expect(page.getByRole('button', { name: /Ana Souza/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  await expect(page.getByText('1/3')).toBeVisible();
});

test('o motorista recebe o dinheiro e marca como pago', async ({ page }) => {
  await entrar(page, MOTORISTA.email, MOTORISTA.senha);
  await page.getByRole('link', { name: /embarcaram/ }).click();

  await expect(page.getByText('Devendo R$ 45,00').first()).toBeVisible();

  await page.getByRole('button', { name: 'Recebi' }).first().click();
  await expect(page.getByText('Pago · R$ 45,00').first()).toBeVisible();
});

test('o ADM enxerga quem marcou o embarque e o pagamento', async ({ page }) => {
  await entrar(page, ADM.email, ADM.senha);
  await page.goto('/viagens');
  await page.getByRole('link', { name: /passageiros/ }).first().click();

  await expect(page.getByText(`marcado por ${MOTORISTA.nome}`)).toBeVisible();
  await expect(page.getByText(`recebido por ${MOTORISTA.nome}`)).toBeVisible();
});

test('o motorista não abre telas do escritório', async ({ page }) => {
  await entrar(page, MOTORISTA.email, MOTORISTA.senha);

  for (const rota of ['/painel', '/veiculos', '/usuarios', '/viagens', '/historico']) {
    await page.goto(rota);
    await expect(page, `rota ${rota} deveria ser bloqueada`).toHaveURL(/\/motorista/);
  }
});

test('quem não está logado não abre nada', async ({ page, context }) => {
  await context.clearCookies();

  for (const rota of ['/painel', '/motorista', '/viagens']) {
    await page.goto(rota);
    await expect(page).toHaveURL(/\/login/);
  }
});

test('o histórico encontra a viagem por motorista', async ({ page }) => {
  await entrar(page, ADM.email, ADM.senha);
  await page.goto('/historico');

  await page.getByLabel('Motorista').selectOption({ label: MOTORISTA.nome });
  await page.getByRole('button', { name: 'Buscar' }).click();

  await expect(page.getByText('1 viagem encontrada')).toBeVisible();
  await expect(page.getByText('1 de 3 embarcaram')).toBeVisible();
});

test('o ADM corrige o nome de um passageiro digitado errado', async ({ page }) => {
  await entrar(page, ADM.email, ADM.senha);
  await page.goto('/viagens');
  await page.getByRole('link', { name: /passageiros/ }).first().click();

  // A Carla foi cadastrada sem ponto e sem valor; vamos completar os dados.
  const linha = page.locator('li').filter({ hasText: 'Carla Dias' });
  await linha.getByRole('link', { name: 'Editar' }).click();

  // Espera a página de edição abrir. Sem isso, o preenchimento cairia no campo
  // "Nome" do formulário de adicionar, que ainda está na tela anterior.
  await expect(page.getByRole('heading', { name: 'Editar passageiro' })).toBeVisible();

  await page.getByLabel('Nome').fill('Carla Dias Souza');
  await page.getByLabel('Ponto de embarque').selectOption({ label: 'Praça da Matriz' });
  await page.getByLabel('Valor (opcional)').fill('30,00');
  await page.getByRole('button', { name: 'Salvar alterações' }).click();

  await expect(page.getByText('Carla Dias Souza')).toBeVisible();
  await expect(page.getByText('R$ 30,00')).toBeVisible();
});

test('o ADM edita a viagem sem perder os passageiros', async ({ page }) => {
  await entrar(page, ADM.email, ADM.senha);
  await page.goto('/viagens');
  await page.getByRole('link', { name: /passageiros/ }).first().click();
  await page.getByRole('link', { name: 'Editar viagem' }).click();
  await expect(page.getByRole('heading', { name: 'Editar viagem' })).toBeVisible();

  await page.getByLabel('Observação (opcional)').fill('Grupo da terceira idade');
  await page.getByRole('button', { name: 'Salvar alterações' }).click();

  await expect(page.getByText('Grupo da terceira idade')).toBeVisible();
  await expect(page.getByText('Lista de passageiros (3)')).toBeVisible();
});

test('a lista para imprimir traz todos os passageiros', async ({ page }) => {
  await entrar(page, ADM.email, ADM.senha);
  await page.goto('/viagens');
  await page.getByRole('link', { name: /passageiros/ }).first().click();
  await page.getByRole('link', { name: 'Imprimir lista' }).click();

  await expect(page.getByRole('heading', { name: 'Lista de embarque' })).toBeVisible();
  await expect(page.getByText('Ana Souza')).toBeVisible();
  await expect(page.getByText('Carla Dias Souza')).toBeVisible();
  await expect(page.getByText(/Assinatura do motorista/)).toBeVisible();
});

test('o motorista troca a própria senha e entra com ela', async ({ page }) => {
  const novaSenha = 'NovaSenha@789';

  await entrar(page, MOTORISTA.email, MOTORISTA.senha);
  await page.goto('/conta');

  // Senha atual errada não deixa trocar.
  await page.getByLabel('Senha atual').fill('chute-errado-123');
  await page.getByLabel('Nova senha', { exact: true }).fill(novaSenha);
  await page.getByLabel('Repita a nova senha').fill(novaSenha);
  await page.getByRole('button', { name: 'Trocar senha' }).click();
  await expect(page.getByText('A senha atual está incorreta.')).toBeVisible();

  // Com a senha certa, funciona.
  await page.getByLabel('Senha atual').fill(MOTORISTA.senha);
  await page.getByLabel('Nova senha', { exact: true }).fill(novaSenha);
  await page.getByLabel('Repita a nova senha').fill(novaSenha);
  await page.getByRole('button', { name: 'Trocar senha' }).click();
  await expect(page.getByText('Senha trocada.')).toBeVisible();

  // A tela de conta não tem cabeçalho; voltamos para sair.
  await page.goto('/motorista');
  await page.getByRole('button', { name: 'Sair' }).click();
  await expect(page).toHaveURL(/\/login/);

  await entrar(page, MOTORISTA.email, novaSenha);
  await expect(page).toHaveURL(/\/motorista/);
});
