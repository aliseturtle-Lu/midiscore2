const { Midi } = require('@tonejs/midi');
const fs = require('fs');

const PITCH_CLASSES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const divisions = 480;

const buf = fs.readFileSync('./public/名侦探柯南.mid');
const midi = new Midi(buf.buffer);

console.log('Tracks:', midi.tracks.length);

let maxTicks = 0;
midi.tracks.forEach(track => {
  track.notes.forEach(note => {
    const endTick = note.time + note.duration;
    if (endTick > maxTicks) maxTicks = endTick;
  });
});

console.log('maxTicks:', maxTicks.toFixed(2), 'seconds, totalMeasures:', Math.ceil(maxTicks / 4));

let ok = 0, err = 0;
midi.tracks.forEach((track, ti) => {
  track.notes.forEach(note => {
    try {
      const midiNum = note.midi;
      const octave = Math.floor(midiNum / 12) - 1;
      const pitchClass = PITCH_CLASSES[midiNum % 12];
      if (!pitchClass) throw new Error('pitchClass undefined at midi ' + midiNum);
      const alter = pitchClass.includes('#') ? 1 : 0;
      const duration = Math.round(note.duration * divisions);
      ok++;
    } catch(e) {
      err++;
      if (err <= 3) console.log('ERROR:', e.message);
    }
  });
});

console.log(`\n✅ ${ok} notes processed, ${err} errors`);

// Show sample output
const track1 = midi.tracks[1];
if (track1 && track1.notes.length > 0) {
  const note = track1.notes[0];
  const midiNum = note.midi;
  const octave = Math.floor(midiNum / 12) - 1;
  const pitchClass = PITCH_CLASSES[midiNum % 12];
  const alter = pitchClass.includes('#') ? 1 : 0;
  console.log(`\nSample note: midi=${midiNum}, pitchClass=${pitchClass}, octave=${octave}, alter=${alter}`);
  console.log('MusicXML pitch element:', `<pitch><step>${pitchClass.replace('#','')}</step><alter>${alter}</alter><octave>${octave}</octave></pitch>`);
}
