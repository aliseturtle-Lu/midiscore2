import { useEffect, useRef, useState } from 'react';

interface ScoreRendererProps {
  musicXml: string;
}

function ScoreRenderer({ musicXml }: ScoreRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const osmdRef = useRef<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !musicXml) return;

    const renderScore = async () => {
      try {
        if (osmdRef.current) {
          osmdRef.current = null;
        }

        const OSMD = (window as any).opensheetmusicdisplay;
        if (!OSMD || !OSMD.OpenSheetMusicDisplay) {
          throw new Error('OSMD not loaded');
        }

        console.log('[ScoreRenderer] Creating OSMD instance...');
        const osmd = new OSMD.OpenSheetMusicDisplay(container, {
          autoResize: true,
          backend: 'svg',
          drawTitle: false,
          drawComposer: false,
          pageFormat: 'A4 P',
          spacingFactorSoftmax: 1.0,
        });
        osmd.rules.AutoBeamNotes = true;
        console.log('[ScoreRenderer] OSMD instance created:', !!osmd);

        console.log('[ScoreRenderer] Received musicXml length:', musicXml.length);
        console.log('[ScoreRenderer] musicXml preview:', musicXml.substring(0, 300));
        
        await osmd.load(musicXml);
        console.log('[ScoreRenderer] OSMD load successful');
        await osmd.render();
        console.log('[ScoreRenderer] OSMD render successful');

        osmdRef.current = osmd;
        setError(null);
      } catch (err) {
        console.error('[ScoreRenderer] Error rendering score:', err);
        console.error('[ScoreRenderer] Error name:', err instanceof Error ? err.name : typeof err);
        console.error('[ScoreRenderer] Error message:', err instanceof Error ? err.message : String(err));
        console.error('[ScoreRenderer] Error stack:', err instanceof Error ? err.stack : 'no stack');
        // Log the full XML for debugging
        console.error('[ScoreRenderer] FULL XML (first 5000 chars):', musicXml.substring(0, 5000));
        console.error('[ScoreRenderer] FULL XML (last 2000 chars):', musicXml.substring(musicXml.length - 2000));
        setError(err instanceof Error ? err.message : 'Failed to render score');
      }
    };

    renderScore();

    return () => {
      osmdRef.current = null;
    };
  }, [musicXml]);

  if (error) {
    return (
      <div className="score-error">
        <p>Error: {error}</p>
      </div>
    );
  }

  return (
    <div 
      ref={containerRef} 
      className="score-renderer"
      style={{ width: '100%', overflow: 'auto' }}
    />
  );
}

export default ScoreRenderer;