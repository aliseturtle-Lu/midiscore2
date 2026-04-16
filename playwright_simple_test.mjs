import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

page.on('console', msg => {
    console.log(`[${msg.type().toUpperCase()}] ${msg.text()}`);
});

try {
    await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle', timeout: 10000 });
    console.log('✅ Page loaded');

    // 直接在页面上测试最简单的加载方式
    const result = await page.evaluate(async () => {
        const container = document.createElement('div');
        container.style.width = '800px';
        container.style.height = '600px';
        document.body.appendChild(container);
        
        const OSMD = window.opensheetmusicdisplay;
        
        // 最简单的XML - 只有一个音符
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
            
            console.log('OSMD created');
            console.log('XML length:', simpleXml.length);
            
            // 尝试不同的加载方式
            await osmd.load(simpleXml);
            console.log('Loaded successfully');
            
            await osmd.render();
            console.log('Rendered successfully');
            
            return { 
                success: true, 
                svgCount: container.querySelectorAll('svg').length,
                containerHTML: container.innerHTML.substring(0, 200)
            };
        } catch (e) {
            return { 
                error: e.message,
                stack: e.stack.substring(0, 500)
            };
        }
    });

    console.log('\nResult:', JSON.stringify(result, null, 2));

} catch(e) {
    console.error('Test failed:', e.message);
} finally {
    await browser.close();
}