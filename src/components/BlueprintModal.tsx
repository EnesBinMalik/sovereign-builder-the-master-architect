import React from 'react';
import { CAMPAIGN_PROJECTS } from '../data/campaigns';
import { TRANSLATIONS } from '../i18n/translations';
import { Language, ProjectId } from '../types/simulation';
import { X } from 'lucide-react';

interface BlueprintModalProps {
  lang: Language;
  projectId: ProjectId;
  onSelectProject: (id: ProjectId) => void;
  onClose: () => void;
}

export const BlueprintModal: React.FC<BlueprintModalProps> = ({
  lang,
  projectId,
  onSelectProject,
  onClose,
}) => {
  const t = TRANSLATIONS[lang];
  const project = CAMPAIGN_PROJECTS.find((p) => p.id === projectId) ?? CAMPAIGN_PROJECTS[0];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-stone-950/88 p-6">
      <div className="w-full max-w-4xl rounded-xl border border-sky-400/40 bg-[#0b274b] text-sky-50 shadow-2xl p-6 md:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-sky-300/25 pb-4">
          <div>
            <p className="font-mono-tech text-xs text-sky-300">{t.brandSignature}</p>
            <h2 className="font-display text-2xl font-bold mt-1">
              {lang === 'tr' ? project.titleTr : project.titleEn}
            </h2>
            <p className="text-xs text-sky-200 mt-0.5">
              {lang === 'tr' ? project.regionTr : project.regionEn}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg border border-sky-300/30 hover:bg-sky-900/50 text-sky-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Ozalit Technical Drawing Grid */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-7 border border-sky-300/30 rounded-lg bg-[#091f3d] p-4">
            <svg viewBox="0 0 420 240" className="w-full h-56">
              <defs>
                <pattern id="ozalitGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                  <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(186,230,253,0.16)" strokeWidth="1" />
                </pattern>
              </defs>
              <rect width="420" height="240" fill="url(#ozalitGrid)" />
              {/* Foundation & Rebar Layer */}
              <rect x="40" y="170" width="340" height="24" fill="none" stroke="#7dd3fc" strokeWidth="2" />
              <line x1="40" y1="182" x2="380" y2="182" stroke="#fbbf24" strokeDasharray="5 4" strokeWidth="1.5" />
              {/* Architectural Elevation */}
              {projectId === 'suspension_bridge' ? (
                <g stroke="#e0f2fe" strokeWidth="2" fill="none">
                  <line x1="110" y1="40" x2="110" y2="170" />
                  <line x1="310" y1="40" x2="310" y2="170" />
                  <path d="M 40 130 Q 110 40 210 125 Q 310 40 380 130" stroke="#fbbf24" />
                  <line x1="30" y1="130" x2="390" y2="130" strokeWidth="3" />
                </g>
              ) : projectId === 'hydro_dam' ? (
                <g stroke="#e0f2fe" strokeWidth="2" fill="none">
                  <path d="M 60 50 Q 210 110 360 50 L 340 170 L 80 170 Z" />
                  <line x1="80" y1="95" x2="340" y2="95" stroke="#38bdf8" strokeDasharray="6 4" />
                </g>
              ) : (
                <g stroke="#e0f2fe" strokeWidth="2" fill="none">
                  <rect x="75" y="80" width="270" height="90" />
                  <path d="M 165 170 L 165 125 A 45 45 0 0 1 255 125 L 255 170" stroke="#fbbf24" />
                  <polygon points="65,80 210,30 355,80" />
                </g>
              )}
              <text x="20" y="226" fill="#bae6fd" fontSize="10" fontFamily="IBM Plex Mono, monospace">
                ENES ÖZTÜRK — SOVEREIGN BUILDER v1.0 · SCALE 1:100
              </text>
            </svg>
            <p className="text-xs text-sky-200 mt-3 leading-relaxed">
              {lang === 'tr' ? project.blueprintNotesTr : project.blueprintNotesEn}
            </p>
          </div>

          <div className="md:col-span-5 flex flex-col justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-sky-300 mb-2">
                {lang === 'tr' ? 'Bölge / Proje Geçişi (Yükleme Ekranı Olmadan)' : 'Seamless Region Switch'}
              </p>
              <div className="space-y-1.5">
                {CAMPAIGN_PROJECTS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onSelectProject(p.id);
                      onClose();
                    }}
                    className={`w-full text-left px-3 py-2 rounded text-xs border transition-colors ${
                      p.id === projectId
                        ? 'bg-sky-500/25 border-sky-300 text-white font-semibold'
                        : 'bg-[#091f3d] border-sky-300/20 text-sky-200 hover:border-sky-300/50'
                    }`}
                  >
                    <span className="font-mono-tech mr-2 text-sky-300">{p.code}</span>
                    {lang === 'tr' ? p.titleTr : p.titleEn}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-sky-300/20 pt-3 text-xs text-sky-200 font-mono-tech">
              {t.chiefArchitect} · E-Studios
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
