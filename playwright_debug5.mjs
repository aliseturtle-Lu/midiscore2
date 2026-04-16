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

page.on('pageerror', err => {
    logs.push(`[PAGE ERROR] ${err.message}`);
});

try {
    await page.goto('http://127.0.0.1:5174/', { waitUntil: 'networkidle', timeout: 10000 });
    console.log('✅ Page loaded');

    // Click "Load Ours" to test the existing test_ours.xml
    // First let's just load the fixed XML we created
    const fileInput = page.locator('input[type="file"]');
    const fixedXmlPath = path.join(__dirname, 'public', 'test_debug_fixed.xml');

    // Set the file directly
    await page.setInputFiles('input[type="file"]', fixedXmlPath);
    console.log('✅ Set fixed XML file');

    // Wait for conversion and rendering
    await page.waitForTimeout(3000);

    // Check if score rendered
    const scoreContainer = await page.locator('.score-container').count();
    console.log('Score container count:', scoreContainer);

    // Check for SVG elements (OSMD renders to SVG)
    const svgCount = await page.locator('svg').count();
    console.log('SVG elements rendered:', svgCount);

    // Get any error displayed
    const errorEl = await page.locator('.error').textContent().catch(() => null);
    if (errorEl) {
        console.log('❌ Error:', errorEl);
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