import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

page.on('console', msg => {
    console.log(`[${msg.type().toUpperCase()}] ${msg.text()}`);
});

try {
    await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle', timeout: 10000 });
    console.log('✅ Page loaded');

    // 使用最简单的XML测试
    const result = await page.evaluate(async () => {
        const container = document.createElement('div');
        container.style.width = '800px';
        container.style.height = '600px';
        document.body.appendChild(container);
        
        // 检查VexFlow是否真的可用
        const vex = window.VexFlow || window.Vex;
        console.log('VexFlow/Vex available:', !!vex);
        console.log('VexFlow keys sample:', vex ? Object.keys(vex).slice(0, 5) : []);
        
        const OSMD = window.opensheetmusicdisplay;
        
        // 最简单的XML
        const simpleXml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/DTD/partwise.dtd">
<score-partwise version="4.0">
  <work><work-title>Test</work-title></work>
  <identification><creator type="composer">Test</creator></identification>
  <parts>
    <part id="P1">
      <measure number="1">
        <attributes>
          <divisions>1</divisions>
          <key><fifths>0</fifths><mode>major</mode></key>
          <time><beats>4</beats><beat-type>4</beat-type></time>
          <clef><sign>G</sign><line>2</line></clef>
        </attributes>
        <note>
          <pitch><step>C</step><octave>4</octave></pitch>
          <duration>4</duration>
          <type>whole</type>
        </note>
      </measure>
    </part>
  </parts>
</score-partwise>`;
        
        try {
            const osmd = new OSMD.OpenSheetMusicDisplay(container, {
                backend: 'svg',
                autoResize: false,
            });
            
            await osmd.load(simpleXml);
            await osmd.render();
            
            return { 
                success: true, 
                svgCount: container.querySelectorAll('svg').length
            };
        } catch (e) {
            return { 
                error: e.message,
                name: e.name,
                stack: e.stack
            };
        }
    });

    console.log('\nResult:', JSON.stringify(result, null, 2));

} catch(e) {
    console.error('Test failed:', e.message);
} finally {
    await browser.close();
}