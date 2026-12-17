import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Clock, Layers, Sparkles } from 'lucide-react';
import {
  CATALOG_SYLLABUS_STUBS,
  COMPLETE_CHAPTERS,
  GRADES,
  SUBJECTS,
  type CycleId,
} from '../data/curriculumCatalog.ts';

interface CurriculumBrowserProps {
  selectedGrade: string;
  onSelectGrade: (gradeCode: string) => void;
  onOpenChapter: (slug: string) => void;
  onOpenGeneratorWithContext: (gradeCode: string, subjectCode: string) => void;
  onOpenTutorWithContext: (gradeCode: string, cycle: CycleId, subjectName: string, title: string) => void;
}

export const CurriculumBrowser: React.FC<CurriculumBrowserProps> = ({
  selectedGrade,
  onSelectGrade,
  onOpenChapter,
  onOpenGeneratorWithContext,
  onOpenTutorWithContext,
}) => {
  const gradeInfo = useMemo(
    () => GRADES.find((g) => g.code === selectedGrade) || GRADES[7],
    [selectedGrade],
  );

  const availableSubjects = useMemo(
    () => SUBJECTS.filter((s) => s.cycles.includes(gradeInfo.cycle)),
    [gradeInfo.cycle],
  );

  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [selectedSpecialties, setSelectedSpecialties] = useState<string[]>([
    'spe-maths',
    'spe-pc',
    'spe-hggsp',
  ]);

  const toggleSpecialty = (code: string) => {
    setSelectedSpecialties((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : prev.length < 3 ? [...prev, code] : prev,
    );
  };

  const completeForGrade = COMPLETE_CHAPTERS.filter(
    (c) =>
      c.gradeCode === gradeInfo.code &&
      (selectedSubject === 'all' || c.subjectCode === selectedSubject),
  );

  const stubsForGrade = CATALOG_SYLLABUS_STUBS.filter(
    (s) =>
      s.gradeCode === gradeInfo.code &&
      (selectedSubject === 'all' || s.subjectCode === selectedSubject),
  );

  const cycleLabel =
    gradeInfo.cycle === 'primaire'
      ? 'SAVIA Kids · École Primaire'
      : gradeInfo.cycle === 'college'
        ? 'SAVIA Collège'
        : 'SAVIA Lycée';

  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
        <div>
          <p className="text-xs font-semibold text-[#00B4A6] mb-1.5">
            {cycleLabel} · Programme français applicable en Tunisie
          </p>
          <h1 className="font-display font-extrabold text-3xl text-[#0B2D5B]">
            Parcours {gradeInfo.code} — {gradeInfo.label}
          </h1>
          <p className="text-sm text-[#0B2D5B]/75 mt-1.5 max-w-2xl">{gradeInfo.description}</p>
        </div>

        <button
          onClick={() =>
            onOpenTutorWithContext(
              gradeInfo.code,
              gradeInfo.cycle,
              'Programme général',
              `Révisions ${gradeInfo.code}`,
            )
          }
          className="px-4 py-2.5 rounded-xl bg-[#0B2D5B] text-white text-sm font-semibold hover:bg-[#0B2D5B]/90 transition-colors inline-flex items-center gap-2 self-start cursor-pointer whitespace-nowrap"
        >
          <Sparkles className="w-4 h-4 text-[#F4C430]" />
          Demander au Tuteur IA ({gradeInfo.code})
        </button>
      </div>

      {/* 12-GRADE SELECTOR BAR */}
      <div className="mb-8 p-3 rounded-2xl bg-white border border-[#0B2D5B]/12 overflow-x-auto">
        <div className="flex items-center gap-1.5 min-w-max">
          {GRADES.map((g) => (
            <button
              key={g.code}
              onClick={() => {
                onSelectGrade(g.code);
                setSelectedSubject('all');
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                g.code === gradeInfo.code
                  ? 'bg-[#00B4A6] text-white'
                  : 'text-[#0B2D5B]/75 hover:bg-[#0B2D5B]/5 hover:text-[#0B2D5B]'
              }`}
            >
              {g.code}
            </button>
          ))}
        </div>
      </div>

      {/* LYCÉE SPECIALTIES CONFIGURATOR */}
      {gradeInfo.cycle === 'lycee' && (gradeInfo.code === 'Première' || gradeInfo.code === 'Terminale') && (
        <div className="mb-8 p-5 rounded-2xl bg-[#D6F5E3]/30 border border-[#00B4A6]/25">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
            <div>
              <h2 className="font-display font-bold text-base text-[#0B2D5B]">
                Mes enseignements de spécialité ({gradeInfo.code})
              </h2>
              <p className="text-xs text-[#0B2D5B]/75">
                Configure jusqu’à 3 spécialités pour personnaliser tes chapitres et révisions du Bac.
              </p>
            </div>
            <span className="text-xs font-semibold text-[#00B4A6] font-mono-num">
              {selectedSpecialties.length} / 3 sélectionnées
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {SUBJECTS.filter((s) => s.isSpecialty).map((sp) => {
              const active = selectedSpecialties.includes(sp.code);
              return (
                <button
                  key={sp.code}
                  onClick={() => toggleSpecialty(sp.code)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0B2D5B] text-white border-[#0B2D5B]'
                      : 'bg-white text-[#0B2D5B]/80 border-[#0B2D5B]/15 hover:border-[#00B4A6]'
                  }`}
                >
                  {sp.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* SUBJECT FILTER */}
      <div className="flex flex-wrap items-center gap-2 mb-8">
        <button
          onClick={() => setSelectedSubject('all')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            selectedSubject === 'all'
              ? 'bg-[#0B2D5B] text-white'
              : 'bg-white border border-[#0B2D5B]/12 text-[#0B2D5B]/80 hover:border-[#00B4A6]'
          }`}
        >
          Toutes les matières
        </button>
        {availableSubjects.map((sub) => (
          <button
            key={sub.code}
            onClick={() => setSelectedSubject(sub.code)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              selectedSubject === sub.code
                ? 'bg-[#0B2D5B] text-white'
                : 'bg-white border border-[#0B2D5B]/12 text-[#0B2D5B]/80 hover:border-[#00B4A6]'
            }`}
          >
            {sub.name}
          </button>
        ))}
      </div>

      {/* SECTION A: COMPLETE 17-STEP CHAPTERS */}
      <div className="mb-12">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-bold text-xl text-[#0B2D5B]">
            Chapitres complets disponibles (17 étapes pédagogiques)
          </h2>
          <span className="text-xs text-[#00B4A6] font-semibold">Contenu intégral vérifié</span>
        </div>

        {completeForGrade.length === 0 ? (
          <div className="p-6 rounded-2xl bg-white border border-[#0B2D5B]/12 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="font-semibold text-[#0B2D5B] mb-1">
                Les chapitres pilotes complets sont disponibles en CM2, 4e et Terminale.
              </p>
              <p className="text-sm text-[#0B2D5B]/75">
                Tu peux ouvrir immédiatement un chapitre complet ou générer une fiche sur mesure
                pour la classe de {gradeInfo.code}.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <button
                onClick={() => onOpenChapter('4e-maths-pythagore')}
                className="px-4 py-2 rounded-lg bg-[#00B4A6] text-white text-xs font-semibold hover:bg-[#009b8f] cursor-pointer"
              >
                Ouvrir Pythagore (4e)
              </button>
              <button
                onClick={() =>
                  onOpenGeneratorWithContext(
                    gradeInfo.code,
                    selectedSubject === 'all' ? 'maths' : selectedSubject,
                  )
                }
                className="px-4 py-2 rounded-lg border border-[#0B2D5B]/20 text-[#0B2D5B] text-xs font-semibold hover:border-[#0B2D5B] cursor-pointer"
              >
                Générer une fiche {gradeInfo.code}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {completeForGrade.map((ch) => {
              const subName = SUBJECTS.find((s) => s.code === ch.subjectCode)?.name || ch.subjectCode;
              return (
                <article
                  key={ch.slug}
                  className="p-6 rounded-2xl bg-white border border-[#00B4A6]/40 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#00B4A6] font-semibold mb-2">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{subName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{ch.gradeCode}</span>
                      <span aria-hidden="true">·</span>
                      <span>Complet 17/17 étapes</span>
                    </div>
                    <h3 className="font-display font-bold text-xl text-[#0B2D5B] mb-2">
                      {ch.title}
                    </h3>
                    <p className="text-sm text-[#0B2D5B]/75 leading-relaxed mb-4">
                      {ch.presentation}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#0B2D5B]/10 flex items-center justify-between">
                    <span className="text-xs text-[#0B2D5B]/65 inline-flex items-center gap-1.5 font-mono-num">
                      <Clock className="w-3.5 h-3.5" /> {ch.durationMinutes} min
                    </span>
                    <button
                      onClick={() => onOpenChapter(ch.slug)}
                      className="px-4 py-2 rounded-lg bg-[#00B4A6] hover:bg-[#009b8f] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      Commencer le chapitre <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* SECTION B: STRUCTURED SYLLABUS (DISTINGUISHED CLEARLY FROM COMPLETE CHAPTERS) */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-bold text-xl text-[#0B2D5B]">
            Modules du programme {gradeInfo.code} (en cours de production éditoriale)
          </h2>
          <span className="text-xs text-[#0B2D5B]/60">Objectifs officiels structurés</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {(stubsForGrade.length > 0
            ? stubsForGrade
            : availableSubjects.slice(0, 6).map((sub) => ({
                slug: `${gradeInfo.code.toLowerCase()}-${sub.code}-module`,
                gradeCode: gradeInfo.code,
                subjectCode: sub.code,
                title: `${sub.name} — Parcours ${gradeInfo.code}`,
                durationMinutes: 30,
                objectives: [
                  `Notions clés du programme de ${gradeInfo.code}`,
                  'Entraînement guidé avec SAVIA IA et fiches importées',
                ],
              }))
          ).map((mod) => {
            const subName = SUBJECTS.find((s) => s.code === mod.subjectCode)?.name || mod.subjectCode;
            return (
              <div
                key={mod.slug}
                className="p-5 rounded-xl bg-white border border-[#0B2D5B]/12 flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs text-[#0B2D5B]/60 font-medium mb-1.5">
                    {subName} · Module structuré
                  </div>
                  <h3 className="font-display font-bold text-base text-[#0B2D5B] mb-2">
                    {mod.title}
                  </h3>
                  <ul className="space-y-1 text-xs text-[#0B2D5B]/75 mb-4">
                    {mod.objectives.map((obj) => (
                      <li key={obj} className="flex items-start gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-[#00B4A6] shrink-0 mt-0.5" />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-3 border-t border-[#0B2D5B]/8 flex items-center justify-between gap-2">
                  <button
                    onClick={() => onOpenGeneratorWithContext(gradeInfo.code, mod.subjectCode)}
                    className="text-xs font-semibold text-[#00B4A6] hover:text-[#0B2D5B] cursor-pointer"
                  >
                    Créer une fiche IA
                  </button>
                  <button
                    onClick={() =>
                      onOpenTutorWithContext(gradeInfo.code, gradeInfo.cycle, subName, mod.title)
                    }
                    className="text-xs font-semibold text-[#0B2D5B] hover:text-[#00B4A6] cursor-pointer"
                  >
                    Réviser avec SAVIA IA
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* QUICK ACCESS TO OTHER COMPLETE DEMO CHAPTERS */}
      <div className="mt-12 pt-8 border-t border-[#0B2D5B]/10">
        <p className="text-xs font-semibold text-[#0B2D5B]/65 mb-3">
          Accès direct aux 4 chapitres complets de démonstration (CP–Terminale) :
        </p>
        <div className="flex flex-wrap gap-2.5">
          {COMPLETE_CHAPTERS.map((ch) => (
            <button
              key={ch.slug}
              onClick={() => onOpenChapter(ch.slug)}
              className="px-3.5 py-2 rounded-lg bg-white border border-[#0B2D5B]/15 hover:border-[#00B4A6] text-xs font-semibold text-[#0B2D5B] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#00B4A6]" />
              {ch.gradeCode} · {ch.title}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
