import { chromium } from 'playwright';
import { fileURLToPath } from 'url';
import path from 'path';
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

const logs = [];
page.on('console', msg => {
  if (msg.type() === 'error') logs.push(`[ERROR] ${msg.text()}`);
  if (msg.type() === 'log') logs.push(`[LOG] ${msg.text()}`);
});
page.on('pageerror', err => logs.push(`[PAGE ERROR] ${err.message}`));

try {
  await page.goto('http://127.0.0.1:3000/', { waitUntil: 'domcontentloaded', timeout: 10000 });
  await page.waitForTimeout(4000); // Wait for React to mount + OSMD to load
  console.log('App loaded');
  
  // Check if "Load Test XML" button exists
  const btn = await page.$('button');
  console.log('Button found:', !!btn);
  if (btn) {
    await btn.click();
    console.log('Button clicked');
  }
  
  await page.waitForTimeout(8000);
  
  const errorEl = await page.$('.error');
  const errorText = errorEl ? await errorEl.textContent() : null;
  console.log(errorText ? '❌ App error: ' + errorText : '✅ No app error');
  
  const svgCount = (await page.$$('svg')).length;
  console.log('SVG elements:', svgCount);
  
  console.log('\nAll logs:');
  logs.forEach(l => console.log(' ', l));
  
} catch(e) {
  console.error('Failed:', e.message);
} finally {
  await browser.close();
}
