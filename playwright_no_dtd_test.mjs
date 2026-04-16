import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

page.on('console', msg => {
    console.log(`[${msg.type().toUpperCase()}] ${msg.text()}`);
});

try {
    await page.goto('http://127.0.0.1:5173/test_osmd_no_dtd.html', { waitUntil: 'networkidle', timeout: 10000 });
    console.log('✅ Page loaded');

    await page.waitForTimeout(3000);

    const result = await page.locator('#result').textContent();
    console.log('\nResult:\n', result);

} catch(e) {
    console.error('Test failed:', e.message);
} finally {
    await browser.close();
}