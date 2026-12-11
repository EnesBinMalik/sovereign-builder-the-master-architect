import React from 'react';
import { HANDBOOK_ENTRIES } from '../data/handbook';
import { TRANSLATIONS } from '../i18n/translations';
import { Language } from '../types/simulation';
import { X } from 'lucide-react';

interface HandbookModalProps {
  lang: Language;
  onClose: () => void;
}

export const HandbookModal: React.FC<HandbookModalProps> = ({ lang, onClose }) => {
  const t = TRANSLATIONS[lang];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-stone-950/88 p-6">
      <div className="w-full max-w-4xl max-h-[86vh] flex flex-col rounded-xl border border-stone-800 bg-stone-900 text-stone-100 shadow-2xl">
        <div className="flex items-center justify-between px-6 py-5 border-b border-stone-800">
          <div>
            <p className="font-mono-tech text-xs text-amber-400">{t.brandSignature}</p>
            <h2 className="font-display text-2xl font-bold mt-1">{t.handbookBtn}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg border border-stone-700 hover:border-amber-500 text-stone-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
          {HANDBOOK_ENTRIES.map((entry) => (
            <article
              key={entry.id}
              className="rounded-lg border border-stone-800 bg-stone-950/75 p-5 flex flex-col justify-between"
            >
              <div>
                <h3 className="font-display text-base font-semibold text-stone-100">
                  <span className="font-mono-tech text-amber-400 mr-2">{entry.code}.</span>
                  {lang === 'tr' ? entry.titleTr : entry.titleEn}
                </h3>
                <p className="text-xs text-stone-300 leading-relaxed mt-2.5">
                  {lang === 'tr' ? entry.summaryTr : entry.summaryEn}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-stone-800/80 space-y-1.5">
                <p className="font-mono-tech text-xs text-amber-300">{entry.formula}</p>
                <p className="text-xs text-stone-400">
                  {lang === 'tr' ? entry.ruleTr : entry.ruleEn}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
};
