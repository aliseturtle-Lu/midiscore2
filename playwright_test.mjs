import { chromium } from 'playwright';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const midiPath = path.join(__dirname, 'public', '名侦探柯南.mid');

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

// Listen for console messages
const logs = [];
page.on('console', msg => {
  if (msg.type() === 'error') {
    logs.push(`[ERROR] ${msg.text()}`);
  }
});

page.on('pageerror', err => {
  logs.push(`[PAGE ERROR] ${err.message}`);
});

try {
  await page.goto('http://127.0.0.1:3000/', { waitUntil: 'networkidle' });
  console.log('✅ Page loaded');
  
  // Check title
  const title = await page.title();
  console.log('Title:', title);
  
  // Check drop zone is visible
  const dropZone = await page.locator('.drop-zone').isVisible();
  console.log('Drop zone visible:', dropZone);
  
  // Upload the MIDI file
  const fileInput = page.locator('input[type="file"]');
  await page.setInputFiles('input[type="file"]', midiPath);
  console.log('✅ File input set');
  
  // Wait a bit for conversion
  await page.waitForTimeout(5000);
  
  // Check for errors
  const errorEl = await page.locator('.error').textContent().catch(() => null);
  if (errorEl) {
    console.log('❌ Error displayed:', errorEl);
  } else {
    console.log('✅ No error displayed');
  }
  
  // Check if score is rendered
  const scoreVisible = await page.locator('.score-renderer').isVisible().catch(() => false);
  console.log('Score renderer visible:', scoreVisible);
  
  // Check SVG output
  const svgCount = await page.locator('svg').count();
  console.log('SVG elements:', svgCount);
  
  // Console errors
  if (logs.length > 0) {
    console.log('\n❌ Console errors:');
    logs.forEach(l => console.log(' ', l));
  } else {
    console.log('✅ No console errors');
  }
  
} catch(e) {
  console.error('Test failed:', e.message);
} finally {
  await browser.close();
}
