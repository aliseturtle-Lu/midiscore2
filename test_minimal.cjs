// Minimal MusicXML that should definitely work with OSMD
const minimalXml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/DTD/partwise.dtd">
<score-partwise version="4.0">
  <work><work-title>Test</work-title></work>
  <identification><creator type="composer">Test</creator></identification>
  <parts>
    <part id="P1">
      <measure number="1">
        <attributes>
          <divisions>480</divisions>
          <key><fifths>0</fifths><mode>major</mode></key>
          <time><beats>4</beats><beat-type>4</beat-type></time>
          <clef><sign>G</sign><line>2</line></clef>
        </attributes>
        <note><pitch><step>C</step><alter>0</alter><octave>4</octave></pitch><duration>480</duration><type>quarter</type></note>
        <note><pitch><step>D</step><alter>0</alter><octave>4</octave></pitch><duration>480</duration><type>quarter</type></note>
      </measure>
    </part>
  </parts>
</score-partwise>`;

const fs = require('fs');
fs.writeFileSync('./public/test_minimal.xml', minimalXml);
console.log('Minimal XML written:', minimalXml.length, 'bytes');
