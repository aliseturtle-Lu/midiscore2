import { chromium } from 'playwright';
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
const allLogs = [];
page.on('console', msg => allLogs.push(`[${msg.type()}] ${msg.text()}`));
page.on('pageerror', err => allLogs.push(`[pageerror] ${err.message}`));

try {
  await page.goto('http://127.0.0.1:3000/', { waitUntil: 'domcontentloaded', timeout: 10000 });
  await page.waitForTimeout(4000);
  
  // Try loading OSMD directly in the page with the ultra_mini XML
  const result = await page.evaluate(async () => {
    try {
      // Get the XML content
      const resp = await fetch('/ultra_mini.xml');
      const xml = await resp.text();
      
      // Check if OpenSheetMusicDisplay is available
      const osmd = new window.OpenSheetMusicDisplay(document.createElement('div'), {
        autoResize: true,
        backend: 'svg',
        drawTitle: false,
      });
      
      await osmd.load(xml);
      await osmd.render();
      
      return { success: true, pages: osmd.totalPages };
    } catch(e) {
      return { 
        success: false, 
        errorMessage: e.message,
        errorName: e.name,
        stack: e.stack ? e.stack.substring(0, 500) : 'no stack'
      };
    }
  });
  
  console.log('Result:', JSON.stringify(result, null, 2));
  console.log('\nLogs:', allLogs.length);
  allLogs.forEach(l => console.log(' ', l));
  
} catch(e) {
  console.error('Failed:', e.message);
} finally {
  await browser.close();
}
