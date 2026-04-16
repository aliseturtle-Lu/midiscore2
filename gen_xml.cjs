const { Midi } = require('@tonejs/midi');
const fs = require('fs');

const buf = fs.readFileSync('./public/名侦探柯南.mid');
const midi = new Midi(buf.buffer);

const PITCH_TABLE = [
  ['C', 0], ['C#', 1], ['D', 0], ['D#', 1],
  ['E', 0], ['F', 0], ['F#', 1], ['G', 0],
  ['G#', 1], ['A', 0], ['A#', 1], ['B', 0],
];
const FLAT_PITCH_TABLE = [
  ['C', 0], ['D', -1], ['D', 0], ['E', -1],
  ['E', 0], ['F', 0], ['F', -1], ['G', 0],
  ['A', -1], ['A', 0], ['B', -1], ['B', 0],
];

function midiToPitch(midiNum, useFlats = false) {
  const table = useFlats ? FLAT_PITCH_TABLE : PITCH_TABLE;
  const [step, alter] = table[midiNum % 12];
  const octave = Math.floor(midiNum / 12) - 1;
  return { step, alter, octave };
}

const ppq = midi.header.ppq || 480;
const divisions = ppq;
const ticksPerMeasure = ppq * 4;

let maxTicks = 0;
midi.tracks.forEach(track => {
  track.notes.forEach(note => {
    const endTick = note.ticks + note.durationTicks;
    if (endTick > maxTicks) maxTicks = endTick;
  });
});

const totalMeasures = Math.max(1, Math.ceil(maxTicks / ticksPerMeasure));
console.log('PPQ:', ppq, 'ticksPerMeasure:', ticksPerMeasure, 'maxTicks:', maxTicks, 'totalMeasures:', totalMeasures);

const partsXml = midi.tracks
  .filter(track => track.notes.length > 0)
  .map((track, partIndex) => {
    const partId = `P${partIndex + 1}`;
    const measureMap = new Map();
    track.notes.forEach(note => {
      const measureNum = Math.floor(note.ticks / ticksPerMeasure) + 1;
      if (!measureMap.has(measureNum)) measureMap.set(measureNum, []);
      measureMap.get(measureNum).push(note);
    });
    measureMap.forEach(notes => notes.sort((a, b) => a.ticks - b.ticks));

    const measures = [];
    for (let m = 1; m <= totalMeasures; m++) {
      const measureNotes = measureMap.get(m) || [];
      const attrsXml = m === 1
        ? `\n      <attributes><divisions>${divisions}</divisions><key><fifths>0</fifths><mode>major</mode></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>`
        : '';
      const notesXml = measureNotes.map(note => {
        const { step, alter, octave } = midiToPitch(note.midi, true);
        return `\n        <note><pitch><step>${step}</step><alter>${alter}</alter><octave>${octave}</octave></pitch><duration>${note.durationTicks}</duration><type>quarter</type></note>`;
      }).join('');
      measures.push(`\n    <measure number="${m}">${attrsXml}${notesXml}\n    </measure>`);
    }
    return `\n  <part id="${partId}">${measures.join('')}\n  </part>`;
  }).join('');

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/DTD/partwise.dtd">
<score-partwise version="4.0">
  <work><work-title>MIDI Conversion</work-title></work>
  <identification><creator type="composer">MIDI Converter</creator></identification>
  <part-list>${midi.tracks.filter(t => t.notes.length > 0).map((_, i) => `\n    <score-part id="P${i + 1}" />`).join('')}
  </part-list>
  <parts>${partsXml}
  </parts>
</score-partwise>`;

fs.writeFileSync('/tmp/test_output2.xml', xml);
console.log('XML size:', xml.length, 'bytes');

// Sample
const firstPartStart = xml.indexOf('<part id="P1"');
console.log('\nFirst 1500 chars of XML:\n', xml.substring(firstPartStart, firstPartStart + 1500));
