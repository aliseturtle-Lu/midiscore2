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
    await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle', timeout: 10000 });
    console.log('✅ Page loaded');

    // Load the actual MIDI file
    const midiPath = "/Volumes/music/待制作/Ready for play/1星难度-练习关1 C大调音阶.mid";
    const fileInput = page.locator('input[type="file"]');

    await page.setInputFiles('input[type="file"]', midiPath);
    console.log('✅ Set MIDI file');

    // Wait for conversion and rendering
    await page.waitForTimeout(5000);

    // Check if score rendered
    const scoreContainer = await page.locator('.score-container').count();
    console.log('Score container count:', scoreContainer);

    // Check for SVG elements (OSMD renders to SVG)
    const svgCount = await page.locator('svg').count();
    console.log('SVG elements rendered:', svgCount);

    // Get any error displayed
    const errorEl = await page.locator('.error').textContent().catch(() => null);
    if (errorEl) {
        console.log('❌ Error displayed:', errorEl);
    }

    const loadingEl = await page.locator('.loading').textContent().catch(() => null);
    if (loadingEl) {
        console.log('Loading:', loadingEl);
    }

    // Print console logs
    console.log('\n--- Console logs (first 20) ---');
    logs.slice(0, 20).forEach(l => console.log(l));
    if (logs.length > 20) {
        console.log(`... and ${logs.length - 20} more`);
    }
    console.log('--- End ---\n');

} catch(e) {
    console.error('Test failed:', e.message);
} finally {
    await browser.close();
}