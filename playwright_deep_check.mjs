import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

page.on('console', msg => {
    console.log(`[${msg.type().toUpperCase()}] ${msg.text()}`);
});

try {
    await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle', timeout: 10000 });
    console.log('✅ Page loaded');

    // 在页面完全加载后检查
    const result = await page.evaluate(() => {
        // 重新检查所有可能的Vex/VexFlow变体
        const results = {
            windowKeys: Object.keys(window).filter(k => 
                k.includes('Vex') || k.includes('vex') || k.includes('Flow')
            ),
            vex: typeof window.Vex,
            vexflow: typeof window.VexFlow,
            vexAll: window.Vex,
            vexflowAll: window.VexFlow,
        };
        
        // 检查VexFlow对象的内容
        const vf = window.VexFlow || window.Vex;
        if (vf) {
            results.vexflowContent = Object.keys(vf).slice(0, 30);
        }
        
        return results;
    });

    console.log('\nDetailed check:', JSON.stringify(result, null, 2));

} catch(e) {
    console.error('Test failed:', e.message);
} finally {
    await browser.close();
}