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
    // Check which port is available
    let port = 5173;
    try {
        await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle', timeout: 2000 });
    } catch {
        port = 5174;
    }

    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle', timeout: 10000 });
    console.log(`✅ Page loaded on port ${port}`);

    // Load the actual MIDI file
    const midiPath = "/Volumes/music/待制作/Ready for play/1星难度-练习关1 C大调音阶.mid";
    await page.setInputFiles('input[type="file"]', midiPath);
    console.log('✅ Set MIDI file');

    // Wait for conversion and rendering
    await page.waitForTimeout(5000);

    // Take screenshot
    await page.screenshot({ path: '/Users/luyao/midiscore2/tmp/screenshot_fixed.png', fullPage: true });
    console.log('✅ Screenshot saved');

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