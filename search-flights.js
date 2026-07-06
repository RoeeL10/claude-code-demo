const { chromium } = require('playwright-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
chromium.use(StealthPlugin());

(async () => {
  const browser = await chromium.launch({ headless: false, channel: 'chrome', slowMo: 80 });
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
    for (const txt of ['Accept all', 'Accept', 'Agree']) {
      const btn = privacyModal.getByRole('button', { name: txt, exact: false });
      if (await btn.isVisible({ timeout: 1000 }).catch(() => false)) { await btn.click(); break; }
    }
    await page.waitForTimeout(1500);
  }

  // Scroll to load more results
  for (let i = 0; i < 8; i++) {
    await page.evaluate(() => window.scrollBy(0, 800));
    await page.waitForTimeout(400);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(500);

  // Find cheapest Dubai card (₪1,945)
  const cards = await page.locator('[data-test="ResultCardWrapper"], [class*="ResultCard"]').all();
  let dubaiCard = null;
  for (const card of cards) {
    const txt = await card.innerText().catch(() => '');
    if (txt.includes('Dubai') && txt.includes('1,945')) { dubaiCard = card; break; }
  }
  // Fallback: first Dubai card
  if (!dubaiCard) {
    for (const card of cards) {
      const txt = await card.innerText().catch(() => '');
      if (txt.includes('Dubai')) { dubaiCard = card; break; }
    }
  }

  if (dubaiCard) {
    await dubaiCard.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);

    // Click Select button inside the card
    const selectBtn = dubaiCard.getByRole('button', { name: 'Select' });
    await selectBtn.click({ force: true });
    await page.waitForTimeout(3000);

    // If Trip details modal opened, click "Continue" (Basic option)
    const modal = page.locator('[data-test="PrebookingModal"]');
    if (await modal.isVisible({ timeout: 3000 }).catch(() => false)) {
      console.log('Trip details modal open — clicking Continue (Basic)...');
      // Click the Basic / cheaper Continue button
      // "Continue for ₪ X" — take the last (cheaper Basic) button
      const btns = await modal.getByRole('button').all();
      const continueBtn = btns.filter ? btns[btns.length - 1] : btns.pop();
      await continueBtn.click({ force: true });
      await page.waitForTimeout(4000);
    }

    await page.screenshot({ path: 'booking-final.png' });
    console.log('Booking page open! Screenshot: booking-final.png');
  }

  // Keep browser open for user to interact
  console.log('\nBrowser is open — complete the booking yourself.');
  await page.waitForTimeout(300000); // 5 minutes
  await browser.close();
})();
