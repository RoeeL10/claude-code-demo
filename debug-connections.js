const { chromium } = require('playwright-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
chromium.use(StealthPlugin());

(async () => {
  const browser = await chromium.launch({ headless: false, channel: 'chrome', slowMo: 100 });
  const context = await browser.newContext({ locale: 'en-US', viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();

  await page.goto(
    'https://www.kiwi.com/en/search/results/bangkok-thailand/tel-aviv-israel/2026-09-29/no-return?adults=1&cabins=M&stopNumber=1',
    { waitUntil: 'domcontentloaded', timeout: 60000 }
  );
  await page.waitForSelector('[data-test="ResultCardWrapper"], [class*="ResultCard"]', { timeout: 25000 }).catch(() => {});
  await page.waitForTimeout(3000);

  // Dismiss privacy modal
  const privacyModal = page.locator('[aria-label="Privacy settings"]');
  if (await privacyModal.isVisible({ timeout: 2000 }).catch(() => false)) {
    for (const txt of ['Accept all', 'Accept', 'Agree', 'Save settings']) {
      const btn = privacyModal.getByRole('button', { name: txt, exact: false });
      if (await btn.isVisible({ timeout: 1000 }).catch(() => false)) { await btn.click(); break; }
    }
    await page.waitForTimeout(1500);
  }

  // Click Connections
  const connectionsFilter = page.getByText('Connections', { exact: true });
  await connectionsFilter.scrollIntoViewIfNeeded();
  await connectionsFilter.click();
  await page.waitForTimeout(1500);

  // Scroll to bottom of sidebar
  await page.evaluate(() => {
    const sidebar = document.querySelector('[class*="sidebar"], [class*="filter"], .lm\\:sticky, aside');
    if (sidebar) sidebar.scrollTop = sidebar.scrollHeight;
    else window.scrollBy(0, 600);
  });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: 'connections-scrolled.png', fullPage: false });
  console.log('connections-scrolled.png');

  // Print all inputs visible
  const inputs = await page.locator('input').all();
  for (const inp of inputs) {
    const ph = await inp.getAttribute('placeholder').catch(() => '');
    const vis = await inp.isVisible().catch(() => false);
    if (vis) console.log(`Visible input placeholder: "${ph}"`);
  }

  // Print all visible text in sidebar area
  const sidebarText = await page.evaluate(() => {
    const el = document.querySelector('[class*="sidebar"], aside, [class*="SideBar"], [class*="Filters"]');
    return el ? el.innerText.substring(0, 1000) : 'sidebar not found';
  });
  console.log('\nSidebar text:\n', sidebarText);

  await page.waitForTimeout(10000);
  await browser.close();
})();
