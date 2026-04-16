import { chromium } from 'playwright';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

// Listen for console messages
const logs = [];
page.on('console', msg => {
    logs.push(`[${msg.type().toUpperCase()}] ${msg.text()}`);
});

page.on('pageerror', err => {
    logs.push(`[PAGE ERROR] ${err.message}`);
});

try {
    await page.goto('http://127.0.0.1:5174/', { waitUntil: 'networkidle', timeout: 10000 });
    console.log('✅ Page loaded');

    // Check drop zone is visible
    const dropZone = await page.locator('.drop-zone').isVisible();
    console.log('Drop zone visible:', dropZone);

    // Load the debug XML we generated
    const debugXmlPath = path.join(__dirname, 'tmp', 'debug_output.xml');
    const fileInput = page.locator('input[type="file"]');

    // Actually, let's try loading the debug XML through the app
    // Since the app uses drag & drop, let's check if we can access the page and run JS
    const scoreRendererExists = await page.locator('.score-renderer').count();
    console.log('Score renderer element count:', scoreRendererExists);

    // Let's check console logs first
    console.log('\n--- Console logs ---');
    logs.forEach(l => console.log(l));
    console.log('--- End console logs ---\n');

} catch(e) {
    console.error('Test failed:', e.message);
} finally {
    await browser.close();
}