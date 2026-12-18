import React, { useState } from 'react';
import { Volume2, VolumeX, FileText } from 'lucide-react';
import type { ExerciseHotspot } from '../data/curriculumCatalog.ts';

interface AudioPromptPlayerProps {
  text: string;
  lang?: 'fr-FR' | 'en-US' | 'ar-TN';
}

export const AudioPromptPlayer: React.FC<AudioPromptPlayerProps> = ({
  text,
  lang = 'fr-FR',
}) => {
  const [speaking, setSpeaking] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const speechSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';

  const handleSpeak = () => {
    if (!speechSupported) {
      setShowTranscript(true);
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = lang;
      utter.rate = 0.88;
      utter.onstart = () => setSpeaking(true);
      utter.onend = () => setSpeaking(false);
      utter.onerror = () => {
        setSpeaking(false);
        setShowTranscript(true);
      };
      window.speechSynthesis.speak(utter);
    } catch {
      setSpeaking(false);
      setShowTranscript(true);
    }
  };

  return (
    <div className="p-4 rounded-2xl bg-[#EFEBFD]/70 border border-[#6256D9]/20 space-y-2.5">
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={handleSpeak}
          className="px-4 py-2.5 min-h-[44px] rounded-full bg-[#6256D9] hover:bg-[#5145c7] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
        >
          {speechSupported ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          <span>{speaking ? 'Lecture audio en cours...' : 'Écouter la consigne audio'}</span>
        </button>

        <button
          type="button"
          onClick={() => setShowTranscript((v) => !v)}
          className="px-3.5 py-2 min-h-[44px] rounded-full bg-white border border-[#6256D9]/25 text-xs font-bold text-[#1E1B3A] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <FileText className="w-3.5 h-3.5 text-[#6256D9]" />
          <span>{showTranscript ? 'Masquer le texte' : 'Lire la transcription'}</span>
        </button>
      </div>

      {!speechSupported && (
        <p className="text-[11px] text-[#1E1B3A]/70">
          La synthèse vocale n’est pas disponible sur ce navigateur : utilise la transcription écrite ci-dessous.
        </p>
      )}

      {showTranscript && (
        <div className="p-3 rounded-xl bg-white border border-[#6256D9]/15 text-sm font-semibold text-[#1E1B3A]">
          « {text} »
        </div>
      )}
    </div>
  );
};

interface InteractiveSceneBoardProps {
  scene?: 'shapes' | 'plant' | 'clock' | 'classroom';
  hotspots: ExerciseHotspot[];
  selectedHotspotId?: string;
  onSelectHotspot: (id: string) => void;
  checked?: boolean;
  correctHotspotId?: string;
}

export const InteractiveSceneBoard: React.FC<InteractiveSceneBoardProps> = ({
  scene = 'shapes',
  hotspots,
  selectedHotspotId,
  onSelectHotspot,
  checked = false,
  correctHotspotId,
}) => {
  return (
    <div className="space-y-3">
      <div className="relative rounded-2xl bg-[#F5F3EC] border border-[#6256D9]/20 p-4 overflow-hidden">
        {scene === 'plant' && (
          <svg viewBox="0 0 320 220" className="w-full max-w-md mx-auto h-48" aria-label="Schéma interactif de la plante">
            {/* Sky & Soil */}
            <rect x="0" y="0" width="320" height="150" rx="12" fill="#E8F9F3" />
            <rect x="0" y="150" width="320" height="70" rx="8" fill="#D9B38C" />
            <line x1="0" y1="150" x2="320" y2="150" stroke="#8C5E3C" strokeWidth="3" />
            {/* Roots */}
            <path d="M160 150 C145 170 130 185 120 200 M160 150 C160 175 162 195 162 208 M160 150 C178 170 190 185 202 200" stroke="#7A4E2D" strokeWidth="4" fill="none" strokeLinecap="round" />
            {/* Stem */}
            <path d="M160 150 L160 58" stroke="#46C7A5" strokeWidth="8" strokeLinecap="round" />
            {/* Leaf */}
            <path d="M160 110 C190 92 225 96 232 115 C208 130 178 126 160 110 Z" fill="#46C7A5" stroke="#1E1B3A" strokeWidth="2" />
            <path d="M160 122 C130 105 98 110 92 128 C115 142 142 138 160 122 Z" fill="#46C7A5" stroke="#1E1B3A" strokeWidth="2" />
            {/* Flower */}
            <circle cx="160" cy="48" r="20" fill="#FF7185" stroke="#1E1B3A" strokeWidth="2" />
            <circle cx="160" cy="48" r="8" fill="#FFB84D" />
          </svg>
        )}

        {scene === 'clock' && (
          <svg viewBox="0 0 320 220" className="w-full max-w-md mx-auto h-48" aria-label="Horloge interactive">
            <circle cx="160" cy="110" r="88" fill="#FFFFFF" stroke="#6256D9" strokeWidth="6" />
            <text x="152" y="42" fontSize="14" fontWeight="bold" fill="#1E1B3A">12</text>
            <text x="225" y="115" fontSize="14" fontWeight="bold" fill="#1E1B3A">3</text>
            <text x="156" y="185" fontSize="14" fontWeight="bold" fill="#1E1B3A">6</text>
            <text x="84" y="115" fontSize="14" fontWeight="bold" fill="#1E1B3A">9</text>
            {/* Minute hand (tall, rose) */}
            <line x1="160" y1="110" x2="160" y2="48" stroke="#FF7185" strokeWidth="5" strokeLinecap="round" />
            {/* Hour hand (short, violet) */}
            <line x1="160" y1="110" x2="210" y2="110" stroke="#6256D9" strokeWidth="7" strokeLinecap="round" />
            <circle cx="160" cy="110" r="6" fill="#FFB84D" />
          </svg>
        )}

        {(scene === 'shapes' || scene === 'classroom') && (
          <svg viewBox="0 0 320 180" className="w-full max-w-md mx-auto h-44" aria-label="Atelier de formes géométriques">
            {/* Circle */}
            <circle cx="68" cy="90" r="36" fill="#FFB84D" stroke="#1E1B3A" strokeWidth="2.5" />
            {/* Triangle */}
            <polygon points="160,46 118,128 202,128" fill="#FF7185" stroke="#1E1B3A" strokeWidth="2.5" />
            {/* Square */}
            <rect x="218" y="54" width="68" height="68" rx="6" fill="#6256D9" stroke="#1E1B3A" strokeWidth="2.5" />
          </svg>
        )}
      </div>

      {/* Tactile clickable zone selector buttons aligned to the scene */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {hotspots.map((spot) => {
          const isSelected = selectedHotspotId === spot.id;
          let style = 'bg-white border-[#6256D9]/20 text-[#1E1B3A] hover:border-[#6256D9]';
          if (checked) {
            if (spot.id === correctHotspotId) {
              style = 'bg-[#46C7A5]/20 border-[#46C7A5] text-[#1E1B3A] font-bold';
            } else if (isSelected) {
              style = 'bg-[#FF7185]/20 border-[#FF7185] text-[#1E1B3A]';
            }
          } else if (isSelected) {
            style = 'bg-[#EFEBFD] border-[#6256D9] text-[#6256D9] font-bold';
          }

          return (
            <button
              key={spot.id}
              type="button"
              onClick={() => onSelectHotspot(spot.id)}
              className={`min-h-[44px] px-4 py-2.5 rounded-2xl border-2 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${style}`}
            >
              <span
                className="w-3 h-3 rounded-full shrink-0"
                style={{ backgroundColor: spot.color || '#6256D9' }}
                aria-hidden="true"
              />
              <span>{spot.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
