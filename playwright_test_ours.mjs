import { chromium } from 'playwright';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

const logs = [];
page.on('console', msg => {
    logs.push(`[${msg.type().toUpperCase()}] ${msg.text()}`);
});

try {
    await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle', timeout: 10000 });
    console.log('✅ Page loaded');

    // Click "Load Ours" button to test test_ours.xml
    await page.click('button:has-text("Load Ours")');
    console.log('✅ Clicked Load Ours');

    // Wait for rendering
    await page.waitForTimeout(3000);

    // Check if score rendered
    const svgCount = await page.locator('svg').count();
    console.log('SVG elements rendered:', svgCount);

    // Get any error
    const error = await page.locator('.error').textContent().catch(() => null);
    if (error) {
        console.log('❌ Error:', error);
    } else {
        console.log('✅ No error');
    }

    // Print console logs
    console.log('\n--- Console logs ---');
    logs.forEach(l => console.log(l));
    console.log('--- End ---\n');

} catch(e) {
    console.error('Test failed:', e.message);
} finally {
    await browser.close();
}