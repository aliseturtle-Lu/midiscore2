import { chromium } from 'playwright';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext();
const page = await context.newPage();

const logs = [];
page.on('console', msg => logs.push(`[${msg.type()}] ${msg.text()}`));
page.on('pageerror', err => logs.push(`[PAGE ERROR] ${err.message}`));

try {
  // Test 1: Load the test page
  await page.goto('http://127.0.0.1:3000/test_page.html', { waitUntil: 'networkidle', timeout: 10000 });
  console.log('✅ Test page loaded');
  
  // Click Load Minimal XML
  await page.click('#loadMinimal');
  await page.waitForTimeout(3000);
  console.log('✅ Minimal XML test done');
  console.log('Log:', logs.slice(-5).join('\n'));
  logs.length = 0;
  
  // Click Load Conan XML
  await page.click('#loadConan');
  await page.waitForTimeout(10000);
  console.log('✅ Conan XML test done');
  console.log('Log:', logs.slice(-10).join('\n'));
  
} catch(e) {
  console.error('Test failed:', e.message);
  console.log('Logs:', logs);
} finally {
  await browser.close();
}
