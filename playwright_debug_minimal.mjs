import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

const logs = [];
page.on('console', msg => {
    logs.push(`[${msg.type().toUpperCase()}] ${msg.text()}`);
});

try {
    await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle', timeout: 10000 });

    // Click "Load Test XML" button
    await page.click('button:has-text("Load Test XML")');
    console.log('Clicked Load Test XML');

    // Wait longer for rendering
    await page.waitForTimeout(5000);

    // Get page content
    const content = await page.content();
    console.log('Page content length:', content.length);

    // Check what's in the score-container
    const scoreContainer = await page.locator('.score-container').innerHTML();
    console.log('Score container content length:', scoreContainer.length);
    console.log('Score container preview:', scoreContainer.substring(0, 500));

    // Look for OSMD specific elements
    const osmdElements = await page.evaluate(() => {
        return {
            svgCount: document.querySelectorAll('svg').length,
            svgContent: document.querySelector('svg')?.innerHTML?.substring(0, 200) || 'none',
            containerClasses: document.querySelector('.score-renderer')?.className || 'none',
            containerHTML: document.querySelector('.score-renderer')?.innerHTML?.substring(0, 500) || 'none'
        };
    });
    console.log('\nOSMD Elements:', JSON.stringify(osmdElements, null, 2));

    console.log('\n--- Console logs ---');
    logs.forEach(l => console.log(l));

} catch(e) {
    console.error('Test failed:', e.message);
} finally {
    await browser.close();
}