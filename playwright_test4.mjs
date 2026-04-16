import { chromium } from 'playwright';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const midiPath = path.join(__dirname, 'public', 'conan.mid');

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext();
const page = await context.newPage();

const logs = [];
page.on('console', msg => {
  if (msg.type() === 'error') logs.push(`[ERROR] ${msg.text()}`);
});
page.on('pageerror', err => logs.push(`[PAGE ERROR] ${err.message}`));

try {
  await page.goto('http://127.0.0.1:3000/', { waitUntil: 'domcontentloaded', timeout: 10000 });
  await page.waitForTimeout(3000);
  console.log('App loaded, drop zone:', !!(await page.$('.drop-zone')));
  
  // Read MIDI file and dispatch drop event with file
  const midiData = fs.readFileSync(midiPath);
  
  await page.evaluate((midiPath) => {
    // Use fetch to get the file from the server (same origin)
    return fetch('/conan.mid')
      .then(r => r.arrayBuffer())
      .then(arrayBuffer => {
        const file = new File([arrayBuffer], 'conan.mid', { type: 'audio/midi' });
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(file);
        const dropZone = document.querySelector('.drop-zone');
        dropZone.dispatchEvent(new DragEvent('drop', { dataTransfer, bubbles: true }));
      });
  }, midiPath);
  
  console.log('Drop event sent, waiting...');
  await page.waitForTimeout(10000);
  
  const errorEl = await page.$('.error');
  const errorText = errorEl ? await errorEl.textContent() : null;
  console.log(errorText ? 'ERROR: ' + errorText : 'No error displayed');
  
  const svgCount = (await page.$$('svg')).length;
  console.log('SVG elements:', svgCount);
  
  if (logs.length) { console.log('\nErrors:'); logs.forEach(l => console.log(' ', l)); }
  else console.log('No console errors');
  
} catch(e) {
  console.error('Failed:', e.message);
} finally {
  await browser.close();
}
