import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

page.on('console', msg => {
    console.log(`[${msg.type().toUpperCase()}] ${msg.text()}`);
});

try {
    await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle', timeout: 10000 });
    console.log('✅ Page loaded');

    // Check if OSMD is loaded
    const osmdStatus = await page.evaluate(() => {
        const OSMD = window.opensheetmusicdisplay;
        return {
            exists: !!OSMD,
            hasOpenSheetMusicDisplay: OSMD ? !!OSMD.OpenSheetMusicDisplay : false,
            osmdKeys: OSMD ? Object.keys(OSMD).slice(0, 10) : [],
            windowKeys: Object.keys(window).filter(k => k.toLowerCase().includes('opensheet') || k.toLowerCase().includes('music') || k.toLowerCase().includes('osmd')).slice(0, 10)
        };
    });

    console.log('\nOSMD Status:', JSON.stringify(osmdStatus, null, 2));

} catch(e) {
    console.error('Test failed:', e.message);
} finally {
    await browser.close();
}