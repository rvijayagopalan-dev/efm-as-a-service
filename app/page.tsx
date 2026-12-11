'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ARCH_GROUPS, type ArchDomain, type ArchGroup } from '@/lib/prompts';
import ArchForm from '@/components/ArchForm';
import SignOutButton from '@/components/SignOutButton';

const GROUP_COLORS: Record<string, { tab: string; badge: string; card: string }> = {
  'cloud-infra': {
    tab: 'data-[active=true]:text-sky-300 data-[active=true]:border-sky-400',
    badge: 'bg-sky-500/10 text-sky-300 border-sky-500/20',
    card: 'hover:border-sky-500/50 data-[active=true]:border-sky-400 data-[active=true]:bg-sky-500/10',
  },
  'ai-data': {
    tab: 'data-[active=true]:text-purple-300 data-[active=true]:border-purple-400',
    badge: 'bg-purple-500/10 text-purple-300 border-purple-500/20',
    card: 'hover:border-purple-500/50 data-[active=true]:border-purple-400 data-[active=true]:bg-purple-500/10',
  },
  operations: {
    tab: 'data-[active=true]:text-emerald-300 data-[active=true]:border-emerald-400',
    badge: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20',
    card: 'hover:border-emerald-500/50 data-[active=true]:border-emerald-400 data-[active=true]:bg-emerald-500/10',
  },
  governance: {
    tab: 'data-[active=true]:text-amber-300 data-[active=true]:border-amber-400',
    badge: 'bg-amber-500/10 text-amber-300 border-amber-500/20',
    card: 'hover:border-amber-500/50 data-[active=true]:border-amber-400 data-[active=true]:bg-amber-500/10',
  },
  experience: {
    tab: 'data-[active=true]:text-pink-300 data-[active=true]:border-pink-400',
    badge: 'bg-pink-500/10 text-pink-300 border-pink-500/20',
    card: 'hover:border-pink-500/50 data-[active=true]:border-pink-400 data-[active=true]:bg-pink-500/10',
  },
  enterprise: {
    tab: 'data-[active=true]:text-indigo-300 data-[active=true]:border-indigo-400',
    badge: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/20',
    card: 'hover:border-indigo-500/50 data-[active=true]:border-indigo-400 data-[active=true]:bg-indigo-500/10',
  },
};

export default function Home() {
  const router = useRouter();
  const [activeGroupId, setActiveGroupId] = useState<string>(ARCH_GROUPS[0].id);
  const [activeDomain, setActiveDomain] = useState<ArchDomain | null>(null);

  const activeGroup = ARCH_GROUPS.find((g) => g.id === activeGroupId)!;
  const colors = GROUP_COLORS[activeGroupId];

  const selectGroup = (g: ArchGroup) => {
    setActiveGroupId(g.id);
    setActiveDomain(null);
  };

  const selectDomain = (d: ArchDomain) => {
    setActiveDomain((prev) => (prev?.id === d.id ? null : d));
  };

  const totalDomains = ARCH_GROUPS.reduce((n, g) => n + g.domains.length, 0);

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-xs font-bold">
              A
            </div>
            <div>
              <h1 className="text-sm font-bold text-white leading-none">Enterprise Foundation Model</h1>
              <p className="text-[10px] text-slate-500 mt-0.5">Enterprise Foundation Model Generator</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className={`text-xs px-2 py-0.5 rounded-full border ${colors.badge}`}>
              {activeGroup.label}
            </span>
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />
              {totalDomains} domains
            </div>
            <SignOutButton />
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-20">

        {/* Hero */}
        <div className="text-center mb-8">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-2 tracking-tight">
            Enterprise Foundation{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">
              Model Generator
            </span>
          </h2>
          <p className="text-slate-400 text-sm max-w-xl mx-auto">
            Select an architecture domain, provide your organisation context, and generate a complete Foundation Model — 19 sections including strategy, HLD/LLD, governance, maturity model, and roadmap.
          </p>
        </div>

        {/* Group tab bar */}
        <div className="flex overflow-x-auto gap-1 pb-1 mb-6 scrollbar-none">
          {ARCH_GROUPS.map((g) => {
            const isActive = g.id === activeGroupId;
            const gc = GROUP_COLORS[g.id];
            return (
              <button
                key={g.id}
                onClick={() => selectGroup(g)}
                data-active={isActive}
                className={`flex-shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border transition-all whitespace-nowrap
                  ${isActive
                    ? `bg-slate-800 border-slate-600 ${gc.tab.split(' ').filter(c => c.startsWith('data-[active=true]:text')).join(' ').replace(/data-\[active=true\]:/g, '')}`
                    : 'bg-transparent border-transparent text-slate-500 hover:text-slate-300 hover:bg-slate-800/50'
                  }`}
              >
                <span className="text-base leading-none">{g.icon}</span>
                <span>{g.label}</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full border ${isActive ? gc.badge : 'bg-slate-800 text-slate-600 border-slate-700'}`}>
                  {g.domains.length}
                </span>
              </button>
            );
          })}
        </div>

        {/* Domain card grid */}
        <div className={`grid gap-3 mb-8 ${
          activeGroup.domains.length <= 4
            ? 'grid-cols-2 sm:grid-cols-4'
            : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
        }`}>
          {activeGroup.domains.map((d) => {
            const isActive = activeDomain?.id === d.id;
            const gc = GROUP_COLORS[d.groupId];
            return (
              <button
                key={d.id}
                onClick={() => selectDomain(d)}
                data-active={isActive}
                className={`text-left p-4 rounded-xl border bg-slate-900 transition-all group ${
                  isActive
                    ? `border-opacity-100 ${gc.card.split(' ').filter(c => c.startsWith('data-[active=true]:')).map(c => c.replace('data-[active=true]:', '')).join(' ')}`
                    : `border-slate-700/60 ${gc.card.split(' ').filter(c => c.startsWith('hover:')).join(' ')}`
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xl leading-none">{d.icon}</span>
                  {isActive && (
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full border ${gc.badge}`}>
                      Active
                    </span>
                  )}
                </div>
                <p className="text-sm font-semibold text-white leading-snug mb-1">
                  {d.name.replace(' Architecture', '')}
                </p>
                <p className="text-[11px] text-slate-500 leading-snug mb-3">{d.tagline}</p>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-600">Foundation Model</span>
                  <span
                    role="button"
                    onClick={(e) => { e.stopPropagation(); router.push(`/academy/${d.id}`); }}
                    className="text-[10px] text-blue-400 hover:text-blue-300 flex items-center gap-0.5 transition-colors"
                  >
                    Academy
                    <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Form panel */}
        {activeDomain ? (
          <div className="border border-slate-700/60 rounded-2xl bg-slate-900/40 p-6">
            <ArchForm key={activeDomain.id} domain={activeDomain} />
          </div>
        ) : (
          <div className="border border-dashed border-slate-700 rounded-2xl p-12 text-center">
            <p className="text-slate-500 text-sm">
              Select a domain above to start generating your architecture foundation model.
            </p>
          </div>
        )}
      </div>

      <footer className="border-t border-slate-800 py-5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center text-xs text-slate-700">
          Enterprise Foundation Model Generator · {totalDomains} Architecture Domains · Powered by Claude Sonnet 4.6
          · TOGAF · BIZBOK · DAMA-DMBOK · NIST · ISO Standards
        </div>
      </footer>
    </div>
  );
}
