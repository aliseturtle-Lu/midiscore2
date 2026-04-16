import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

try {
    await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle', timeout: 10000 });
    console.log('✅ Page loaded');

    // Load the actual MIDI file
    const midiPath = "/Volumes/music/待制作/Ready for play/1星难度-练习关1 C大调音阶.mid";
    await page.setInputFiles('input[type="file"]', midiPath);
    console.log('✅ Set MIDI file');

    // Wait for rendering
    await page.waitForTimeout(5000);

    // Get SVG content
    const svgContent = await page.evaluate(() => {
        const svg = document.querySelector('svg');
        if (svg) {
            return svg.innerHTML;
        }
        return null;
    });

    if (svgContent) {
        console.log('SVG content length:', svgContent.length);
        // Save to file
        fs.writeFileSync('/Users/luyao/midiscore2/tmp/osmd_output.svg', svgContent);
        console.log('Saved SVG to tmp/osmd_output.svg');

        // Also get the musicXML that was generated
        const musicXml = await page.evaluate(() => {
            // Try to get from App state - we can check console logs
            return window._lastMusicXml || null;
        });

        // Get OSMD internal info
        const osmdInfo = await page.evaluate(() => {
            // Access the OSMD instance through the ScoreRenderer
            const container = document.querySelector('.score-renderer');
            if (container && container.__osmd) {
                return {
                    notes: container.__osmd.graphic.notes,
                    measureCount: container.__osmd.graphic.measures.length
                };
            }
            return null;
        });
        console.log('OSMD info:', osmdInfo);

    } else {
        console.log('No SVG found');
    }

    // Get all console errors
    const errors = [];
    page.on('console', msg => {
        if (msg.type() === 'error') {
            errors.push(msg.text());
        }
    });

    // Get page content
    const htmlContent = await page.content();
    console.log('HTML content length:', htmlContent.length);

    // Look for note elements in the page
    const noteCount = await page.evaluate(() => {
        // OSMD renders to SVG with note elements
        const notes = document.querySelectorAll('svg .vfp-note, svg .note, svg [class*="note"]');
        return notes.length;
    });
    console.log('Note elements found:', noteCount);

} catch(e) {
    console.error('Test failed:', e.message);
} finally {
    await browser.close();
}