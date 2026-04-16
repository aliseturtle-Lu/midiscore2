import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

const responses = [];
page.on('response', response => {
    const url = response.url();
    if (url.includes('vexflow') || url.includes('opensheetmusic')) {
        responses.push({ url: url.substring(0, 80), status: response.status() });
    }
});

page.on('console', msg => {
    console.log(`[${msg.type().toUpperCase()}] ${msg.text()}`);
});

try {
    await page.goto('http://127.0.0.1:5173/test_osmd_vexflow_cdn.html', { waitUntil: 'networkidle', timeout: 20000 });
    await page.waitForTimeout(5000);

    console.log('\n--- Network responses for VexFlow/OSMD ---');
    responses.forEach(r => console.log(`${r.status} ${r.url}`));
    console.log('--- End ---\n');

    const result = await page.locator('#result').textContent();
    console.log('\nResult:\n', result);

} catch(e) {
    console.error('Test failed:', e.message);
} finally {
    await browser.close();
}