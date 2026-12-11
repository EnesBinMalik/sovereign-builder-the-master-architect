import React, { useRef } from 'react';
import { CAMPAIGN_PROJECTS } from '../data/campaigns';
import { TRANSLATIONS } from '../i18n/translations';
import { EnesBuildArchive, Language, ProjectId } from '../types/simulation';
import { Compass, FolderOpen, Globe, Play } from 'lucide-react';

interface TitleOverlayProps {
  lang: Language;
  onToggleLang: () => void;
  selectedProject: ProjectId;
  onSelectProject: (id: ProjectId) => void;
  onStart: () => void;
  onImportArchive: (archive: EnesBuildArchive) => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  lang,
  onToggleLang,
  selectedProject,
  onSelectProject,
  onStart,
  onImportArchive,
}) => {
  const t = TRANSLATIONS[lang];
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as EnesBuildArchive;
      if (parsed.format === 'ENESBUILD_V1') {
        onImportArchive(parsed);
        onStart();
      }
    } catch {
      // Ignore malformed archive
    }
  };

  const activeProj = CAMPAIGN_PROJECTS.find((p) => p.id === selectedProject) ?? CAMPAIGN_PROJECTS[0];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-stone-950/92 p-6 md:p-10">
      <div className="w-full max-w-5xl border border-stone-800 bg-stone-900/95 rounded-xl p-6 md:p-10 shadow-2xl">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-800 pb-5">
          <div>
            <p className="font-mono-tech text-xs tracking-wide text-amber-400">
              {t.brandSignature}
            </p>
            <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-stone-100 mt-1 text-balance">
              SOVEREIGN BUILDER: THE MASTER ARCHITECT
            </h1>
            <p className="text-sm text-stone-400 mt-1">
              {t.chiefArchitect} · {t.studioName}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleLang}
              className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-stone-200 border border-stone-700 rounded-lg hover:border-amber-500/60 transition-colors whitespace-nowrap"
            >
              <Globe className="w-4 h-4 text-amber-400" />
              <span>{lang === 'tr' ? 'TR / EN' : 'EN / TR'}</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-stone-200 border border-stone-700 rounded-lg hover:border-amber-500/60 transition-colors whitespace-nowrap"
            >
              <FolderOpen className="w-4 h-4 text-amber-400" />
              <span>{t.loadArchive}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".enesbuild,.json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
        </div>

        {/* Region / Campaign Grid + Selected Details */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-6 items-stretch">
          <div className="lg:col-span-7 flex flex-col gap-2.5">
            <p className="text-xs font-medium text-stone-400 mb-1">
              {t.campaignMode} & {t.freeArchitectMode}
            </p>
            {CAMPAIGN_PROJECTS.map((proj) => {
              const isSelected = proj.id === selectedProject;
              return (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => onSelectProject(proj.id)}
                  className={`w-full text-left px-4 py-3 rounded-lg border transition-colors ${
                    isSelected
                      ? 'bg-stone-800 border-amber-500/80 text-stone-100'
                      : 'bg-stone-950/60 border-stone-800 text-stone-300 hover:border-stone-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-display font-semibold text-sm">
                      {lang === 'tr' ? proj.titleTr : proj.titleEn}
                    </span>
                    <span className="font-mono-tech text-xs text-stone-400 shrink-0 tabular-nums">
                      {proj.code}
                    </span>
                  </div>
                  <p className="text-xs text-stone-400 mt-1">
                    {lang === 'tr' ? proj.regionTr : proj.regionEn} ·{' '}
                    <span className="font-mono-tech tabular-nums">
                      {proj.budget.toLocaleString('tr-TR')} ₺
                    </span>
                  </p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between border border-stone-800 rounded-lg bg-stone-950/70 p-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-mono-tech text-amber-400">
                <Compass className="w-4 h-4" />
                <span>{activeProj.code}</span>
              </div>
              <h2 className="font-display text-xl font-semibold text-stone-100 mt-2">
                {lang === 'tr' ? activeProj.titleTr : activeProj.titleEn}
              </h2>
              <p className="text-sm text-stone-300 leading-relaxed mt-3">
                {lang === 'tr' ? activeProj.summaryTr : activeProj.summaryEn}
              </p>

              <div className="mt-5 pt-4 border-t border-stone-800">
                <p className="text-xs font-medium text-stone-400 mb-2">
                  {lang === 'tr' ? 'Mühendislik Aşamaları' : 'Engineering Milestones'}
                </p>
                <ul className="space-y-1.5 text-xs text-stone-300">
                  {(lang === 'tr' ? activeProj.milestonesTr : activeProj.milestonesEn).map((m, idx) => (
                    <li key={idx} className="leading-snug">
                      <span className="font-mono-tech text-amber-400 mr-2">0{idx + 1}.</span>
                      {m}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-stone-800 flex items-center justify-between gap-4">
              <div className="text-xs text-stone-400">
                <span>{t.chiefArchitect}</span>
              </div>
              <button
                type="button"
                onClick={onStart}
                className="flex items-center gap-2 px-5 py-2.5 bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-sm rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{t.enterSite}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
