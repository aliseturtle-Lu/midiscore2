import { chromium } from 'playwright';
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
const allLogs = [];
page.on('console', msg => allLogs.push(`[${msg.type()}] ${msg.text()}`));

try {
  await page.goto('http://127.0.0.1:3000/', { waitUntil: 'domcontentloaded', timeout: 10000 });
  await page.waitForTimeout(3000);
  
  // Inject debugging into the page
  await page.evaluate(() => {
    window.fetch('/ultra_mini.xml')
      .then(r => r.text())
      .then(xml => {
        console.log('Fetched XML length:', xml.length);
        console.log('XML preview:', xml.substring(0, 200));
      })
      .catch(e => console.log('Fetch error:', e.message));
  });
  
  await page.waitForTimeout(2000);
  
  // Click button
  await page.click('button');
  await page.waitForTimeout(3000);
  
  const errEl = await page.$('.error');
  if (errEl) {
    const text = await errEl.textContent();
    const innerHTML = await errEl.innerHTML();
    console.log('Error element text:', JSON.stringify(text));
    console.log('Error element HTML:', innerHTML);
  }
  
  console.log('\nAll logs:');
  allLogs.forEach(l => console.log(' ', l));
  
} catch(e) {
  console.error('Failed:', e.message);
} finally {
  await browser.close();
}
