'use client';

import { useState, useRef, useCallback } from 'react';
import type { ArchDomain, ContextFields } from '@/lib/prompts';
import { EXAMPLE_CONTEXTS } from '@/lib/prompts';
import { downloadAsPdf, downloadAsWord } from '@/lib/export';
import { outcomeMessage, runGeneration, type GenerationOutcome } from '@/lib/readGeneration';
import Markdown from '@/components/Markdown';

interface Props {
  domain: ArchDomain;
}

const EMPTY_FIELDS: ContextFields = {
  industry: '',
  organization: '',
  region: '',
  regulations: '',
  objectives: '',
};

const FIELD_META: { key: keyof ContextFields; label: string; placeholder: string; multiline?: boolean }[] = [
  { key: 'industry', label: 'Industry', placeholder: 'e.g. Financial Services & Banking' },
  { key: 'organization', label: 'Organization', placeholder: 'e.g. Global Investment Bank (50,000+ employees)' },
  { key: 'region', label: 'Region', placeholder: 'e.g. North America, Europe, Asia-Pacific' },
  { key: 'regulations', label: 'Regulations', placeholder: 'e.g. Basel III, SOX, GDPR, DORA' },
  { key: 'objectives', label: 'Strategic Objectives', placeholder: 'e.g. AI-first transformation, real-time payments modernization...', multiline: true },
];

export default function ArchForm({ domain }: Props) {
  const [fields, setFields] = useState<ContextFields>(EMPTY_FIELDS);
  const [output, setOutput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');
  const [outcome, setOutcome] = useState<GenerationOutcome | null>(null);
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState<'pdf' | 'word' | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const outputRef = useRef<HTMLDivElement>(null);

  const setField = (key: keyof ContextFields, value: string) =>
    setFields((f) => ({ ...f, [key]: value }));

  const applyExample = (ctx: ContextFields) => setFields(ctx);

  const isReady = fields.industry.trim() && fields.objectives.trim();

  const generate = useCallback(async () => {
    if (!isReady || isGenerating) return;
    setError('');
    setOutput('');
    setOutcome(null);
    setIsGenerating(true);
    abortRef.current = new AbortController();

    try {
      const result = await runGeneration(
        '/api/generate',
        { domainId: domain.id, fields },
        abortRef.current.signal,
        (text) => {
          setOutput(text);
          if (outputRef.current) outputRef.current.scrollTop = outputRef.current.scrollHeight;
        },
      );
      setOutcome(result.outcome);
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        setOutcome('interrupted');
      } else {
        setOutcome(null);
        setError((err as Error).message || 'Something went wrong');
      }
    } finally {
      setIsGenerating(false);
      abortRef.current = null;
    }
  }, [isReady, isGenerating, domain.id, fields]);

  const stop = () => {
    abortRef.current?.abort();
    setIsGenerating(false);
  };

  // Only finished (or length-truncated, with a warning) documents can be exported.
  const exportable = !!output && !isGenerating && !error && (outcome === 'complete' || outcome === 'truncated');
  const notice = !isGenerating && outcome ? outcomeMessage(outcome) : null;

  const copyOutput = async () => {
    if (!output) return;
    await navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadMd = () => {
    if (!output) return;
    const blob = new Blob([output], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${domain.id}-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportPdf = async () => {
    if (!output || exporting) return;
    setExporting('pdf');
    try {
      const slug = fields.organization.slice(0, 40).replace(/[^a-z0-9]/gi, '_').toLowerCase() || domain.id;
      await downloadAsPdf(output, domain.name, `${domain.id}_${slug}.pdf`);
    } catch (e) {
      setError(`PDF export failed: ${(e as Error).message}`);
    } finally {
      setExporting(null);
    }
  };

  const exportWord = async () => {
    if (!output || exporting) return;
    setExporting('word');
    try {
      const slug = fields.organization.slice(0, 40).replace(/[^a-z0-9]/gi, '_').toLowerCase() || domain.id;
      await downloadAsWord(output, domain.name, `${domain.id}_${slug}.docx`);
    } catch (e) {
      setError(`Word export failed: ${(e as Error).message}`);
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Domain header */}
      <div className="bg-gradient-to-r from-slate-800 to-slate-700 rounded-xl p-5 border border-slate-600">
        <div className="flex items-center gap-3 mb-1">
          <span className="text-2xl leading-none">{domain.icon}</span>
          <div>
            <h2 className="text-lg font-bold text-white">{domain.name}</h2>
            <p className="text-slate-400 text-xs mt-0.5">{domain.tagline}</p>
          </div>
        </div>
        <p className="text-xs text-slate-500 mt-2">
          Generates 19 sections: Executive Summary · Strategy · Architecture · Operating Model · Governance · Roadmap · CoE · Maturity Model · KPIs
        </p>
      </div>

      {/* Example context presets */}
      <div>
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Quick-fill context</p>
        <div className="flex flex-wrap gap-2">
          {EXAMPLE_CONTEXTS.map((ex) => (
            <button
              key={ex.label}
              onClick={() => applyExample(ex.fields)}
              className="px-3 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-blue-500/50 text-slate-400 hover:text-slate-200 rounded-lg transition-all"
            >
              {ex.label}
            </button>
          ))}
          <button
            onClick={() => setFields(EMPTY_FIELDS)}
            className="px-3 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-600 hover:text-slate-400 rounded-lg transition-all"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Context fields */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {FIELD_META.filter((f) => !f.multiline).map(({ key, label, placeholder }) => (
          <div key={key} className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-slate-400">{label}</label>
            <input
              type="text"
              value={fields[key]}
              onChange={(e) => setField(key, e.target.value)}
              placeholder={placeholder}
              className="bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-slate-400">Strategic Objectives</label>
        <textarea
          value={fields.objectives}
          onChange={(e) => setField('objectives', e.target.value)}
          placeholder="e.g. AI-first transformation, real-time payments modernization, regulatory compliance automation"
          rows={3}
          className="bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
          onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) generate(); }}
        />
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-600">Ctrl+Enter to generate · Industry + Objectives required</span>
        <div className="flex gap-2">
          {isGenerating ? (
            <button onClick={stop} className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition-colors">
              Stop
            </button>
          ) : (
            <button
              onClick={generate}
              disabled={!isReady}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-700 disabled:text-slate-500 text-white text-sm font-semibold rounded-lg transition-colors flex items-center gap-2"
            >
              Generate
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div role="alert" className="bg-red-900/30 border border-red-700/50 rounded-xl p-4 text-red-300 text-sm">{error}</div>
      )}
      {notice && !error && (
        <div role="status" className="bg-amber-900/30 border border-amber-700/50 rounded-xl p-4 text-amber-200 text-sm">{notice}</div>
      )}

      {/* Output */}
      {(output || isGenerating) && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-300">Output</span>
              {isGenerating && (
                <span className="flex items-center gap-1.5 text-xs text-blue-400">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500" />
                  </span>
                  Generating...
                </span>
              )}
            </div>
            {exportable && (
              <div className="flex gap-2">
                <button onClick={copyOutput} className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-300 text-xs rounded-lg transition-colors">
                  {copied ? 'Copied!' : 'Copy'}
                </button>
                <button onClick={downloadMd} className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-300 text-xs rounded-lg transition-colors">
                  .md
                </button>
                <button
                  onClick={exportPdf}
                  disabled={!!exporting}
                  className="px-3 py-1.5 bg-red-700/80 hover:bg-red-600 disabled:opacity-50 text-white text-xs rounded-lg transition-colors flex items-center gap-1.5"
                >
                  {exporting === 'pdf' ? <span className="animate-spin">⟳</span> : null}
                  PDF
                </button>
                <button
                  onClick={exportWord}
                  disabled={!!exporting}
                  className="px-3 py-1.5 bg-blue-700/80 hover:bg-blue-600 disabled:opacity-50 text-white text-xs rounded-lg transition-colors flex items-center gap-1.5"
                >
                  {exporting === 'word' ? <span className="animate-spin">⟳</span> : null}
                  Word
                </button>
              </div>
            )}
          </div>
          <div
            ref={outputRef}
            className="min-h-96 max-h-[640px] overflow-y-auto bg-slate-900 border border-slate-700 rounded-xl p-5"
          >
            {output ? <Markdown content={output} /> : (
              <div className="flex items-center gap-3 text-slate-500 text-sm">
                <span className="animate-spin inline-block">⟳</span>
                Starting generation...
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
