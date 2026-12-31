import React, { useEffect, useId, useState } from 'react';
import mermaid from 'mermaid';
import { Code2, Eye, AlertTriangle } from 'lucide-react';

let mermaidInitialized = false;

function ensureMermaidInit() {
  if (mermaidInitialized) return;
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    theme: 'base',
    themeVariables: {
      fontFamily: 'Inter, system-ui, sans-serif',
      primaryColor: '#F0FDFA',
      primaryTextColor: '#0F172A',
      primaryBorderColor: '#0F766E',
      lineColor: '#475569',
      secondaryColor: '#F1F5F9',
      tertiaryColor: '#FFFFFF',
    },
    flowchart: {
      useMaxWidth: true,
      htmlLabels: false,
      curve: 'basis',
    },
  });
  mermaidInitialized = true;
}

export default function MermaidDiagram({ chart, title = 'Architecture Diagram' }) {
  const reactId = useId().replace(/[:]/g, '_');
  const [svg, setSvg] = useState('');
  const [error, setError] = useState('');
  const [showCode, setShowCode] = useState(false);

  useEffect(() => {
    let active = true;
    if (!chart || !chart.trim()) {
      setSvg('');
      setError('');
      return;
    }

    ensureMermaidInit();
    const renderId = `pp_mermaid_${reactId}_${Math.random().toString(36).slice(2, 7)}`;

    mermaid
      .render(renderId, chart.trim())
      .then(({ svg: rendered }) => {
        if (active) {
          setSvg(rendered);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setError(err?.message || 'Unable to render Mermaid diagram syntax.');
          setSvg('');
        }
      });

    return () => {
      active = false;
    };
  }, [chart, reactId]);

  if (!chart) return null;

  return (
    <div className="pp-card overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-4 py-2.5">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">{title}</span>
        <button
          type="button"
          onClick={() => setShowCode((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-white hover:text-slate-900"
        >
          {showCode ? <Eye className="h-3.5 w-3.5" /> : <Code2 className="h-3.5 w-3.5" />}
          {showCode ? 'View Diagram' : 'View Source'}
        </button>
      </div>

      {showCode ? (
        <pre className="overflow-x-auto bg-[#0B1220] p-4 font-mono text-xs leading-relaxed text-slate-200">
          {chart}
        </pre>
      ) : error ? (
        <div className="flex items-start gap-2.5 p-4 text-sm text-amber-800 bg-amber-50">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-medium">Could not render diagram preview</p>
            <p className="mt-0.5 text-xs text-amber-700">{error}</p>
          </div>
        </div>
      ) : svg ? (
        <div
          className="mermaid-container overflow-x-auto bg-white p-6"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : (
        <div className="p-8 text-center text-sm text-slate-400">Rendering architecture diagram...</div>
      )}
    </div>
  );
}
