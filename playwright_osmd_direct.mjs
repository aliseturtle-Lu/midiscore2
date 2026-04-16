import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

page.on('console', msg => {
    console.log(`[${msg.type().toUpperCase()}] ${msg.text()}`);
});

try {
    // Go to the app first to load OSMD
    await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle', timeout: 10000 });
    console.log('✅ Page loaded');

    // Try to load OSMD directly with test_minimal.xml
    const result = await page.evaluate(async () => {
        const container = document.createElement('div');
        document.body.appendChild(container);
        
        const OSMD = window.opensheetmusicdisplay;
        if (!OSMD || !OSMD.OpenSheetMusicDisplay) {
            return { error: 'OSMD not loaded' };
        }

        try {
            const osmd = new OSMD.OpenSheetMusicDisplay(container, {
                autoResize: true,
                backend: 'svg',
            });
            
            // Fetch the XML
            const resp = await fetch('/test_minimal.xml');
            const xml = await resp.text();
            
            console.log('Fetched XML length:', xml.length);
            console.log('XML preview:', xml.substring(0, 200));
            
            // Load it
            await osmd.load(xml);
            await osmd.render();
            
            return { success: true, svgCount: container.querySelectorAll('svg').length };
        } catch (e) {
            return { error: e.message, stack: e.stack };
        }
    });

    console.log('\nResult:', JSON.stringify(result, null, 2));

} catch(e) {
    console.error('Test failed:', e.message);
} finally {
    await browser.close();
}