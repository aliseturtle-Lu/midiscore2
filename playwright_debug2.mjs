import { chromium } from 'playwright';
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
const allLogs = [];
page.on('console', msg => allLogs.push(`[${msg.type()}] ${msg.text()}`));
page.on('pageerror', err => allLogs.push(`[pageerror] ${err.message}`));

try {
  await page.goto('http://127.0.0.1:3000/', { waitUntil: 'domcontentloaded', timeout: 10000 });
  await page.waitForTimeout(3000); // wait for React + OSMD to load
  
  console.log('Before click - error:', !!(await page.$('.error')));
  
  // Click the button
  await page.click('button');
  console.log('Button clicked');
  
  await page.waitForTimeout(5000);
  
  const hasError = !!(await page.$('.error'));
  const errorText = hasError ? await (await page.$('.error')).textContent() : 'none';
  const svgCount = (await page.$$('svg')).length;
  
  console.log('Has error:', hasError, '|', errorText);
  console.log('SVG count:', svgCount);
  console.log('Logs:', allLogs.length);
  allLogs.forEach(l => console.log(' ', l));
  
} catch(e) {
  console.error('Failed:', e.message);
} finally {
  await browser.close();
}
