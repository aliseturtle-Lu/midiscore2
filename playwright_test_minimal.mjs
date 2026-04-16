import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

try {
    await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle', timeout: 10000 });
    console.log('✅ Page loaded');

    // Click "Load Test XML" button to test test_minimal.xml
    await page.click('button:has-text("Load Test XML")');
    console.log('✅ Clicked Load Test XML');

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

} catch(e) {
    console.error('Test failed:', e.message);
} finally {
    await browser.close();
}