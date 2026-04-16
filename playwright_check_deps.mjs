import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

page.on('console', msg => {
    console.log(`[${msg.type().toUpperCase()}] ${msg.text()}`);
});

try {
    await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle', timeout: 10000 });
    console.log('✅ Page loaded');

    // 检查所有依赖是否正确加载
    const checkResult = await page.evaluate(() => {
        const results = {
            opensheetmusicdisplay: !!window.opensheetmusicdisplay,
            OpenSheetMusicDisplay: !!window.opensheetmusicdisplay?.OpenSheetMusicDisplay,
            vexflow: !!window.VexFlow,
            vexflowVersion: window.VexFlow?.VERSION || 'not found',
            osmdVersion: window.opensheetmusicdisplay?.version || 'not found',
            modules: []
        };
        
        // 检查OSMD模块
        const osmd = window.opensheetmusicdisplay;
        if (osmd) {
            results.modules = Object.keys(osmd).slice(0, 20);
        }
        
        // 检查VexFlow
        if (window.VexFlow) {
            results.vexflowKeys = Object.keys(window.VexFlow).slice(0, 10);
        }
        
        // 尝试直接访问MusicSheetReader
        if (osmd && osmd.MusicSheetReader) {
            results.hasMusicSheetReader = true;
        }
        
        return results;
    });

    console.log('\nDependency Check:', JSON.stringify(checkResult, null, 2));

} catch(e) {
    console.error('Test failed:', e.message);
} finally {
    await browser.close();
}