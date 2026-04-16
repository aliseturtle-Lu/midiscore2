import { chromium } from 'playwright';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

try {
    await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle', timeout: 10000 });
    console.log('✅ Page loaded');

    // Load the actual MIDI file
    const midiPath = "/Volumes/music/待制作/Ready for play/1星难度-练习关1 C大调音阶.mid";
    await page.setInputFiles('input[type="file"]', midiPath);
    console.log('✅ Set MIDI file');

    // Wait for rendering
    await page.waitForTimeout(5000);

    // Take screenshot
    await page.screenshot({ path: '/Users/luyao/midiscore2/tmp/screenshot1.png', fullPage: true });
    console.log('✅ Screenshot saved to tmp/screenshot1.png');

    // Get some info about what was rendered
    const svgCount = await page.locator('svg').count();
    console.log('SVG elements:', svgCount);

    // Get the filename displayed
    const fileName = await page.locator('.file-name').textContent().catch(() => null);
    console.log('File name displayed:', fileName);

    // Get any error
    const error = await page.locator('.error').textContent().catch(() => null);
    if (error) {
        console.log('❌ Error:', error);
    }

} catch(e) {
    console.error('Test failed:', e.message);
} finally {
    await browser.close();
}