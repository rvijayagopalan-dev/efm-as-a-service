'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState, useRef, useCallback } from 'react';
import { DOMAIN_MAP, ARCH_GROUPS } from '@/lib/prompts';
import { ACADEMY_SECTIONS, SECTION_COLORS } from '@/lib/academy';
import { downloadAsPdf, downloadAsWord } from '@/lib/export';
import { outcomeMessage, runGeneration } from '@/lib/readGeneration';
import Markdown from '@/components/Markdown';
import SignOutButton from '@/components/SignOutButton';

type SectionState = 'idle' | 'generating' | 'done' | 'error';

export default function AcademyPage() {
  const params = useParams();
  const router = useRouter();
  const domainId = params.domainId as string;
  const domain = DOMAIN_MAP[domainId];

  const [activeSection, setActiveSection] = useState<string>(ACADEMY_SECTIONS[0].id);
  const [content, setContent] = useState<Record<string, string>>({});
  const [states, setStates] = useState<Record<string, SectionState>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notices, setNotices] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState<'pdf' | 'word' | null>(null);
  const abortRefs = useRef<Record<string, AbortController>>({});
  const contentRef = useRef<HTMLDivElement>(null);


  const generateSection = useCallback(async (sectionId: string) => {
    if (states[sectionId] === 'generating') return;

    setStates((s) => ({ ...s, [sectionId]: 'generating' }));
    setContent((c) => ({ ...c, [sectionId]: '' }));
    setErrors((e) => ({ ...e, [sectionId]: '' }));
    setNotices((n) => ({ ...n, [sectionId]: '' }));
    setActiveSection(sectionId);

    const ctrl = new AbortController();
    abortRefs.current[sectionId] = ctrl;

    try {
      const result = await runGeneration('/api/academy', { domainId, sectionId }, ctrl.signal, (text) => {
        setContent((c) => ({ ...c, [sectionId]: text }));
        if (contentRef.current) contentRef.current.scrollTop = contentRef.current.scrollHeight;
      });

      const message = outcomeMessage(result.outcome);
      setNotices((n) => ({ ...n, [sectionId]: message ?? '' }));
      if (result.outcome === 'complete' || result.outcome === 'truncated') {
        setStates((s) => ({ ...s, [sectionId]: 'done' }));
      } else {
        setStates((s) => ({ ...s, [sectionId]: 'error' }));
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setStates((s) => ({ ...s, [sectionId]: 'error' }));
        setErrors((e) => ({ ...e, [sectionId]: (err as Error).message }));
      } else {
        setStates((s) => ({ ...s, [sectionId]: 'idle' }));
      }
    } finally {
      delete abortRefs.current[sectionId];
    }
  }, [domainId, states]);

  if (!domain) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <p className="text-slate-400 mb-4">Domain not found: {domainId}</p>
          <button onClick={() => router.push('/')} className="text-blue-400 hover:text-blue-300 text-sm">
            ← Back to home
          </button>
        </div>
      </div>
    );
  }

  const group = ARCH_GROUPS.find((g) => g.id === domain.groupId);

  const stopSection = (sectionId: string) => {
    abortRefs.current[sectionId]?.abort();
  };

  const generateAll = async () => {
    for (const sec of ACADEMY_SECTIONS) {
      if (states[sec.id] === 'done') continue;
      await generateSection(sec.id);
    }
  };

  const currentSection = ACADEMY_SECTIONS.find((s) => s.id === activeSection)!;
  const currentContent = content[activeSection] ?? '';
  const currentState = states[activeSection] ?? 'idle';
  const sc = SECTION_COLORS[currentSection.color];

  const copySection = async () => {
    if (!currentContent) return;
    await navigator.clipboard.writeText(currentContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadMd = () => {
    if (!currentContent) return;
    const blob = new Blob([currentContent], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${domainId}-${activeSection}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportPdf = async () => {
    if (!currentContent || exporting) return;
    setExporting('pdf');
    try {
      await downloadAsPdf(currentContent, `${domain.name} — ${currentSection.label}`, `${domainId}-${activeSection}.pdf`);
    } catch (e) {
      setErrors((er) => ({ ...er, [activeSection]: `PDF export failed: ${(e as Error).message}` }));
    } finally {
      setExporting(null);
    }
  };

  const exportWord = async () => {
    if (!currentContent || exporting) return;
    setExporting('word');
    try {
      await downloadAsWord(currentContent, `${domain.name} — ${currentSection.label}`, `${domainId}-${activeSection}.docx`);
    } catch (e) {
      setErrors((er) => ({ ...er, [activeSection]: `Word export failed: ${(e as Error).message}` }));
    } finally {
      setExporting(null);
    }
  };

  const doneCount = ACADEMY_SECTIONS.filter((s) => states[s.id] === 'done').length;
  const isAnyGenerating = ACADEMY_SECTIONS.some((s) => states[s.id] === 'generating');

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col">

      {/* Top nav */}
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur sticky top-0 z-20">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => router.push('/')}
              className="flex items-center gap-1.5 text-slate-400 hover:text-white text-sm transition-colors flex-shrink-0"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back
            </button>
            <span className="text-slate-700">/</span>
            <span className="text-slate-500 text-sm hidden sm:block">{group?.label}</span>
            <span className="text-slate-700 hidden sm:block">/</span>
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-lg leading-none flex-shrink-0">{domain.icon}</span>
              <span className="text-sm font-semibold text-white truncate">{domain.name}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-shrink-0">
            <span className="text-xs text-slate-500">{doneCount}/{ACADEMY_SECTIONS.length} generated</span>
            <button
              onClick={generateAll}
              disabled={isAnyGenerating || doneCount === ACADEMY_SECTIONS.length}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-700 disabled:text-slate-500 text-white text-xs font-semibold rounded-lg transition-colors"
            >
              {isAnyGenerating ? 'Generating…' : doneCount === ACADEMY_SECTIONS.length ? 'All done' : 'Generate All'}
            </button>
            <SignOutButton />
          </div>
        </div>
      </header>

      <div className="flex flex-1 max-w-screen-2xl mx-auto w-full">

        {/* ── Sidebar ─────────────────────────────────────────────────── */}
        <aside className="w-56 flex-shrink-0 border-r border-slate-800 sticky top-[57px] h-[calc(100vh-57px)] overflow-y-auto">
          {/* Domain hero */}
          <div className="p-4 border-b border-slate-800">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-2xl">{domain.icon}</span>
              <div>
                <p className="text-xs font-bold text-white leading-tight">{domain.name}</p>
                <p className="text-[10px] text-slate-500 leading-tight mt-0.5">Learning Academy</p>
              </div>
            </div>
            <p className="text-[10px] text-slate-600 leading-snug mt-2">{domain.tagline}</p>
          </div>

          {/* Progress bar */}
          <div className="px-4 py-3 border-b border-slate-800">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] text-slate-500">Progress</span>
              <span className="text-[10px] text-slate-400">{doneCount}/{ACADEMY_SECTIONS.length}</span>
            </div>
            <div className="w-full bg-slate-800 rounded-full h-1">
              <div
                className="bg-blue-500 h-1 rounded-full transition-all duration-500"
                style={{ width: `${(doneCount / ACADEMY_SECTIONS.length) * 100}%` }}
              />
            </div>
          </div>

          {/* Section nav */}
          <nav className="p-2">
            {ACADEMY_SECTIONS.map((sec, idx) => {
              const state = states[sec.id] ?? 'idle';
              const isActive = activeSection === sec.id;
              const secColors = SECTION_COLORS[sec.color];

              return (
                <button
                  key={sec.id}
                  onClick={() => setActiveSection(sec.id)}
                  className={`w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-lg mb-0.5 transition-all group ${
                    isActive ? 'bg-slate-800' : 'hover:bg-slate-800/50'
                  }`}
                >
                  {/* Status indicator */}
                  <div className="flex-shrink-0 w-5 h-5 flex items-center justify-center">
                    {state === 'generating' ? (
                      <span className="relative flex h-2.5 w-2.5">
                        <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${secColors.dot} opacity-75`} />
                        <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${secColors.dot}`} />
                      </span>
                    ) : state === 'done' ? (
                      <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                      </svg>
                    ) : state === 'error' ? (
                      <span className="text-red-400 text-xs">!</span>
                    ) : (
                      <span className="text-[10px] text-slate-600 font-mono">{String(idx + 1).padStart(2, '0')}</span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className={`text-xs font-semibold truncate ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'}`}>
                      {sec.label}
                    </p>
                  </div>

                  {isActive && (
                    <span className={`text-base leading-none flex-shrink-0 ${secColors.badge.split(' ')[1]}`}>
                      {sec.icon}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* ── Main content ─────────────────────────────────────────────── */}
        <main className="flex-1 min-w-0 flex flex-col">

          {/* Section header */}
          <div className={`border-b border-slate-800 px-6 py-4 flex items-center justify-between gap-4`}>
            <div className="flex items-center gap-3">
              <span className={`text-2xl leading-none ${sc.badge.split(' ')[1]}`}>{currentSection.icon}</span>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base font-bold text-white">{currentSection.label}</h1>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full border ${sc.badge}`}>
                    {domain.name}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{currentSection.description}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              {currentContent && currentState === 'done' && !isAnyGenerating && (
                <>
                  <button onClick={copySection} className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-lg transition-colors">
                    {copied ? 'Copied!' : 'Copy'}
                  </button>
                  <button onClick={downloadMd} className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-lg transition-colors">
                    .md
                  </button>
                  <button onClick={exportPdf} disabled={!!exporting} className="px-2.5 py-1.5 bg-red-700/80 hover:bg-red-600 disabled:opacity-50 text-white text-xs rounded-lg transition-colors">
                    {exporting === 'pdf' ? '⟳' : 'PDF'}
                  </button>
                  <button onClick={exportWord} disabled={!!exporting} className="px-2.5 py-1.5 bg-blue-700/80 hover:bg-blue-600 disabled:opacity-50 text-white text-xs rounded-lg transition-colors">
                    {exporting === 'word' ? '⟳' : 'Word'}
                  </button>
                </>
              )}

              {currentState === 'generating' ? (
                <button onClick={() => stopSection(activeSection)} className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg transition-colors">
                  Stop
                </button>
              ) : (
                <button
                  onClick={() => generateSection(activeSection)}
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5"
                >
                  {currentState === 'done' ? 'Regenerate' : 'Generate'}
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </button>
              )}
            </div>
          </div>

          {/* Content area */}
          <div ref={contentRef} className="flex-1 overflow-y-auto p-6">
            {currentState === 'idle' && !currentContent && (
              <div className={`border border-dashed ${sc.border} rounded-2xl p-16 text-center`}>
                <span className={`text-4xl mb-4 block ${sc.badge.split(' ')[1]}`}>{currentSection.icon}</span>
                <p className="text-slate-400 text-sm mb-1 font-medium">{currentSection.label}</p>
                <p className="text-slate-600 text-xs mb-6">{currentSection.description}</p>
                <button
                  onClick={() => generateSection(activeSection)}
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors"
                >
                  Generate {currentSection.label}
                </button>
              </div>
            )}

            {currentState === 'error' && errors[activeSection] && (
              <div role="alert" className="bg-red-900/30 border border-red-700/50 rounded-xl p-4 text-red-300 text-sm mb-4">
                {errors[activeSection]}
              </div>
            )}
            {currentState !== 'generating' && notices[activeSection] && (
              <div role="status" className="bg-amber-900/30 border border-amber-700/50 rounded-xl p-4 text-amber-200 text-sm mb-4">
                {notices[activeSection]}
              </div>
            )}

            {(currentContent || currentState === 'generating') && (
              <div>
                {currentState === 'generating' && !currentContent && (
                  <div className="flex items-center gap-3 text-slate-500 text-sm mb-4">
                    <span className="animate-spin">⟳</span>
                    Generating {currentSection.label}…
                  </div>
                )}
                {currentContent && (
                  <div className="prose-custom">
                    <Markdown content={currentContent} />
                    {currentState === 'generating' && (
                      <span className="inline-flex items-center gap-1.5 text-xs text-blue-400 ml-2">
                        <span className="relative flex h-1.5 w-1.5">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
                          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-blue-500" />
                        </span>
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
