import { useState, DragEvent, useCallback } from 'react'
import { convertMidiToMusicXML } from './services/MidiConverter'
import ScoreRenderer from './components/ScoreRenderer'

function App() {
  const [fileName, setFileName] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [musicXml, setMusicXml] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const loadTestXml = useCallback(async () => {
    setError(null)
    setLoading(true)
    try {
      const resp = await fetch('/test_minimal.xml')
      const xml = await resp.text()
      console.log('[App] Loaded test_minimal.xml, length:', xml.length)
      setMusicXml(xml)
      setFileName('test_minimal.xml')
    } catch {
      setError('Failed to load test XML')
    } finally {
      setLoading(false)
    }
  }, [])

  const loadTestOurs = useCallback(async () => {
    setError(null)
    setLoading(true)
    try {
      const resp = await fetch('/test_ours.xml')
      const xml = await resp.text()
      console.log('[App] Loaded test_ours.xml, length:', xml.length)
      setMusicXml(xml)
      setFileName('test_ours.xml')
    } catch (e) {
      setError('Failed to load test XML: ' + (e instanceof Error ? e.message : String(e)))
    } finally {
      setLoading(false)
    }
  }, [])

  const loadTestMinimal2 = useCallback(async () => {
    setError(null)
    setLoading(true)
    try {
      const resp = await fetch('/test_minimal2.xml')
      const xml = await resp.text()
      console.log('[App] Loaded test_minimal2.xml, length:', xml.length)
      setMusicXml(xml)
      setFileName('test_minimal2.xml')
    } catch (e) {
      setError('Failed to load test XML: ' + (e instanceof Error ? e.message : String(e)))
    } finally {
      setLoading(false)
    }
  }, [])

  const loadTestNoDtd = useCallback(async () => {
    setError(null)
    setLoading(true)
    try {
      const resp = await fetch('/test_no_dtd.xml')
      const xml = await resp.text()
      console.log('[App] Loaded test_no_dtd.xml, length:', xml.length)
      setMusicXml(xml)
      setFileName('test_no_dtd.xml')
    } catch (e) {
      setError('Failed to load test XML: ' + (e instanceof Error ? e.message : String(e)))
    } finally {
      setLoading(false)
    }
  }, [])

  const loadConanXml = useCallback(async () => {
    setError(null)
    setLoading(true)
    try {
      const resp = await fetch('/conan.xml')
      const xml = await resp.text()
      console.log('[App] Loaded conan.xml, length:', xml.length)
      setMusicXml(xml)
      setFileName('conan.xml')
    } catch (e) {
      setError('Failed to load conan.xml: ' + (e instanceof Error ? e.message : String(e)))
    } finally {
      setLoading(false)
    }
  }, [])

  const loadMusicXml31 = useCallback(async () => {
    setError(null)
    setLoading(true)
    try {
      const resp = await fetch('/test_musicxml31.xml')
      const xml = await resp.text()
      console.log('[App] Loaded test_musicxml31.xml, length:', xml.length)
      setMusicXml(xml)
      setFileName('test_musicxml31.xml')
    } catch (e) {
      setError('Failed to load: ' + (e instanceof Error ? e.message : String(e)))
    } finally {
      setLoading(false)
    }
  }, [])

  const loadFirstTrackOnly = useCallback(async () => {
    setError(null)
    setLoading(true)
    try {
      const resp = await fetch('/conan_pretty.xml')
      const xml = await resp.text()
      console.log('[App] Loaded conan_pretty.xml, length:', xml.length)
      setMusicXml(xml)
      setFileName('conan_pretty.xml')
    } catch (e) {
      setError('Failed: ' + (e instanceof Error ? e.message : String(e)))
    } finally {
      setLoading(false)
    }
  }, [])

  const handleMidiFile = useCallback(async (file: File) => {
    setError(null)
    setLoading(true)
    
    try {
      console.log('[App] Starting MIDI conversion for:', file.name, 'size:', file.size);
      const arrayBuffer = await file.arrayBuffer()
      console.log('[App] ArrayBuffer size:', arrayBuffer.byteLength);
      const xml = await convertMidiToMusicXML(arrayBuffer)
      console.log('[App] Conversion complete, XML length:', xml.length);
      setMusicXml(xml)
      setFileName(file.name)
    } catch (err) {
      console.error('Error converting MIDI:', err)
      setError(err instanceof Error ? err.message : 'Failed to convert MIDI file')
    } finally {
      setLoading(false)
    }
  }, [])

  const handleDragEnter = (e: DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (e: DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = (e: DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    setError(null)
    
    const file = e.dataTransfer.files[0]
    if (!file) return
    
    const isMidiFile = file.name.toLowerCase().endsWith('.mid') || 
                        file.name.toLowerCase().endsWith('.midi')
    if (!isMidiFile) {
      setError('Please drop a MIDI file (.mid or .midi)')
      return
    }
    
    handleMidiFile(file)
  }

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault()
  }

  return (
    <div className="app">
      <h1>MIDI Sheet Music Viewer</h1>
      <div 
        className={`drop-zone ${isDragging ? 'dragging' : ''}`}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
      >
        <p>{isDragging ? 'Drop the file here' : 'Drag & drop MIDI file here'}</p>
        <input type="file" accept=".mid,.midi,audio/midi" id="midiFileInput" style={{ display: 'none' }} onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
          const file = e.target.files?.[0];
          if (file) handleMidiFile(file);
        }} />
        <button onClick={() => document.getElementById('midiFileInput')?.click()} style={{ margin: '8px', padding: '4px 12px' }}>Upload MIDI</button>
        <button onClick={loadTestXml} style={{ margin: '8px', padding: '4px 12px' }}>Load Test XML</button>
        <button onClick={loadTestOurs} style={{ margin: '8px', padding: '4px 12px' }}>Load Ours</button>
        <button onClick={loadTestMinimal2} style={{ margin: '8px', padding: '4px 12px' }}>Load Minimal2</button>
        <button onClick={loadTestNoDtd} style={{ margin: '8px', padding: '4px 12px' }}>Load No DTD</button>
        <button onClick={loadConanXml} style={{ margin: '8px', padding: '4px 12px' }}>Load Conan XML</button>
        <button onClick={loadMusicXml31} style={{ margin: '8px', padding: '4px 12px' }}>Load MusicXML 3.1</button>
        <button onClick={loadFirstTrackOnly} style={{ margin: '8px', padding: '4px 12px' }}>Load First Track Only</button>
        {fileName && <p className="file-name">Loaded: {fileName}</p>}
        {error && <p className="error">{error}</p>}
        {loading && <p className="loading">Converting MIDI to sheet music...</p>}
      </div>
      
      {musicXml && (
        <div className="score-container">
          <ScoreRenderer musicXml={musicXml} />
        </div>
      )}
    </div>
  )
}

export default App