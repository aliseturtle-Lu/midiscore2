import { chromium } from 'playwright';
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
const allLogs = [];
page.on('console', msg => allLogs.push(`[${msg.type()}] ${msg.text()}`));
page.on('pageerror', err => allLogs.push(`[pageerror] ${err.message}`));

try {
  await page.goto('http://127.0.0.1:3000/', { waitUntil: 'domcontentloaded', timeout: 10000 });
  await page.waitForTimeout(4000);
  
  // Get the XML
  const xml = await page.evaluate(async () => {
    const r = await fetch('/ultra_mini.xml');
    return r.text();
  });
  console.log('XML:', xml.length, 'bytes');
  
  // Click button to trigger OSMD load
  await page.click('button');
  await page.waitForTimeout(3000);
  
  // Get full error info
  const errorInfo = await page.evaluate(() => {
    const el = document.querySelector('.score-error p') || document.querySelector('.score-error') || document.querySelector('.error');
    if (!el) return 'no error element found';
    return { text: el.textContent, html: el.innerHTML };
  });
  
  console.log('\nError element:', JSON.stringify(errorInfo));
  console.log('\nAll logs (' + allLogs.length + '):');
  allLogs.slice(0, 30).forEach(l => console.log(' ', l));
  
} catch(e) {
  console.error('Failed:', e.message);
} finally {
  await browser.close();
}
