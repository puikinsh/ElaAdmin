/* global URL, process, document, localStorage */
// After npm run build and npm ci --prefix browser-tests, run node scripts/test-dashboard.mjs.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { preview } from 'vite';

const fromKit = createRequire(new URL('../browser-tests/package.json', import.meta.url));
const { chromium } = fromKit(process.env.PLAYWRIGHT_PATH || 'playwright');
const root = fileURLToPath(new URL('../', import.meta.url));

test('Dashboard filters, header and tool settings persist', async t => {
  const server = await preview({
    configFile: false,
    root,
    publicDir: false,
    build: { outDir: 'dist' },
    preview: { host: '127.0.0.1', port: 0 },
    logLevel: 'error',
  });
  t.after(() => server.close());
  const host = 'http://127.0.0.1:' + server.httpServer.address().port;
  const browser = await chromium.launch();
  t.after(() => browser.close());

  for (const width of [320, 390, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: 850 },
      colorScheme: 'light',
      reducedMotion: 'reduce',
    });
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    // Keep this test local and exercise the offline behavior.
    await page.route('**/*', route =>
      new URL(route.request().url()).origin === host ? route.continue() : route.abort()
    );
    await page.goto(host + '/index.html');
    await page.selectOption('#sales-period', '3');
    await page.reload();
    await page.waitForFunction(() => document.getElementById('sales-period').value === '3');
    const snapshot = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('elaadmin.dashboard.v1'))
    );
    assert.equal(snapshot.rows.length, 12);
    assert.equal(snapshot.filter, '3');
    if (width < 992) await page.click('#sidebar-toggle');
    await page.click('[data-menu="tools"]');
    await page.click('#tools-menu a[href$="tool=analyst"]');
    await page.locator('.native-tools[data-tool=analyst][data-ready=true]').waitFor();
    assert.equal(await page.locator('#tools-menu .active').getAttribute('aria-current'), 'page');
    await checkFormsAndTables(page, host);
    await page.goto(host + '/forms-basic.html');
    await page.click('#search-toggle');
    await page.fill('[data-page-search]:visible', 'Basic Module');
    await page.locator('[data-search-record]').first().waitFor();
    await page.click('[data-search-records]');
    assert.equal(await page.locator('dialog.flow-finder input').inputValue(), 'Basic Module');
    await page.locator('.flow-result[href*="product=basic-module"]').click();
    await page.locator('#product-basic-module.table-active').waitFor();
    await page.keyboard.press('Control+k');
    await page.fill('dialog.flow-finder input', 'February');
    await page.locator('.flow-result[href$="month=2"]').click();
    await page.locator('#sales-summary:has-text("Feb")').waitFor();
    await page.goto(host + '/index.html');
    // The chart chunk restores the selection after the document loads.
    await page.locator('#sales-period:enabled').waitFor();
    assert.equal(await page.inputValue('#sales-period'), '3');
    await checkHeader(page, host);
    assert.deepEqual(errors, []);
    await page.close();
  }
});

async function checkHeader(page, host) {
  const panel = page.locator('[data-feed="notifications"]');
  const bell = page.locator('#navbarNotifications, #notificationDropdown');
  const account = page.locator('#navbarUser, #userDropdown');
  await bell.click();
  await panel.waitFor();
  const bounds = await panel.boundingBox();
  assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= page.viewportSize().width + 1);
  await panel.locator('[data-read-id="account"]').click();
  await page.waitForURL(/index\.html\?tool=team$/);
  assert.equal(await page.locator('#team-menu .active').getAttribute('aria-current'), 'page');
  await page.goto(host + '/index.html');
  assert.equal(await bell.locator('[data-count]').innerText(), '2');
  await bell.click();
  await panel.locator('[data-read-all]').click();
  await page.reload();
  assert.equal(await bell.locator('[data-count]').isVisible(), false);
  await page.locator('#navbarMessages, #messageDropdown').click();
  await page.locator('[data-read-id="launch"]').click();
  await page.waitForURL(/index\.html\?tool=email&thread=launch$/);
  await page.goto(host + '/index.html');
  await account.click();
  await page.locator('[data-native-language]').selectOption('es');
  await page.locator('[data-native-theme]').click();
  await page.reload();
  assert.equal(await page.locator('html').getAttribute('data-bs-theme'), 'dark');
  assert.equal(await page.locator('html').getAttribute('lang'), 'es');
  await page.locator('.legacy-trigger').click();
  await page.locator('#legacy-prefs label:has(input[value="ar"])').click();
  assert.equal(await page.locator('html').getAttribute('dir'), 'rtl');
  await page.locator('#legacy-prefs label:has(input[value="es"])').click();
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('html').getAttribute('dir'), 'ltr');
  const open = page.locator('#search-toggle, [data-bs-target="#searchModal"]');
  if (await open.isVisible()) await open.click();
  const input = page.locator('[data-page-search]:visible');
  await input.fill('zzzmissing');
  await page.locator('.page-results:visible [role="status"]').waitFor();
  const localizedTheme = await page.locator('a[href$="index.html?tool=theme"]').first().innerText();
  assert.ok(localizedTheme.trim().length > 0);
  await input.fill(localizedTheme.trim());
  await input.press('Enter');
  await page.waitForURL(/index\.html\?tool=theme$/);
  assert.equal(await page.locator('html').getAttribute('data-bs-theme'), 'dark');
  assert.equal(await page.locator('html').getAttribute('lang'), 'es');
}

async function checkFormsAndTables(page, host) {
  await page.goto(host + '/forms-basic.html');
  await page.locator('[data-section-search][aria-label]').waitFor();
  await page.fill('#companyName', '<b>Acme</b>');
  await page.fill('#emailInput', 'demo@example.org');
  await page.fill('#passwordInput', 'never-render');
  await page.click('main button[type=submit]');
  const result = page.locator('main form [role=status]:visible');
  assert.match(await result.innerText(), /<b>Acme<\/b>/);
  assert.doesNotMatch(await result.innerText(), /never-render/);
  await page.click('main button[type=reset]');
  assert.equal(await result.count(), 0);
  await page.fill('[data-section-search]', 'company');
  await page.press('[data-section-search]', 'Enter');
  await page.click('main button.list-group-item');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'companyName');
  await page.goto(host + '/forms-advanced.html');
  await page.click('main button[aria-pressed=false]');
  await page.locator('.input-group:has(.fa-eye-slash) input[type=text]').waitFor();
  await page.click('main button[type=submit]');
  await page.locator('main form.was-validated').waitFor();
  await page.goto(host + '/tables-basic.html');
  const sort = page.locator('table thead button').first();
  await sort.press('Enter');
  await sort.press('Space');
  await page.locator('th[aria-sort=descending]').waitFor();
  await page.goto(host + '/tables-data.html');
  const products = page.locator('.datatable-wrapper').last();
  const count = await products.locator('tbody tr').count();
  assert.equal(count, 5);
  const file = page.waitForEvent('download');
  await page.click('.card-header button');
  const rows = (await (await file).createReadStream()).toArray();
  const lines = (await rows).join('').trim().split('\n');
  assert.ok(lines.length > count + 1);
  await products.locator('input').fill('iPhone');
  assert.equal(await products.locator('tbody tr').count(), 1);
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1
    )
  );
  await page.goto(host + '/index.html');
}
