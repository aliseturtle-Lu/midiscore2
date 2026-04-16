import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

page.on('console', msg => {
    console.log(`[${msg.type().toUpperCase()}] ${msg.text()}`);
});

try {
    await page.goto('http://127.0.0.1:5173/test_osmd_vexflow_cdn.html', { waitUntil: 'networkidle', timeout: 15000 });
    await page.waitForTimeout(5000);

    const check = await page.evaluate(() => {
        return {
            vex: !!window.Vex,
            vexVersion: window.Vex?.VERSION || 'unknown',
            vexflow: !!window.VexFlow,
            osmd: !!window.opensheetmusicdisplay,
            allWindowKeys: Object.keys(window).filter(k => 
                k.toLowerCase().includes('vex') || 
                k.toLowerCase().includes('osmd') ||
                k.toLowerCase().includes('music')
            )
        };
    });

    console.log('\nCheck:', JSON.stringify(check, null, 2));

} catch(e) {
    console.error('Test failed:', e.message);
} finally {
    await browser.close();
}