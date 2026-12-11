import React from 'react';
import { CAMPAIGN_PROJECTS } from '../data/campaigns';
import { TRANSLATIONS } from '../i18n/translations';
import { WorldSnapshot } from '../engine/SovereignWorld';
import { Language } from '../types/simulation';
import { BookOpen, Camera, FileSpreadsheet, Globe, Home, Save, Volume2, VolumeX } from 'lucide-react';

interface TopCornerBarProps {
  lang: Language;
  snapshot: WorldSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onToggleLang: () => void;
  onOpenBlueprint: () => void;
  onOpenHandbook: () => void;
  onOpenPhoto: () => void;
  onExportArchive: () => void;
  onReturnTitle: () => void;
}

export const TopCornerBar: React.FC<TopCornerBarProps> = ({
  lang,
  snapshot,
  muted,
  onToggleMute,
  onToggleLang,
  onOpenBlueprint,
  onOpenHandbook,
  onOpenPhoto,
  onExportArchive,
  onReturnTitle,
}) => {
  const t = TRANSLATIONS[lang];
  const project = CAMPAIGN_PROJECTS.find((p) => p.id === snapshot.projectId);
  const projectTitle = project ? (lang === 'tr' ? project.titleTr : project.titleEn) : '';

  return (
    <header className="fixed top-4 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-4 pointer-events-none">
      {/* Zone 1: Signature & Clean Unboxed Project Telemetry */}
      <div className="pointer-events-auto flex items-center gap-4 px-4 py-2.5 rounded-lg bg-stone-950/88 border border-stone-800">
        <button
          type="button"
          onClick={onReturnTitle}
          title={projectTitle}
          className="flex items-center gap-2 text-stone-200 hover:text-amber-400 transition-colors whitespace-nowrap shrink-0"
        >
          <Home className="w-4 h-4 text-amber-400" />
          <span className="font-display font-semibold text-sm tracking-tight">
            ENES ÖZTÜRK — SOVEREIGN BUILDER
          </span>
        </button>

        <span className="hidden sm:inline text-stone-700" aria-hidden="true">|</span>

        <div className="hidden md:flex items-center gap-3 text-xs text-stone-300 tabular-nums whitespace-nowrap">
          <span className="text-stone-400">{projectTitle}</span>
          <span aria-hidden="true">·</span>
          <span>
            {t.budgetLabel}:{' '}
            <strong className="font-mono-tech text-amber-400 font-medium">
              {snapshot.logistics.budget.toLocaleString('tr-TR')} ₺
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {t.wasteLabel}:{' '}
            <strong className="font-mono-tech text-stone-200 font-medium">
              %{snapshot.logistics.wastePct}
            </strong>
          </span>
          {snapshot.projectId === 'hydro_dam' && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                {t.powerLabel}:{' '}
                <strong className="font-mono-tech text-sky-400 font-medium">
                  {snapshot.environment.turbineMw} MW
                </strong>
              </span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span className={snapshot.inspection.certified ? 'text-emerald-400 font-medium' : 'text-stone-400'}>
            {snapshot.inspection.certified ? t.certifiedOk : t.pendingCert}
          </span>
        </div>
      </div>

      {/* Zone 2: Functional Action Controls */}
      <div className="pointer-events-auto flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-stone-950/88 border border-stone-800">
        <button
          type="button"
          onClick={onOpenBlueprint}
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-stone-200 hover:text-amber-400 rounded-md transition-colors whitespace-nowrap"
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-amber-400" />
          <span className="hidden lg:inline">{t.blueprintBtn}</span>
        </button>
        <button
          type="button"
          onClick={onOpenHandbook}
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-stone-200 hover:text-amber-400 rounded-md transition-colors whitespace-nowrap"
        >
          <BookOpen className="w-3.5 h-3.5 text-amber-400" />
          <span className="hidden lg:inline">{t.handbookBtn}</span>
        </button>
        <button
          type="button"
          onClick={onOpenPhoto}
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-stone-200 hover:text-amber-400 rounded-md transition-colors whitespace-nowrap"
        >
          <Camera className="w-3.5 h-3.5 text-amber-400" />
          <span className="hidden xl:inline">{t.photoModeBtn}</span>
        </button>
        <button
          type="button"
          onClick={onExportArchive}
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-stone-200 hover:text-amber-400 rounded-md transition-colors whitespace-nowrap"
        >
          <Save className="w-3.5 h-3.5 text-amber-400" />
          <span className="hidden xl:inline">{t.saveArchive}</span>
        </button>
        <button
          type="button"
          onClick={onToggleLang}
          aria-label="Language"
          className="flex items-center gap-1 px-2 py-1.5 text-xs font-mono-tech text-stone-300 hover:text-amber-400 rounded-md transition-colors"
        >
          <Globe className="w-3.5 h-3.5" />
          <span>{lang.toUpperCase()}</span>
        </button>
        <button
          type="button"
          onClick={onToggleMute}
          aria-label="Mute"
          className="p-1.5 text-stone-300 hover:text-amber-400 rounded-md transition-colors"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
};
