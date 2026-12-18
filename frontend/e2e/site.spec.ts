import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("Inicio, teclado, adaptación y accesibilidad", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("heading").first().waitFor();
  await page.screenshot({ path: "../docs/inicio.png", fullPage: true });
  await page.evaluate(() => (document.body.style.zoom = "200%"));
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(1280);
  await page.evaluate(() => (document.body.style.zoom = "100%"));
  for (const width of [1280, 640, 320]) {
    await page.setViewportSize({ width, height: 820 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    const issues = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      issues.violations.map((x) => [x.id, x.nodes.map((y) => y.target)]),
    ).toEqual([]);
  }
  await page.locator("main").focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(page.locator(":focus")).toContainText("Buscar un alimento");
  await page.keyboard.press("Enter");
  await page.getByLabel("Nombre del alimento").fill("AZUCAR");
  await page.getByText("Azúcar", { exact: true }).click();
  await expect(page.getByRole("status")).toContainText("0 mg");
  await page.getByText("Agregar a mis comidas").click();
  await expect(page.getByText(/Total estimado/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});
test("Ana 3D y consulta con confirmación", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  const glb = page.waitForResponse((r) => r.url().endsWith("ana.glb"));
  await page.getByText("Consultar con Ana").click();
  expect((await glb).ok()).toBeTruthy();
  await page.locator("canvas").waitFor();
  await page.waitForTimeout(2000);
  await page.screenshot({ path: "../docs/ana.png", fullPage: true });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await button("Queso");
  await button("Corregir");
  await button("Queso");
  await button("Sí, confirmar");
  await button("Queso para untar");
  await button("Sí, confirmar");
  await button("100 g");
  await button("Sí, confirmar");
  await expect(page.getByText(/360 mg menos/)).toBeVisible();
  await button("Ocultar avatar");
  expect(errors).toEqual([]);
});
test("Demostración conectada", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Cómo funciona").click();
  await page.getByText("Información del proyecto para estudiantes").click();
  await page.getByText("Ver demostración de IA").click();
  await page.getByText("Evaluar muestra").click();
  await expect(page.getByRole("status")).toContainText("XGBoost obtuvo");
});
test("Consentimiento, persistencia y borrado local", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Aumentar texto").click();
  await page.getByText("Registrar mis comidas").click();
  await page.getByText("Guardar en este equipo").click();
  await expect
    .poll(async () =>
      (
        await page.request.get("/api/perfil", { headers: { "X-Local": "1" } })
      ).json(),
    )
    .toEqual({ grande: true, comidas: [] });
  await page.reload();
  await expect(page.getByText("Texto normal")).toBeVisible();
  await page.getByText("Registrar mis comidas").click();
  page.once("dialog", (d) => d.accept());
  await page.getByText("Borrar mis datos").click();
  await expect
    .poll(async () =>
      (
        await page.request.get("/api/perfil", { headers: { "X-Local": "1" } })
      ).json(),
    )
    .toBeNull();
});
test("Perfil, gustos y alimentos disponibles", async ({ page }) => {
  test.setTimeout(30000);
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto("/");
  await click("Mi perfil");
  await page.getByLabel("Nombre o apodo").fill("Luz");
  await page.getByLabel("Edad en años").fill("73");
  await click("Siguiente");
  await click("Comida blandita");
  await click("Siguiente");
  await click("Lentejas");
  await click("Siguiente");
  await click("Pollo");
  await click("Siguiente");
  await click("Usar solo esta vez");
  await expect(page.getByText("Hola, Luz")).toBeVisible();
  await click("¿Qué puedo comer?");
  await click("Almuerzo");
  await click("Continuar");
  await expect(
    page.getByRole("button", { name: "Comida blandita" }),
  ).toHaveAttribute("aria-pressed", "true");
  await click("Continuar");
  await expect(
    page.getByRole("button", { name: "Pollo", exact: true }),
  ).toHaveCount(0);
  await click("Arroz");
  await click("Lentejas");
  await click("Continuar");
  await click("Sí, buscar ideas");
  await expect(page.getByText(/Arroz con menestra de lentejas/)).toBeVisible();
  await page.screenshot({ path: "../docs/ideas.png", fullPage: true });
  await expect(page.getByText(/Incluye sus favoritos/)).toBeVisible();
  await page.getByRole("button", { name: /Arroz.*Media taza/ }).click();
  await click("Una taza de arroz cocido");
  await expect(page.getByText("230 mg de sodio")).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await click("Ya lo comí · Anotar");
  await expect(page.getByText(/más sodio aportó/)).toBeVisible();
  await page.reload();
  await expect(page.getByText("¿Qué desea hacer hoy?")).toBeVisible();
});
test("Medidas caseras, comparación y alternativas sin tecnicismos", async ({
  page,
}) => {
  test.setTimeout(30000);
  await page.setViewportSize({ width: 320, height: 820 });
  await page.goto("/");
  await page.getByText("Comparar alimentos", { exact: true }).click();
  await page.getByLabel("Nombre del alimento").fill("queso para untar");
  await page.getByText("Queso para untar", { exact: true }).click();
  await page
    .getByRole("button", { name: "Una cucharadita", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("53 mg");
  await expect(page.getByRole("status")).toContainText("pizca");
  await expect(page.locator("main")).not.toContainText("K-Means");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});
test("Pregunta de voz escrita y caso sin ideas", async ({ page }) => {
  test.setTimeout(30000);
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto("/");
  await page.getByText("Consultar con Ana").click();
  await page
    .getByLabel("Escriba su pregunta o un alimento")
    .fill("Tengo arroz y pollo, ¿qué puedo almorzar?");
  await click("Continuar");
  await click("Sí, confirmar");
  await click("Sin carne ni pescado");
  await click("Continuar");
  await expect(page.getByText("Falta lentejas")).toBeVisible();
  await expect(page.getByRole("button", { name: "Continuar" })).toHaveCount(0);
  await page.screenshot({ path: "../docs/combinaciones.png", fullPage: true });
  await click("Tengo lentejas");
  await click("Continuar");
  await click("Sí, buscar ideas");
  await expect(page.getByText(/Arroz con menestra de lentejas/)).toBeVisible();
});
test("Ana aprende de cuatro opiniones distintas", async ({ page }) => {
  test.setTimeout(30000);
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto("/");
  await click("¿Qué puedo comer?");
  await click("Almuerzo");
  await click("Continuar");
  await click("Sin preferencia");
  await click("Usar cualquier ingrediente");
  await click("Sí, buscar ideas");
  for (let i = 0; i < 4; i++) {
    const response = page.waitForResponse((r) =>
      r.url().endsWith("/api/ideas/aprender"),
    );
    await click(i % 2 ? "No me gusta" : "Me gusta");
    const data = await (await response).json();
    expect(data.aprendido).toBe(i === 3);
    if (i < 3) await click("Otra idea");
  }
  await expect(page.getByText(/Ana ya puede usar/)).toBeVisible();
});
test("Pollo exacto pasa directo a cantidad y conserva el ingrediente", async ({
  page,
}) => {
  test.setTimeout(22000);
  await page.goto("/");
  await page.getByText("Consultar con Ana").click();
  await page.getByLabel("Escriba su pregunta o un alimento").fill("POLLO");
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.getByText("Sí, confirmar").click();
  await expect(page.getByText("Paso 2 de 2 · Cantidad")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Una porción", exact: true }),
  ).toBeVisible();
  await page.getByText("¿Qué puedo preparar con pollo?").click();
  await page.getByText("Almuerzo", { exact: true }).click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page
    .getByRole("button", { name: "Sin preferencia", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Pollo", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Falta arroz", { exact: true })).toBeVisible();
});
