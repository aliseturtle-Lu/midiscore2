import { Midi } from '@tonejs/midi';
import { EmptyFileError, FileTooLargeError, MidiParseError, ConversionError, MAX_FILE_SIZE } from '../utils/errors';

// Pitch class table: midi % 12 -> [step name, alter]
const PITCH_TABLE: [string, number][] = [
  ['C', 0], ['C', 1], ['D', 0], ['D', 1],
  ['E', 0], ['F', 0], ['F', 1], ['G', 0],
  ['G', 1], ['A', 0], ['A', 1], ['B', 0],
];

// Map key name to MusicXML <fifths> value.
// keySignatureKeys order: Cb(-7) Gb(-6) Db(-5) Ab(-4) Eb(-3) Bb(-2) F(-1) C(0) G(1) D(2) A(3) E(4) B(5) F#(6) C#(7)
const KEY_TO_FIFTHS: Record<string, number> = {
  'Cb': -7, 'Gb': -6, 'Db': -5, 'Ab': -4, 'Eb': -3, 'Bb': -2, 'F': -1,
  'C': 0,
  'G': 1, 'D': 2, 'A': 3, 'E': 4, 'B': 5, 'F#': 6, 'C#': 7,
};

function midiToPitch(midi: number): { step: string; alter: number; octave: number } {
  const [step, alter] = PITCH_TABLE[midi % 12];
  const octave = Math.floor(midi / 12) - 1;
  return { step, alter, octave };
}

// A single note value segment: type name, whether dotted, and its tick duration
interface NoteSegment {
  type: string;
  dots: number;   // 0 = plain, 1 = dotted, 2 = double-dotted
  ticks: number;  // exact tick count this segment spans
}

// Base note types from longest to shortest, with their tick multiplier relative to a quarter note
const BASE_NOTE_TYPES: { type: string; multiplier: number }[] = [
  { type: 'whole',   multiplier: 4 },
  { type: 'half',    multiplier: 2 },
  { type: 'quarter', multiplier: 1 },
  { type: 'eighth',  multiplier: 0.5 },
  { type: '16th',    multiplier: 0.25 },
  { type: '32nd',    multiplier: 0.125 },
  { type: '64th',    multiplier: 0.0625 },
  { type: '128th',   multiplier: 0.03125 },
];

/**
 * Determine if a note should be beamed based on its type and dot count.
 * OSMD only accepts beams on notes shorter than a quarter note, and
 * double-dotted or dotted 16ths should not be beamed.
 */
function isBeamedNote(noteType: string, dots: number): boolean {
  if (dots > 0) return false;
  return noteType === 'eighth' || noteType === '16th' || noteType === '32nd' || noteType === '64th';
}

/**
 * Quantize a tick duration to the nearest snap grid point.
 * Only snaps when the deviation is within 2% of the snap grid (tight tolerance),
 * to handle MIDI timing imprecision without distorting genuinely non-grid durations.
 *
 * @param ticks     Raw tick duration from MIDI
 * @param divisions Ticks per quarter note (PPQ)
 * @param snapGrid  Snap resolution in ticks; defaults to divisions/8 (eighth-note grid)
 * @returns         Quantized tick count, or the original value if outside tolerance
 */
function quantizeTicks(ticks: number, divisions: number, snapGrid?: number): number {
  const grid = snapGrid ?? Math.round(divisions / 8);
  if (grid <= 0) return ticks;

  const quantized = Math.round(ticks / grid) * grid;
  const tolerance = grid * 0.02;

  return Math.abs(ticks - quantized) <= tolerance ? quantized : ticks;
}

/**
 * Decompose a tick duration into a sequence of NoteSegments.
 * Uses dotted notes (1 dot = 1.5×, 2 dots = 1.75×) and multiple tied values
 * to exactly represent arbitrary durations.
 *
 * The first segment becomes the note head; subsequent segments are tied.
 * For rests, all segments are emitted as separate rest elements (no ties).
 */
function decomposeTicks(ticks: number, divisions: number): NoteSegment[] {
  const quarterTicks = divisions; // ticks per quarter note
  const result: NoteSegment[] = [];
  ticks = quantizeTicks(ticks, divisions);
  let remaining = Math.round(ticks);

  // Standard durations for rounding (ticks with at most 2 dots, no ties needed)
  const standardDurations = [
    { type: 'whole', dots: 0, ticks: quarterTicks * 4 },
    { type: 'whole', dots: 1, ticks: Math.round(quarterTicks * 4 * 1.5) },
    { type: 'half', dots: 0, ticks: quarterTicks * 2 },
    { type: 'half', dots: 1, ticks: Math.round(quarterTicks * 2 * 1.5) },
    { type: 'quarter', dots: 0, ticks: quarterTicks },
    { type: 'quarter', dots: 1, ticks: Math.round(quarterTicks * 1.5) },
    { type: 'eighth', dots: 0, ticks: Math.round(quarterTicks * 0.5) },
    { type: 'eighth', dots: 1, ticks: Math.round(quarterTicks * 0.5 * 1.5) },
    { type: '16th', dots: 0, ticks: Math.round(quarterTicks * 0.25) },
    { type: '16th', dots: 1, ticks: Math.round(quarterTicks * 0.25 * 1.5) },
    { type: '32nd', dots: 0, ticks: Math.round(quarterTicks * 0.125) },
    { type: '64th', dots: 0, ticks: Math.round(quarterTicks * 0.0625) },
  ];

  // Round remaining to nearest standard duration if within 5% tolerance
  const roundingTolerance = Math.round(quarterTicks * 0.05);
  for (const std of standardDurations) {
    if (Math.abs(remaining - std.ticks) <= roundingTolerance) {
      remaining = std.ticks;
      break;
    }
  }

  // Minimum printable unit = 128th note
  const minTicks = Math.round(quarterTicks * 0.03125);
  const tolerance = Math.max(1, Math.round(minTicks / 2));

  while (remaining > tolerance) {
    let found = false;

    // Try each base type with 0, 1, or 2 dots (largest first)
    for (const { type, multiplier } of BASE_NOTE_TYPES) {
      const baseTicks = Math.round(quarterTicks * multiplier);

      // Try double-dotted, then dotted, then plain — pick the largest that fits
      for (let dots = 2; dots >= 0; dots--) {
        let dotTicks = baseTicks;
        for (let d = 0; d < dots; d++) {
          dotTicks += Math.round(baseTicks / Math.pow(2, d + 1));
        }

        if (dotTicks <= remaining + tolerance) {
          result.push({ type, dots, ticks: dotTicks });
          remaining -= dotTicks;
          found = true;
          break;
        }
      }
      if (found) break;
    }

    if (!found) {
      // Leftover too small to represent — absorb into last segment or discard
      break;
    }
  }

  return result.length > 0 ? result : [{ type: 'eighth', dots: 0, ticks: Math.round(quarterTicks * 0.5) }];
}

/**
 * Build MusicXML <note> elements for a pitched or unpitched note with the given tick duration.
 * Handles decomposition into dotted/tied segments.
 */
function buildNoteXml(
  pitchXml: string,
  totalTicks: number,
  divisions: number,
  isChord: boolean,
  beamState: 'none' | 'start' | 'continue' | 'end' = 'none',
): string {
  const segments = decomposeTicks(totalTicks, divisions);
  let xml = '';

  for (let s = 0; s < segments.length; s++) {
    const seg = segments[s];
    const isTied = s > 0;
    const hasNextTied = s < segments.length - 1;

    const chordTag = (!isTied && isChord) ? '<chord/>' : '';

    const tieStart = hasNextTied ? '<tie type="start"/>' : '';
    const tieStop  = isTied      ? '<tie type="stop"/>'  : '';

    const tieNotationStart = hasNextTied ? '<notations><tied type="start"/></notations>' : '';
    const tieNotationStop  = isTied      ? '<notations><tied type="stop"/></notations>'  : '';

    let dotsXml = '';
    for (let d = 0; d < seg.dots; d++) dotsXml += '<dot/>';

    const beamXml = (!isTied && beamState !== 'none' && isBeamedNote(seg.type, seg.dots))
      ? `<beam number="1">${beamState}</beam>`
      : '';

    xml += `<note>${chordTag}${tieStop}${pitchXml}<duration>${seg.ticks}</duration>${tieStart}<type>${seg.type}</type>${dotsXml}${beamXml}${tieNotationStop}${tieNotationStart}</note>`;
  }

  return xml;
}

/**
 * Build MusicXML <note><rest/> elements for a rest of the given tick duration.
 * Rests cannot be tied, so each segment is a separate rest element.
 */
function buildRestXml(totalTicks: number, divisions: number): string {
  const segments = decomposeTicks(totalTicks, divisions);
  let xml = '';
  for (const seg of segments) {
    let dotsXml = '';
    for (let d = 0; d < seg.dots; d++) dotsXml += '<dot/>';
    xml += `<note><rest/><duration>${seg.ticks}</duration><type>${seg.type}</type>${dotsXml}</note>`;
  }
  return xml;
}

export async function convertMidiToMusicXML(arrayBuffer: ArrayBuffer): Promise<string> {
  if (arrayBuffer.byteLength === 0) throw new EmptyFileError();
  if (arrayBuffer.byteLength > MAX_FILE_SIZE) throw new FileTooLargeError(arrayBuffer.byteLength, MAX_FILE_SIZE);

  let midi: Midi;
  try {
    midi = new Midi(arrayBuffer);
  } catch (e) {
    throw new MidiParseError(e instanceof Error ? e.message : 'Unknown error');
  }

  if (!midi.tracks || midi.tracks.length === 0) throw new ConversionError('MIDI file contains no tracks');

  const hasNotes = midi.tracks.some(track => track.notes && track.notes.length > 0);
  if (!hasNotes) throw new ConversionError('MIDI file contains no notes');

  // Use MIDI PPQ as divisions (TPQ)
  const ppq = midi.header.ppq || 480;
  const divisions = ppq;

  const firstTimeSig = midi.header.timeSignatures?.[0] ?? null;
  const timeSigNumerator = firstTimeSig?.timeSignature[0] ?? 4;
  const timeSigDenominator = firstTimeSig?.timeSignature[1] ?? 4;
  const ticksPerMeasure = ppq * 4 * (timeSigNumerator / timeSigDenominator);

  const firstKeySig = midi.header.keySignatures?.[0] ?? null;
  const keySigFifths = firstKeySig != null ? (KEY_TO_FIFTHS[firstKeySig.key] ?? 0) : 0;
  const keySigMode = firstKeySig?.scale ?? 'major';

  // Find the maximum tick position across all tracks
  let maxTicks = 0;
  midi.tracks.forEach(track => {
    track.notes.forEach(note => {
      const endTick = note.ticks + note.durationTicks;
      if (endTick > maxTicks) maxTicks = endTick;
    });
  });

  const totalMeasures = Math.max(1, Math.ceil(maxTicks / ticksPerMeasure));

  const channelParts = new Map<number, {
    channel: number;
    instrument: string;
    notes: typeof midi.tracks[0]['notes'];
  }>();
  
  midi.tracks.forEach(track => {
    if (!track.notes || track.notes.length === 0) return;
    const channel = track.channel ?? 0;
    if (!channelParts.has(channel)) {
      channelParts.set(channel, {
        channel,
        instrument: track.instrument?.name || 'unknown',
        notes: []
      });
    }
    channelParts.get(channel)!.notes.push(...track.notes);
  });

  const sortedChannels = [...channelParts.keys()].sort((a, b) => a - b);

  const channelMeasures = new Map<number, Map<number, typeof midi.tracks[0]['notes']>>();
  
  sortedChannels.forEach(channel => {
    const notesByMeasure = new Map<number, typeof midi.tracks[0]['notes']>();
    channelParts.get(channel)!.notes.forEach(note => {
      const measureNum = Math.floor(note.ticks / ticksPerMeasure) + 1;
      if (!notesByMeasure.has(measureNum)) notesByMeasure.set(measureNum, []);
      notesByMeasure.get(measureNum)!.push(note);
    });
    notesByMeasure.forEach(notes => notes.sort((a, b) => a.ticks - b.ticks));
    channelMeasures.set(channel, notesByMeasure);
  });

  const partsXml: string[] = [];
  const activeParts: { channel: number; partId: string }[] = [];
  let partCounter = 0;

  sortedChannels.forEach((channel) => {
    const notesByMeasure = channelMeasures.get(channel)!;
    const isPercussion = channel === 9;
    
    const measuresXml: string[] = [];
    let hasAddedAttributes = false;
    
    for (let m = 1; m <= totalMeasures; m++) {
      const measureNotes = notesByMeasure.get(m) || [];
      if (measureNotes.length === 0) continue;

      const attrsXml = !hasAddedAttributes
        ? (isPercussion
          ? `<attributes><divisions>${divisions}</divisions><key><fifths>${keySigFifths}</fifths><mode>${keySigMode}</mode></key><clef><sign>percussion</sign></clef></attributes>`
          : `<attributes><divisions>${divisions}</divisions><key><fifths>${keySigFifths}</fifths><mode>${keySigMode}</mode></key><time><beats>${timeSigNumerator}</beats><beat-type>${timeSigDenominator}</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>`)
        : '';
      if (attrsXml) hasAddedAttributes = true;

      let notesXml = '';
      const measureStartTick = (m - 1) * ticksPerMeasure;

      // Track the cursor position within the measure (in ticks from measure start)
      // The cursor advances by the written <duration> of each non-chord note/rest.
      let cursorTick = 0;

      // We process notes in order; chord notes share the same tick position.
      // We also need to insert rests for any gap before a note.
      let i = 0;
      while (i < measureNotes.length) {
        const note = measureNotes[i];
        const noteTickInMeasure = note.ticks - measureStartTick;

        // Collect all simultaneous notes (chord) at this tick
        const chordNotes: typeof measureNotes = [];
        let j = i;
        while (j < measureNotes.length && (measureNotes[j].ticks - measureStartTick) === noteTickInMeasure) {
          chordNotes.push(measureNotes[j]);
          j++;
        }

        // --- Fill gap before this chord with rests ---
        const gap = noteTickInMeasure - cursorTick;
        if (gap > 0) {
          // Only emit rests if the gap is at least a 128th note in size
          const minTick = Math.round(divisions * 0.03125);
          if (gap >= minTick) {
            notesXml += buildRestXml(gap, divisions);
          }
          cursorTick = noteTickInMeasure;
        }

        // Emit chord notes: first note is the "head", rest have <chord/>
        for (let k = 0; k < chordNotes.length; k++) {
          const cn = chordNotes[k];
          const isChord = k > 0;

          let pitchXml: string;
          if (isPercussion) {
            const drumPitch = midiToPitch(cn.midi);
            pitchXml = `<unpitched><display-step>${drumPitch.step}</display-step><display-octave>${drumPitch.octave}</display-octave></unpitched>`;
          } else {
            const { step, alter, octave } = midiToPitch(cn.midi);
            const alterXml = alter !== 0 ? `<alter>${alter}</alter>` : '';
            pitchXml = `<pitch><step>${step}</step>${alterXml}<octave>${octave}</octave></pitch>`;
          }

          notesXml += buildNoteXml(
            pitchXml,
            cn.durationTicks,
            divisions,
            isChord,
            'none',
          );
        }

        // Advance cursor by the lead note's written duration (sum of its segments)
        const leadSegments = decomposeTicks(chordNotes[0].durationTicks, divisions);
        cursorTick += leadSegments.reduce((sum, seg) => sum + seg.ticks, 0);

        i = j;
      }

      // --- Fill rest at end of measure ---
      const measureEndTick = Math.round(ticksPerMeasure);
      if (cursorTick < measureEndTick) {
        const trailing = measureEndTick - cursorTick;
        const minTick = Math.round(divisions * 0.03125);
        if (trailing >= minTick) {
          notesXml += buildRestXml(trailing, divisions);
        }
      }

      notesXml += `<barline location="right"><bar-style>light</bar-style></barline>`;

      measuresXml.push(`<measure number="${m}">${attrsXml}${notesXml}</measure>`);
    }

    if (measuresXml.length > 0) {
      partCounter++;
      const partId = `P${partCounter}`;
      activeParts.push({ channel, partId });
      partsXml.push(`<part id="${partId}">${measuresXml.join('')}</part>`);
    }
  });

  const partListXml = activeParts.map(({ channel, partId }) => {
    const instrument = channelParts.get(channel)!.instrument;
    return `<score-part id="${partId}"><part-name>${instrument} (Ch ${channel})</part-name></score-part>`;
  }).join('');

  const musicXml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/DTD/partwise.dtd">
<score-partwise version="4.0">
  <work><work-title>MIDI Conversion</work-title></work>
  <identification><creator type="composer">MIDI Converter</creator></identification>
<part-list>${partListXml}</part-list>
${partsXml.join('\n')}
</score-partwise>`;

  return musicXml;
}
