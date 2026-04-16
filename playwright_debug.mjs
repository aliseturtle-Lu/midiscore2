import { chromium } from 'playwright';
import { fileURLToPath } from 'url';
import path from 'path';
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

// Capture ALL console messages
const allLogs = [];
page.on('console', msg => allLogs.push(`[${msg.type()}] ${msg.text()}`));
page.on('pageerror', err => allLogs.push(`[pageerror] ${err.message}`));
page.on('requestfailed', req => allLogs.push(`[req-fail] ${req.url()}: ${req.failure()?.errorText}`));

try {
  // Test 1: Load the React app with ultra_mini XML directly embedded
  await page.goto('http://127.0.0.1:3000/', { waitUntil: 'domcontentloaded', timeout: 10000 });
  await page.waitForTimeout(5000);
  
  // Check what OSMD version is loaded
  const osmdVersion = await page.evaluate(() => {
    try {
      // Check if OSMD is available in the bundle
      return typeof window !== 'undefined' ? 'window exists' : 'no window';
    } catch(e) { return 'error: ' + e.message; }
  });
  console.log('Window check:', osmdVersion);
  
  // Check if the app rendered anything
  const bodyHTML = await page.evaluate(() => document.body.innerHTML.substring(0, 500));
  console.log('Body HTML:', bodyHTML);
  
  // Try to see what musicXml state is set to
  const hasError = await page.evaluate(() => !!document.querySelector('.error'));
  console.log('Has error element:', hasError);
  
  const hasScore = await page.evaluate(() => !!document.querySelector('.score-renderer svg'));
  console.log('Has SVG score:', hasScore);
  
  console.log('\nAll logs (' + allLogs.length + '):');
  allLogs.slice(0, 20).forEach(l => console.log(' ', l));
  
} catch(e) {
  console.error('Failed:', e.message);
} finally {
  await browser.close();
}
