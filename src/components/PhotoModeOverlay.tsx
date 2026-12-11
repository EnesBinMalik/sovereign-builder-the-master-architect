import React, { useState } from 'react';
import { SovereignWorld } from '../engine/SovereignWorld';
import { TRANSLATIONS } from '../i18n/translations';
import { Language } from '../types/simulation';
import { Camera, Download, X } from 'lucide-react';

interface PhotoModeOverlayProps {
  lang: Language;
  world: SovereignWorld | null;
  onClose: () => void;
}

export const PhotoModeOverlay: React.FC<PhotoModeOverlayProps> = ({ lang, world, onClose }) => {
  const t = TRANSLATIONS[lang];
  const [azimuth, setAzimuth] = useState(45);
  const [elevation, setElevation] = useState(38);
  const [fov, setFov] = useState(42);
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);

  const updateParams = (az: number, el: number, f: number) => {
    setAzimuth(az);
    setElevation(el);
    setFov(f);
    world?.setPhotoParams(az, el, f);
  };

  const handleCapture = () => {
    if (!world) return;
    const rawDataUrl = world.capturePortfolioPhoto();
    // Stamp architectural Enes Öztürk portfolio frame onto exported image
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      ctx.fillStyle = 'rgba(12, 10, 9, 0.78)';
      ctx.fillRect(0, canvas.height - 64, canvas.width, 64);
      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 20px Outfit, sans-serif';
      ctx.fillText('ENES ÖZTÜRK — SOVEREIGN BUILDER v1.0', 28, canvas.height - 26);
      ctx.fillStyle = '#e7e5e4';
      ctx.font = '14px IBM Plex Mono, monospace';
      ctx.textAlign = 'right';
      ctx.fillText('E-STUDIOS · MASTER ARCHITECT PORTFOLIO', canvas.width - 28, canvas.height - 26);
      setCapturedUrl(canvas.toDataURL('image/png'));
    };
    img.src = rawDataUrl;
  };

  return (
    <div className="fixed inset-x-0 bottom-5 z-30 flex justify-center px-4 pointer-events-none">
      <div className="pointer-events-auto w-full max-w-2xl rounded-xl border border-stone-700 bg-stone-950/92 p-4 shadow-2xl">
        <div className="flex items-center justify-between pb-3 border-b border-stone-800">
          <div>
            <p className="font-mono-tech text-xs text-amber-400">{t.brandSignature}</p>
            <h3 className="font-display text-sm font-semibold text-stone-100">{t.photoModeBtn}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded border border-stone-700 text-stone-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-3 text-xs">
          <div>
            <div className="flex justify-between text-stone-300 mb-1">
              <span>{lang === 'tr' ? 'Güneş Açısı' : 'Sun Azimuth'}</span>
              <span className="font-mono-tech">{azimuth}°</span>
            </div>
            <input
              type="range"
              min={0}
              max={360}
              value={azimuth}
              onChange={(e) => updateParams(Number(e.target.value), elevation, fov)}
              className="w-full accent-amber-500"
            />
          </div>
          <div>
            <div className="flex justify-between text-stone-300 mb-1">
              <span>{lang === 'tr' ? 'Güneş Yüksekliği' : 'Sun Elevation'}</span>
              <span className="font-mono-tech">{elevation}°</span>
            </div>
            <input
              type="range"
              min={8}
              max={85}
              value={elevation}
              onChange={(e) => updateParams(azimuth, Number(e.target.value), fov)}
              className="w-full accent-amber-500"
            />
          </div>
          <div>
            <div className="flex justify-between text-stone-300 mb-1">
              <span>{lang === 'tr' ? 'Objektif (FOV)' : 'Lens FOV'}</span>
              <span className="font-mono-tech">{fov}°</span>
            </div>
            <input
              type="range"
              min={22}
              max={75}
              value={fov}
              onChange={(e) => updateParams(azimuth, elevation, Number(e.target.value))}
              className="w-full accent-amber-500"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-stone-800">
          <button
            type="button"
            onClick={handleCapture}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-xs"
          >
            <Camera className="w-4 h-4" />
            <span>{lang === 'tr' ? 'Portfolyo Karesi Çek' : 'Capture Portfolio Shot'}</span>
          </button>

          {capturedUrl && (
            <a
              href={capturedUrl}
              download={`EnesOzturk_SovereignBuilder_${Date.now()}.png`}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-amber-500 text-amber-300 text-xs font-medium hover:bg-amber-500/10"
            >
              <Download className="w-4 h-4" />
              <span>{lang === 'tr' ? 'PNG İndir' : 'Download PNG'}</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
};
