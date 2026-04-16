import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

const logs = [];
page.on('console', msg => {
    logs.push(`[${msg.type().toUpperCase()}] ${msg.text()}`);
});

try {
    await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle', timeout: 10000 });
    console.log('✅ Page loaded on preview');

    // Click "Load Test XML" button
    await page.click('button:has-text("Load Test XML")');
    console.log('✅ Clicked Load Test XML');

    // Wait for rendering
    await page.waitForTimeout(5000);

    // Check score container
    const scoreContainer = await page.locator('.score-container').innerHTML();
    console.log('Score container preview:', scoreContainer.substring(0, 200));

    // Get any error
    const error = await page.locator('.error').textContent().catch(() => null);
    if (error) {
        console.log('❌ Error:', error);
    } else {
        console.log('✅ No error');
    }

    console.log('\n--- Console logs ---');
    logs.forEach(l => console.log(l));

} catch(e) {
    console.error('Test failed:', e.message);
} finally {
    await browser.close();
}