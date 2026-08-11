import { defineConfig, devices } from '@playwright/test';

// Testa o sistema como um usuário de verdade: abre o navegador, clica nos
// botões e confere o que aparece na tela.
export default defineConfig({
  testDir: './testes',
  fullyParallel: false,
  workers: 1,
  timeout: 45_000,
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'retain-on-failure',
  },
  projects: [
    // Simula um celular, que é como o motorista usa o sistema.
    {
      name: 'celular',
      use: {
        ...devices['Pixel 7'],
        // Usa o Chromium já instalado no ambiente, quando houver, em vez de
        // baixar outro. Fora daqui, o Playwright acha o navegador sozinho.
        launchOptions: process.env.CHROMIUM_PATH
          ? { executablePath: process.env.CHROMIUM_PATH }
          : {},
      },
    },
  ],
});
