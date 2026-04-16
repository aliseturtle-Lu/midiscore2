// Generate minimal Conan XML without <type> element
const { Midi } = require('@tonejs/midi');
const fs = require('fs');
const buf = fs.readFileSync('./public/conan.mid');
const midi = new Midi(buf.buffer);

const FLAT_PITCH_TABLE = [
  ['C', 0], ['D', -1], ['D', 0], ['E', -1],
  ['E', 0], ['F', 0], ['F', -1], ['G', 0],
  ['A', -1], ['A', 0], ['B', -1], ['B', 0],
];

const ppq = midi.header.ppq || 480;
const ticksPerMeasure = ppq * 4;
const track = midi.tracks.find(t => t.notes.length > 0);
const shortNotes = track.notes.slice(0, 30);
const maxTick = Math.max(...shortNotes.map(n => n.ticks + n.durationTicks));
const totalMeasures = Math.max(1, Math.ceil(maxTick / ticksPerMeasure));

const measureMap = new Map();
shortNotes.forEach(note => {
  const m = Math.floor(note.ticks / ticksPerMeasure) + 1;
  if (!measureMap.has(m)) measureMap.set(m, []);
  measureMap.get(m).push(note);
});

const partsXml = [];
for (let m = 1; m <= totalMeasures; m++) {
  const measureNotes = measureMap.get(m) || [];
  const attrs = m === 1
    ? `\n        <attributes><divisions>${ppq}</divisions><key><fifths>0</fifths><mode>major</mode></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>`
    : '';
  const notesXml = measureNotes.map(note => {
    const [step, alter] = FLAT_PITCH_TABLE[note.midi % 12];
    const octave = Math.floor(note.midi / 12) - 1;
    return `\n      <note><pitch><step>${step}</step><alter>${alter}</alter><octave>${octave}</octave></pitch><duration>${note.durationTicks}</duration></note>`;
  }).join('');
  partsXml.push(`\n    <measure number="${m}">${attrs}${notesXml}\n    </measure>`);
}

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/DTD/partwise.dtd">
<score-partwise version="4.0">
  <work><work-title>Conan Test</work-title></work>
  <identification><creator type="composer">Test</creator></identification>
  <parts>
    <part id="P1">${partsXml.join('')}
    </part>
  </parts>
</score-partwise>`;

fs.writeFileSync('./public/conan_mini.xml', xml);
console.log('Done, size:', xml.length);
// Show first note
const first = xml.indexOf('<note>');
console.log('First note:', xml.substring(first, xml.indexOf('</note>', first) + 8));
