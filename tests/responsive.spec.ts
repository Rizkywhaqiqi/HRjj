import { expect, test } from "@playwright/test";

const screens = [
  "dashboard",
  "finance",
  "finance-requests",
  "finance-history",
  "contracts",
  "reports",
  "letters",
  "audit",
];
const sizes = [
  [320, 740],
  [390, 844],
  [768, 1024],
  [1024, 768],
  [1440, 900],
  [667, 375],
];
for (const screen of screens) {
  test(`${screen}: narrow and wide panes contain content and preserve table labels`, async ({
    page,
  }) => {
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await page.goto(`/responsive-check/${screen}`);
      await page.waitForFunction(
        () => document.documentElement.dataset.fixtureReady === "true",
      );
      await expect(page.locator("main table")).toBeVisible();
      if (width === 390)
        await page.screenshot({
          path: `test-results/${screen}-mobile.png`,
          fullPage: true,
        });
      const dimensions = await page.evaluate(() => ({
        viewport: window.innerWidth,
        document: document.documentElement.scrollWidth,
        pane: document
          .querySelector(".responsive-table-wrap")!
          .getBoundingClientRect().width,
        table: getComputedStyle(document.querySelector("main table")!).display,
      }));
      expect(
        dimensions.document,
        `${screen} overflow at ${width}x${height}`,
      ).toBeLessThanOrEqual(width + 1);
      if (dimensions.pane < 767) {
        expect(dimensions.table).toBe("block");
        await expect(page.locator(".mobile-cell-label").first()).toBeVisible();
      } else {
        expect(dimensions.table).toBe("table");
        await expect(page.locator(".mobile-cell-label").first()).toBeHidden();
      }
    }
  });
}
test("mobile navigation closes on Escape, route selection and desktop resize", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/responsive-check/contracts");
  const trigger = page.getByRole("button", { name: "Buka menu navigasi" });
  const dialog = page.getByRole("dialog");
  await trigger.click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await dialog
    .getByRole("link", { name: "Data Karyawan", exact: true })
    .click();
  // Closing the menu is immediate; the route transition must settle before
  // opening it again or testing breakpoint changes on the next page.
  await expect(page).toHaveURL(/\/responsive-check\/employees$/);
  await expect(page.getByRole("heading", { name: "Data Karyawan", exact: true })).toBeVisible();
  await expect(dialog).toBeHidden();
  await trigger.click();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(dialog).toBeHidden();
  await page.setViewportSize({ width: 667, height: 375 });
  await trigger.click();
  await expect(
    dialog.getByRole("button", { name: "Tutup menu" }),
  ).toBeInViewport();
  await expect(
    dialog.getByRole("button", { name: "Keluar", exact: true }),
  ).toBeInViewport();
  await page.keyboard.press("Escape");
  expect(await page.evaluate(() => document.body.style.overflow)).not.toBe(
    "hidden",
  );
});

test("login sends security headers and remains usable", async ({ page }) => {
  const response = await page.goto("/login");
  expect(response?.headers()["x-frame-options"]).toBe("SAMEORIGIN");
  expect(response?.headers()["content-security-policy"]).toContain(
    "frame-ancestors 'self'",
  );
  expect(response?.headers()["cache-control"]).toContain("no-store");
  await expect(
    page.getByRole("heading", { name: "Masuk ke akun staf internal" }),
  ).toBeVisible();
});
test("contract submit is disabled while a server action is pending", async ({
  page,
}) => {
  await page.goto("/responsive-check/contracts");
  const form = page.locator('form:has(select[name="contractTypeId"])');
  await form.locator('[name="employeeId"]').selectOption("1");
  await form.locator('[name="contractTypeId"]').selectOption("1");
  await form.locator('[name="startDate"]').fill("2026-12-01");
  await form.locator('[name="endDate"]').fill("2027-01-31");
  const submit = form.locator('button[type="submit"]');
  await submit.click();
  await expect(submit).toBeDisabled();
  await expect(submit).toHaveAttribute("aria-busy", "true");
  await expect(submit).toBeEnabled();
});

test("finance CV options follow the selected brand", async ({ page }) => {
  await page.goto("/responsive-check/dashboard");
  const section = page.getByRole("region", {
    name: "Data karyawan untuk keuangan",
  });
  await expect(section).toBeVisible();
  await section.locator('[name="financeBrand"]').selectOption("1");
  await expect(
    section.locator('[name="financeCompany"] option[value="1"]'),
  ).toHaveCount(1);
  await expect(
    section.locator('[name="financeCompany"] option[value="2"]'),
  ).toHaveCount(0);
  await expect(
    section.getByRole("columnheader", { name: "CV / perusahaan", exact: true }),
  ).toHaveCount(1);
});

test("finance workspace restricts CV options after selecting a brand", async ({
  page,
}) => {
  await page.goto("/responsive-check/finance");
  await page.waitForFunction(
    () => document.documentElement.dataset.fixtureReady === "true",
  );
  await page.getByLabel("Brand", { exact: true }).selectOption("1");
  const company = page.getByLabel("CV / perusahaan", { exact: true });
  await expect(company.locator('option[value="1"]')).toHaveCount(1);
  await expect(company.locator('option[value="2"]')).toHaveCount(0);
  await expect(
    page.getByText("Menunggu keputusan", { exact: true }).first(),
  ).toBeVisible();
});

test("finance detail keeps amounts, forms and decisions readable on mobile and desktop", async ({
  page,
}) => {
  for (const [width, height] of [
    [320, 740],
    [390, 844],
    [1024, 768],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/responsive-check/finance-detail");
    await page.waitForFunction(
      () => document.documentElement.dataset.fixtureReady === "true",
    );
    await expect(page.locator('input[name="amount"]')).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Setujui perubahan", exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width + 1);
    if (width === 390)
      await page.screenshot({
        path: "test-results/finance-detail-mobile.png",
        fullPage: true,
      });
  }
});

test("navigation groups expand once and child buttons open real finance pages", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/responsive-check/contracts");
  await page.waitForFunction(
    () => document.documentElement.dataset.fixtureReady === "true",
  );
  const sidebar = page.locator("aside");
  await expect(
    sidebar.getByRole("button", { name: "Administrasi HR", exact: true }),
  ).toHaveAttribute("aria-expanded", "true");
  const finance = sidebar.getByRole("button", {
    name: "Keuangan",
    exact: true,
  });
  await expect(finance).toHaveAttribute("aria-expanded", "false");
  await expect(
    sidebar.getByRole("link", { name: "Pengajuan Perubahan Gaji", exact: true }),
  ).toBeHidden();
  await finance.click();
  await sidebar
    .getByRole("link", { name: "Pengajuan Perubahan Gaji", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Pengajuan Perubahan Gaji", exact: true }),
  ).toBeVisible();
  await expect(
    sidebar.getByRole("button", { name: "Keuangan", exact: true }),
  ).toHaveAttribute("aria-expanded", "true");
  await expect(
    sidebar.getByRole("link", { name: "Pengajuan Perubahan Gaji", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await sidebar
    .getByRole("link", { name: "Riwayat Perubahan Gaji", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Riwayat Perubahan Gaji", exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: "test-results/navigation-desktop.png",
    fullPage: true,
  });
});

test("workspace motion can be disabled persistently and follows reduced-motion preferences", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/responsive-check/finance");
  await page.waitForFunction(
    () => document.documentElement.dataset.workspaceMotion === "on",
  );
  await expect(page.locator(".workspace-particles span")).toHaveCount(12);
  expect(
    await page
      .locator(".workspace-particles")
      .evaluate((el) => getComputedStyle(el).pointerEvents),
  ).toBe("none");
  expect(
    await page
      .locator("h1")
      .evaluate((el) => getComputedStyle(el).animationName),
  ).toBe("workspace-title-enter");
  await page
    .getByRole("button", { name: "Nonaktifkan animasi", exact: true })
    .click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-workspace-motion",
    "off",
  );
  await expect(page.locator(".workspace-particles")).toBeHidden();
  expect(
    await page
      .locator("h1")
      .evaluate((el) => getComputedStyle(el).animationName),
  ).toBe("none");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute(
    "data-workspace-motion",
    "off",
  );
  await page
    .getByRole("button", { name: "Aktifkan animasi", exact: true })
    .click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-workspace-motion",
    "on",
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(
    page.getByRole("button", {
      name: "Animasi mengikuti pengaturan kurangi gerakan perangkat",
      exact: true,
    }),
  ).toBeDisabled();
  await expect(page.locator(".workspace-particles")).toBeHidden();
  expect(
    await page
      .locator("h1")
      .evaluate((el) => getComputedStyle(el).animationName),
  ).toBe("none");
});

test("mobile navigation offers an animation toggle without closing the menu", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/responsive-check/contracts");
  await page.waitForFunction(
    () => document.documentElement.dataset.workspaceMotion === "on",
  );
  await page.getByRole("button", { name: "Buka menu navigasi" }).click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByRole("button", { name: "Nonaktifkan animasi", exact: true })
    .click();
  await expect(dialog).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute(
    "data-workspace-motion",
    "off",
  );
  await page.keyboard.press("Escape");
});


test('filter changes preserve expanded navigation groups',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await page.goto('/responsive-check/finance');
 await page.waitForFunction(()=>document.documentElement.dataset.fixtureReady==='true');
 const group=page.locator('aside').getByRole('button',{name:'Administrasi HR',exact:true});
 await group.click();await expect(group).toHaveAttribute('aria-expanded','true');
 await page.locator('input[name="search"]').fill('Dummy');
 await page.getByRole('button',{name:'Terapkan filter',exact:true}).click();
 await expect(page).toHaveURL(/search=Dummy/);
 await expect(group).toHaveAttribute('aria-expanded','true');
 await expect(page.locator('aside').getByRole('button',{name:'Keuangan',exact:true})).toHaveAttribute('aria-expanded','true');
});


test("employee CV follows outlet and resets when brand changes on mobile", async ({page})=>{
  await page.setViewportSize({width:360,height:800});
  await page.goto('/responsive-check/outlets');
  await page.getByLabel('Brand', {exact:true}).selectOption('1');
  const outlet=page.getByLabel('Outlet', {exact:true});
  await outlet.selectOption('1');
  await expect(page.locator('input[readonly]')).toHaveValue('CV Multi');
  await expect(page.locator('input[name="companyId"]')).toHaveValue('2');
  await outlet.selectOption('2');
  await expect(page.locator('input[readonly]')).toHaveValue('CV Natura');
  await page.getByLabel('Brand', {exact:true}).selectOption('2');
  await expect(outlet).toHaveValue('');
  await expect(outlet.locator('option[value="1"]')).toHaveCount(0);
  await outlet.selectOption('3');
  await expect(page.locator('input[name="companyId"]')).toHaveValue('3');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(361);
});


test("Master Outlet saves outlet and CV in one form, filtering CV by brand", async ({page})=>{
  await page.setViewportSize({width:360,height:800});
  await page.goto('/responsive-check/master-outlet');
  await page.getByLabel('Nama outlet', {exact:true}).fill('OUTLET BARU');
  await page.getByLabel('Brand outlet', {exact:true}).selectOption('1');
  const cv = page.getByLabel('CV pemilik outlet', {exact:true});
  await expect(cv.locator('option[value="3"]')).toHaveCount(0);
  await cv.selectOption('2');
  await expect(page.locator('main form')).toHaveCount(1);
  await expect(page.getByRole('button',{name:'Simpan CV outlet',exact:true})).toHaveCount(0);
  await page.getByLabel('Brand outlet', {exact:true}).selectOption('2');
  await expect(cv).toHaveValue('');
  await cv.selectOption('3');
  await page.getByRole('button',{name:'Tambah outlet',exact:true}).click();
  await expect(page.getByRole('button',{name:'Menyimpan outlet...',exact:true})).toBeDisabled();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(361);
});

test("unmapped outlet never asks employee operator to choose CV manually", async ({page})=>{
  await page.goto('/responsive-check/outlets');
  await page.getByLabel('Brand',{exact:true}).selectOption('1');
  await page.getByLabel('Outlet',{exact:true}).selectOption('4');
  await expect(page.locator('main').getByRole('alert')).toContainText('CV outlet belum diatur');
  await expect(page.locator('select[name="companyId"]')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Simpan & aktifkan'})).toBeDisabled();
});


test("data quality review keeps candidate identities and profile actions readable on mobile",async({page})=>{
 await page.setViewportSize({width:360,height:800});
 await page.goto('/responsive-check/data-quality');
 await expect(page.getByRole('heading',{name:'Pemeriksaan data karyawan',exact:true})).toBeVisible();
 await expect(page.getByRole('region',{name:'Kemiripan identitas'}).getByRole('link',{name:'Buka karyawan'})).toHaveCount(2);
 await expect(page.getByRole('link',{name:'Periksa penempatan',exact:true})).toHaveCount(1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(361);
});


for (const screen of ['employees','employee-new','employee-import','master-data','settings-users','settings-roles','modules']) {
 test(`${screen}: page heading, controls and content fit mobile and desktop`,async({page})=>{
  for(const width of [360,768,1440]){
   await page.setViewportSize({width,height:900});await page.goto(`/responsive-check/${screen}`);
   await expect(page.locator('main h1')).toBeVisible();
   expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
  }
 });
}
test('one-item navigation opens directly and expanded inactive groups survive page changes',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await page.goto('/responsive-check/single-nav');
 const sidebar=page.locator('aside');
 await expect(sidebar.getByRole('button',{name:'Laporan',exact:true})).toHaveCount(0);
 await expect(sidebar.getByRole('link',{name:'Laporan Karyawan',exact:true})).toBeVisible();
 await page.goto('/responsive-check/finance');await page.waitForFunction(()=>document.documentElement.dataset.fixtureReady==='true');
 await sidebar.getByRole('button',{name:'Administrasi HR',exact:true}).click();
 await sidebar.getByRole('link',{name:'Riwayat Perubahan Gaji',exact:true}).click();
 await expect(sidebar.getByRole('button',{name:'Administrasi HR',exact:true})).toHaveAttribute('aria-expanded','true');
 await expect(sidebar.locator('a[aria-current="page"]')).toHaveCount(1);
 await expect(page.getByRole('navigation',{name:'Jejak halaman'})).toContainText('Riwayat Perubahan Gaji');
});
test('master edit panels stay inside the page and shared focus navigation reaches content',async({page})=>{
 await page.setViewportSize({width:360,height:800});await page.goto('/responsive-check/master-data');
 const section=page.locator('main details').filter({has:page.getByRole('heading',{name:'Brand',exact:true})}).first();
 await section.locator('summary').first().click();await section.getByText('Edit',{exact:true}).click();
 await expect(section.locator('input[name="code"]').last()).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(361);
 await page.goto('/responsive-check/contracts');await page.waitForFunction(()=>document.documentElement.dataset.fixtureReady==='true');
 await page.keyboard.press('Tab');await expect(page.getByRole('link',{name:'Lewati navigasi ke isi halaman'})).toBeFocused();
 await page.keyboard.press('Enter');await expect(page.locator('#main-content')).toBeFocused();
});
test('capture workspace navigation and page hierarchy for visual review',async({page})=>{
 await page.setViewportSize({width:1440,height:1000});await page.goto('/responsive-check/finance');
 await page.waitForFunction(()=>document.documentElement.dataset.fixtureReady==='true');
 await page.screenshot({path:'test-results/workspace-desktop.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});await page.goto('/responsive-check/employees');
 await page.screenshot({path:'test-results/employees-page-mobile.png',fullPage:true});
 await page.getByRole('button',{name:'Buka menu navigasi'}).click();
 await page.locator('dialog[open]').evaluate(async (dialog) => { await Promise.all(dialog.getAnimations().map((animation) => animation.finished)); });
 await page.screenshot({path:'test-results/workspace-mobile-menu.png'});
});
