import { chromium } from 'playwright';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

const logs = [];
page.on('console', msg => {
  if (msg.type() === 'error') logs.push(`[ERROR] ${msg.text()}`);
});
page.on('pageerror', err => logs.push(`[PAGE ERROR] ${err.message}`));

try {
  // Test 1: Load the app
  await page.goto('http://127.0.0.1:3000/', { waitUntil: 'networkidle' });
  console.log('✅ App loaded');
  
  // Test 2: Upload the Conan MIDI file
  const midiPath = path.join(__dirname, 'public', 'conan.mid');
  await page.setInputFiles('input[type="file"]', midiPath);
  console.log('✅ File input set to conan.mid');
  
  // Wait for conversion and rendering
  await page.waitForTimeout(8000);
  
  // Check for errors
  const errorEl = await page.locator('.error').textContent().catch(() => null);
  if (errorEl) {
    console.log('❌ Error:', errorEl);
  } else {
    console.log('✅ No error displayed');
  }
  
  // Check SVG
  const svgCount = await page.locator('svg').count();
  console.log('SVG count:', svgCount);
  
  // Check for score renderer content
  const rendererHtml = await page.locator('.score-renderer').innerHTML().catch(() => 'not found');
  console.log('Score renderer HTML length:', rendererHtml.length);
  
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
