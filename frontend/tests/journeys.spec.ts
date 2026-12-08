import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
async function login(page: Page, who: "Maria" | "Ana") {
  await page.goto("/#/entrar");
  await page.getByLabel("Celular com DDD").fill(who === "Maria" ? "43999990002" : "43999990001");
  await page
    .getByLabel("Senha", { exact: true })
    .fill(who === "Maria" ? "MariaDemo123!" : "AnaDemo123!");
  await page.getByRole("button", { name: "Entrar na Rede Raiz" }).click();
  await expect(page).toHaveURL(/catalogo/);
}
test("cadastro, validação, persistência da sessão e logout", async ({ page }, info) => {
  await page.goto("/#/cadastro");
  await page.getByRole("button", { name: "Cadastrar e entrar" }).click();
  await expect(page).toHaveURL(/cadastro/);
  await page.getByLabel("Seu nome").fill("Pessoa de teste");
  await page.getByLabel("Celular com DDD").fill(`4398${Date.now().toString().slice(-7)}`);
  await page.getByLabel("Crie uma senha").fill("PessoaDemo123!");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Cadastrar e entrar" }).click();
  await expect(page).toHaveURL(/catalogo/);
  await page.reload();
  await expect(page.getByText("Olá, Pessoa.", { exact: false })).toBeVisible();
  await page.goto("/#/perfil");
  await page.getByRole("button", { name: "Sair da minha conta" }).click();
  await expect(page.getByRole("status")).toContainText("sessão foi encerrada");
  await page.goto("/#/anunciar");
  await expect(page).toHaveURL(/entrar/);
});
test("busca sem acentos, categorias, preços, filtros e recuperação do vazio", async ({ page }) => {
  await page.goto("/#/catalogo");
  const search = page.getByLabel("Buscar produto ou categoria");
  await search.fill("feijao");
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Feijão da colheita", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Limpar filtros", exact: true }).click();
  await page.getByLabel("Quero encontrar").selectOption("venda");
  await page.getByLabel("Preço máximo em reais").fill("6");
  await expect(page.locator(".product-card")).toHaveCount(1);
  await page.getByRole("button", { name: "Limpar filtros", exact: true }).click();
  await search.fill("zzzinexistente");
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Não encontramos esse produto" })).toBeVisible();
  await page.getByRole("button", { name: "Limpar busca e filtros" }).click();
  await expect(page.locator(".product-card").first()).toBeVisible();
  await page.getByRole("button", { name: "Sementes", exact: true }).click();
  await page.getByLabel("Ordenar produtos").selectOption("low");
  await expect(page).toHaveURL(/sort=low/);
});
test("limpar busca e mudar modalidade no mesmo instante preserva os filtros novos", async ({ page }) => {
  await page.goto("/#/catalogo?q=feijao");
  await expect(page.getByRole("heading", { name: "Feijão da colheita", exact: true })).toBeVisible();
  await page.evaluate(() => {
    const clear = [...document.querySelectorAll("button")].find(
      (button) => button.textContent?.trim() === "Limpar filtros",
    )!;
    const mode = document.querySelector<HTMLSelectElement>(".filter-panel select")!;
    // Um único turno reproduz uma segunda ação antes do commit da navegação anterior.
    clear.click();
    mode.value = "venda";
    mode.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await page.getByLabel("Preço máximo em reais").fill("6");
  await expect(page).toHaveURL(/catalogo\?mode=venda&max_price=600$/);
  await expect(page.getByLabel("Buscar produto ou categoria")).toHaveValue("");
  await expect(page.locator(".product-card")).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "Milho verde", exact: true })).toBeVisible();
  await page.reload();
  await expect(page.locator(".product-card")).toHaveCount(1);
  await expect(page.getByLabel("Quero encontrar")).toHaveValue("venda");
  await expect(page.getByLabel("Preço máximo em reais")).toHaveValue("6");
});
test("proposta real, conversa, aceite, duas confirmações e avaliação", async ({
  browser,
}, info) => {
  const anaContext = await browser.newContext({
      ...info.project.use,
      baseURL: "http://127.0.0.1:8444",
    }),
    mariaContext = await browser.newContext({
      ...info.project.use,
      baseURL: "http://127.0.0.1:8444",
    });
  const ana = await anaContext.newPage(),
    maria = await mariaContext.newPage();
  await ana.goto("http://127.0.0.1:8444/");
  await maria.goto("http://127.0.0.1:8444/");
  await login(ana, "Ana");
  await ana.goto("/#/anunciar");
  const title = `Milho para troca ${info.project.name}`;
  await ana.getByLabel("Nome do produto").fill(title);
  await ana
    .getByLabel("Descrição", { exact: true })
    .fill("Sementes selecionadas para o plantio comunitário.");
  await ana.getByLabel("O que gostaria de receber?").fill("Troco por feijão.");
  await ana.getByRole("button", { name: "Publicar anúncio" }).click();
  await expect(ana).toHaveURL(/produtos\/\d+$/);
  const url = ana.url();
  await login(maria, "Maria");
  await maria.goto(url);
  await maria.getByRole("link", { name: "Propor troca" }).click();
  await maria.getByLabel("O que você oferece?").fill("2 kg de feijão");
  await maria.getByRole("button", { name: "Enviar proposta" }).click();
  await expect(
    maria.getByRole("heading", { name: "Aguardando resposta", exact: true }),
  ).toBeVisible();
  await expect(maria.getByText("2 kg de feijão", { exact: false })).toBeVisible();
  const proposal = maria.url();
  await maria.getByLabel("Escrever mensagem").fill("Podemos nos encontrar na feira às 10h?");
  await maria.getByRole("button", { name: "Enviar mensagem", exact: true }).click();
  await expect(
    maria.getByText("Podemos nos encontrar na feira às 10h?", { exact: true }),
  ).toBeVisible();
  await maria.getByRole("button", { name: "Fechar conversa", exact: true }).click();
  await expect(maria.getByLabel("Escrever mensagem")).toHaveCount(0);
  await maria.getByRole("button", { name: "Reabrir conversa", exact: true }).click();
  await expect(maria.getByLabel("Escrever mensagem")).toBeVisible();
  await ana.goto(proposal);
  await expect(
    ana.getByText("Podemos nos encontrar na feira às 10h?", { exact: true }),
  ).toBeVisible();
  await ana.getByRole("button", { name: "Aceitar proposta", exact: true }).click();
  await expect(
    ana.getByRole("heading", { name: "Aceita · combinar entrega", exact: true }),
  ).toBeVisible();
  await maria.reload();
  await maria.getByRole("button", { name: "Confirmar que recebi o produto", exact: true }).click();
  await expect(
    maria.getByRole("button", { name: "Você já confirmou · aguardando outra pessoa" }),
  ).toBeDisabled();
  await expect(
    maria.getByRole("heading", { name: "Concluída pelas duas partes", exact: true }),
  ).toHaveCount(0);
  await ana.reload();
  await ana.getByRole("button", { name: "Confirmar que recebi o produto", exact: true }).click();
  await expect(
    ana.getByRole("heading", { name: "Concluída pelas duas partes", exact: true }),
  ).toBeVisible();
  await ana.getByLabel("Conte para a comunidade").fill("Troca tranquila e produto bem cuidado.");
  await ana.getByRole("button", { name: "Publicar avaliação" }).click();
  await expect(ana.getByRole("status").filter({ hasText: "Avaliação registrada" })).toContainText(
    "Avaliação registrada",
  );
  await ana.screenshot({
    path: `../docs/screenshots/negociacao-${info.project.name}.png`,
    fullPage: true,
    scale: "css",
  });
  await anaContext.close();
  await mariaContext.close();
});
test("compra, cálculo de entrega no servidor e retirada sem pagamento", async ({ page }) => {
  await login(page, "Maria");
  await page.goto("/#/produtos/3");
  await page.getByRole("link", { name: "Solicitar compra", exact: true }).click();
  await page.getByRole("radio", { name: /Entrega comunitária local/ }).check();
  await expect(page.getByRole("button", { name: "Enviar proposta" })).toBeDisabled();
  await page.getByLabel("CEP de demonstração").fill("86000000");
  await expect(page.locator(".grand-total")).toContainText("13,00");
  await page.getByRole("radio", { name: /Outra região elegível/ }).check();
  await expect(page.locator(".grand-total")).toContainText("20,00");
  await page.getByRole("radio", { name: /Retirar no local/ }).check();
  await expect(page.locator(".grand-total")).toContainText("8,00");
  await expect(page.getByRole("button", { name: "Enviar proposta" })).toBeEnabled();
});
test("carregamento, erro de conexão, nova tentativa e página 404", async ({ page }) => {
  let release: () => void = () => {};
  const block = new Promise<void>((r) => (release = r));
  await page.route("**/api/products?*", async (route) => {
    await block;
    await route.abort();
  });
  await page.goto("/#/catalogo");
  await expect(page.getByRole("status").filter({ hasText: "Carregando" })).toBeVisible();
  release();
  await expect(page.getByRole("alert")).toContainText("Não foi possível conectar");
  await page.unroute("**/api/products?*");
  await page.getByRole("button", { name: "Tentar novamente" }).click();
  await expect(page.locator(".product-card").first()).toBeVisible();
  await page.goto("/#/caminho-inexistente");
  await expect(
    page.getByRole("heading", { name: "Vamos voltar para a comunidade?" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Explorar produtos", exact: true }).click();
  await expect(page).toHaveURL(/catalogo/);
});
test("responsividade, teclado, detalhes, similares e histórico", async ({ page }, info) => {
  await page.goto("/#/catalogo");
  await expect(page.locator(".product-card").first()).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
  ).toBeTruthy();
  await page.getByRole("link", { name: "Pular para o conteúdo" }).focus();
  await expect(page.getByRole("link", { name: "Pular para o conteúdo" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#\/catalogo/);
  await expect(page.locator("#main-content")).toBeFocused();
  await page.getByRole("heading", { level: 1 }).first().click();
  await page.screenshot({
    path: `../docs/screenshots/catalogo-${info.project.name}.png`,
    fullPage: true,
    scale: "css",
  });
  await page.getByRole("link", { name: /^Ver Sementes de milho crioulo/ }).click();
  await expect(
    page.getByRole("heading", { name: "Sementes de milho crioulo", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".similar-section .product-card").first()).toBeVisible();
  await page.getByRole("button", { name: "Voltar", exact: true }).click();
  await expect(page).toHaveURL(/catalogo/);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#/");
  await expect(page.getByRole("heading", { name: /O que você tem/ })).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
  ).toBeTruthy();
  await page.screenshot({
    path: `../docs/screenshots/inicio-${info.project.name}.png`,
    fullPage: true,
    scale: "css",
  });
});

test("resposta de sessão antiga não desfaz login", async ({ page }) => {
  let release: () => void = () => {};
  const blocked = new Promise<void>((r) => (release = r));
  await page.route("**/api/auth/me", async (route) => {
    await blocked;
    await route.fulfill({ json: { user: null, csrf_token: "old-anonymous" } });
  });
  await login(page, "Maria");
  release();
  await page.getByRole("link", { name: "Olá, Maria", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Meu perfil", exact: true })).toBeVisible();
  await expect(page.getByText("Celular privado: 43999990002")).toBeVisible();
});
test("perfil salva com feedback, edição não contamina novo anúncio", async ({ page }, info) => {
  await login(page, "Ana");
  await page.goto("/#/perfil");
  await page.getByRole("button", { name: "Salvar dados", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Dados atualizados");
  await page.goto("/#/anuncios/1/editar");
  await expect(page.getByLabel("Nome do produto")).toHaveValue("Sementes de milho crioulo");
  const nav = page.getByRole("navigation", {
    name: info.project.name === "desktop" ? "Menu principal" : "Navegação mobile",
  });
  await nav.getByRole("link", { name: "Anunciar", exact: true }).click();
  await expect(page.getByLabel("Nome do produto")).toHaveValue("");
  await expect(page.getByLabel("Descrição", { exact: true })).toHaveValue("");
});
test("empréstimo tem entrega e devolução confirmadas por duas pessoas", async ({
  browser,
}, info) => {
  const opts = { ...info.project.use, baseURL: "http://127.0.0.1:8444" };
  const ac = await browser.newContext(opts),
    mc = await browser.newContext(opts);
  const ana = await ac.newPage(),
    maria = await mc.newPage();
  await login(maria, "Maria");
  await maria.goto("/#/produtos/4");
  await maria.getByRole("link", { name: "Pedir emprestado" }).click();
  await maria.getByRole("button", { name: "Enviar proposta" }).click();
  await expect(
    maria.getByRole("heading", { name: "Aguardando resposta", exact: true }),
  ).toBeVisible();
  const url = maria.url();
  await login(ana, "Ana");
  await ana.goto(url);
  await ana.getByRole("button", { name: "Aceitar proposta", exact: true }).click();
  await ana.getByRole("button", { name: "Confirmar que entreguei o produto", exact: true }).click();
  await maria.reload();
  await maria.getByRole("button", { name: "Confirmar que recebi o produto", exact: true }).click();
  await expect(
    maria.getByRole("heading", { name: "Empréstimo em andamento", exact: true }),
  ).toBeVisible();
  await maria.getByRole("button", { name: "Solicitar devolução", exact: true }).click();
  await maria.getByRole("button", { name: "Confirmar devolução realizada", exact: true }).click();
  await ana.reload();
  await ana.getByRole("button", { name: "Confirmar devolução realizada", exact: true }).click();
  await expect(
    ana.getByRole("heading", { name: "Devolução confirmada", exact: true }),
  ).toBeVisible();
  await ac.close();
  await mc.close();
});

test("editar preço e arquivar com confirmação preservam o histórico", async ({ page }, info) => {
  await login(page, "Ana");
  await page.goto("/#/anunciar");
  await page.getByLabel("Nome do produto").fill(`Arroz manutenção ${info.project.name}`);
  await page
    .getByLabel("Descrição", { exact: true })
    .fill("Arroz novo para teste técnico do anúncio.");
  await page.getByLabel("Como quer compartilhar?").selectOption("venda");
  await page.getByLabel("Preço em reais").fill("20");
  await page.getByRole("button", { name: "Publicar anúncio" }).click();
  await expect(page).toHaveURL(/produtos\/\d+$/);
  const productUrl = page.url();
  await page.getByRole("link", { name: "Editar meu anúncio" }).click();
  await page.getByLabel("Preço em reais").fill("21");
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.locator(".detail-price")).toContainText("21,00");
  await page.getByRole("link", { name: "Editar meu anúncio" }).click();
  await page.getByRole("button", { name: "Arquivar anúncio", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "Voltar", exact: true }).click();
  await expect(page).toHaveURL(/editar$/);
  await page.getByRole("button", { name: "Arquivar anúncio", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Sim, confirmar" }).click();
  await expect(page).toHaveURL(/meus-anuncios/);
  await page.goto(productUrl);
  await expect(page.getByText("Indisponível · Venda")).toBeVisible();
});

test("acessibilidade automatizada nas páginas públicas principais", async ({ page }) => {
  for (const path of ["/", "/catalogo", "/entrar", "/cadastro"]) {
    await page.goto(`/#${path}`);
    await expect(page.locator("main")).toBeVisible();
    if (path === "/catalogo") await expect(page.locator(".product-card").first()).toBeVisible();
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      result.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        help: v.help,
        nodes: v.nodes.map((n) => n.target),
      })),
      path,
    ).toEqual([]);
  }
});

test("publicar foto própria, visualizar e editar anúncio", async ({ page }, info) => {
  await page.goto("/#/cadastro");
  await page.getByLabel("Seu nome").fill("Pessoa da horta");
  await page.getByLabel("Celular com DDD").fill(info.project.name === "desktop" ? "43999991901" : "43999991902");
  await page.getByLabel("Crie uma senha").fill("PessoaDemo123!");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Cadastrar e entrar" }).click();
  await expect(page).toHaveURL(/catalogo/);
  await page.goto("/#/anunciar");
  await page.getByLabel("Nome do produto").fill("Foto da horta " + info.project.name);
  await page.getByLabel("Descrição", { exact: true }).fill("Produto da horta comunitária.");
  await page.getByLabel("O que gostaria de receber?").fill("Sementes");
  await page.getByLabel("Enviar foto").setInputFiles("public/products/milho.jpg");
  await expect(page.getByRole("img", { name: "Prévia da foto do anúncio" })).toBeVisible();
  await page.getByRole("button", { name: "Publicar anúncio" }).click();
  await expect(page).toHaveURL(/produtos\/\d+$/);
  const image = page.locator(".detail-photo img");
  await expect(image).toHaveAttribute("src", /\/api\/photos\/[0-9a-f]{32}/);
  await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await page.getByRole("link", { name: "Editar meu anúncio" }).click();
  await expect(page.getByRole("img", { name: "Prévia da foto do anúncio" })).toBeVisible();
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page).toHaveURL(/produtos\/\d+$/);
  await expect(page.locator(".detail-photo img")).toHaveAttribute("src", /\/api\/photos\/[0-9a-f]{32}/);
});
