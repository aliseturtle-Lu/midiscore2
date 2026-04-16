import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

page.on('console', msg => {
    console.log(`[${msg.type().toUpperCase()}] ${msg.text()}`);
});

try {
    await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle', timeout: 10000 });
    console.log('✅ Page loaded');

    const result = await page.evaluate(() => {
        const vexflow = window.VexFlow;
        const vex = window.Vex;
        
        return {
            vexflowSameAsVex: vexflow === vex,
            vexflowKeys: vexflow ? Object.keys(vexflow).slice(0, 10) : [],
            vexKeys: vex ? Object.keys(vex).slice(0, 10) : [],
            vexflowVersion: vexflow?.VERSION || vexflow?.version || 'unknown',
            vexVersion: vex?.VERSION || vex?.version || 'unknown',
        };
    });

    console.log('\nResult:', JSON.stringify(result, null, 2));

} catch(e) {
    console.error('Test failed:', e.message);
} finally {
    await browser.close();
}