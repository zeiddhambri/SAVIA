import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, FileUp, ShieldCheck, Sparkles } from 'lucide-react';
import { GRADES, SUBJECTS } from '../data/curriculumCatalog.ts';
import { auth } from '../lib/firebase.ts';

interface AiResourceGeneratorProps {
  initialGrade?: string;
  initialSubject?: string;
}

interface GeneratedResource {
  title: string;
  summary: string;
  keyPoints: string[];
  quizQuestions: Array<{
    question: string;
    options: string[];
    correctAnswer: string;
    explanation: string;
  }>;
  flashcards: Array<{ front: string; back: string }>;
  uncertaintyNotice: string;
}

export const AiResourceGenerator: React.FC<AiResourceGeneratorProps> = ({
  initialGrade = '4e',
  initialSubject = 'maths',
}) => {
  const [gradeCode, setGradeCode] = useState(initialGrade);
  const [subjectCode, setSubjectCode] = useState(initialSubject);
  const [resourceType, setResourceType] = useState('fiche');
  const [textContent, setTextContent] = useState('');
  const [fileBase64, setFileBase64] = useState('');
  const [fileMimeType, setFileMimeType] = useState('');
  const [fileName, setFileName] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState<GeneratedResource | null>(null);
  const [privacyNotice, setPrivacyNotice] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setErrorMsg('Le fichier ne doit pas dépasser 6 Mo.');
      return;
    }
    const allowed = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setErrorMsg('Formats acceptés : PDF, PNG, JPG ou WEBP.');
      return;
    }
    setErrorMsg('');
    setFileName(file.name);
    setFileMimeType(file.type);
    const reader = new FileReader();
    reader.onload = () => {
      const raw = String(reader.result || '');
      const base64 = raw.includes(',') ? raw.split(',')[1] : raw;
      setFileBase64(base64);
    };
    reader.readAsDataURL(file);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (auth.currentUser) {
        const token = await auth.currentUser.getIdToken();
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch('/api/ai/generate-resource', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          gradeCode,
          subjectCode,
          resourceType,
          textContent,
          fileBase64,
          fileMimeType,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Impossible de générer la ressource.');
      } else {
        setResult(data.resource);
        setPrivacyNotice(data.privacyNotice || '');
      }
    } catch {
      setErrorMsg('Erreur réseau lors de la génération.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      <div className="mb-8">
        <p className="text-xs font-bold text-[#6256D9] mb-1.5">
          SAVI IA · Transformation sécurisée de supports
        </p>
        <h1 className="font-display font-bold text-3xl text-[#1E1B3A]">
          Générateur de fiches, quiz et flashcards
        </h1>
        <p className="text-sm text-[#1E1B3A]/75 mt-1 max-w-2xl">
          Importez un PDF, une photo de cahier ou collez vos notes : SAVIA structure votre révision
          selon votre niveau et votre matière sans conserver le document original.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-5 p-6 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm space-y-4 self-start"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#1E1B3A] mb-1">
                Niveau (obligatoire)
              </label>
              <select
                value={gradeCode}
                onChange={(e) => setGradeCode(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#6256D9]/20 bg-[#F5F3EC] text-sm"
              >
                {GRADES.map((g) => (
                  <option key={g.code} value={g.code}>
                    {g.code} — {g.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E1B3A] mb-1">
                Matière (obligatoire)
              </label>
              <select
                value={subjectCode}
                onChange={(e) => setSubjectCode(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#6256D9]/20 bg-[#F5F3EC] text-sm"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1E1B3A] mb-1">
              Type de ressource à produire
            </label>
            <select
              value={resourceType}
              onChange={(e) => setResourceType(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-[#6256D9]/20 bg-[#F5F3EC] text-sm"
            >
              <option value="fiche">Fiche de révision complète</option>
              <option value="resume">Résumé structuré</option>
              <option value="quiz">Quiz + corrigé détaillé</option>
              <option value="flashcards">Jeu de flashcards</option>
              <option value="exercices">Série d’exercices progressifs</option>
              <option value="evaluation">Évaluation + barème</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1E1B3A] mb-1">
              Importer un PDF ou une photo de cours (optionnel)
            </label>
            <label className="flex items-center justify-center gap-2 px-4 py-4 rounded-xl border border-dashed border-[#6256D9] bg-[#6256D9]/8 text-xs font-semibold text-[#1E1B3A] cursor-pointer hover:bg-[#6256D9]/15">
              <FileUp className="w-4 h-4 text-[#6256D9]" />
              <span>{fileName ? fileName : 'Sélectionner un PDF, PNG ou JPG (max 6 Mo)'}</span>
              <input
                type="file"
                accept=".pdf,image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1E1B3A] mb-1">
              Ou coller le texte / les notes du cours
            </label>
            <textarea
              rows={5}
              value={textContent}
              onChange={(e) => setTextContent(e.target.value)}
              placeholder="Colle ici un extrait de cours, des définitions ou un énoncé à transformer en fiche de révision..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#6256D9]/20 bg-[#F5F3EC] text-sm focus:outline-none focus:border-[#6256D9]"
            />
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-[#FF7185]/15 border border-[#FF7185]/40 text-xs text-[#1E1B3A] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-[#FF7185] shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#6256D9] hover:bg-[#5145c7] disabled:opacity-50 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#FFB84D]" />
            {loading ? 'Analyse pédagogique en cours...' : 'Générer la ressource'}
          </button>

          <p className="text-[11px] text-[#1E1B3A]/65 flex items-start gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#46C7A5] shrink-0" />
            Traitement éphémère en mémoire : le fichier importé n’est ni conservé ni réutilisé.
          </p>
        </form>

        <div className="lg:col-span-7">
          {!result ? (
            <div className="p-10 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm text-center space-y-3">
              <p className="font-display font-bold text-lg text-[#1E1B3A]">
                Votre ressource structurée apparaîtra ici
              </p>
              <p className="text-sm text-[#1E1B3A]/70 max-w-md mx-auto">
                Sélectionnez un niveau (CP–Terminale) et une matière, puis importez une photo de
                notes, un PDF ou un texte de cours.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {privacyNotice && (
                <div className="p-3.5 rounded-xl bg-[#46C7A5]/15 border border-[#46C7A5]/35 text-xs text-[#1E1B3A] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#46C7A5] shrink-0" />
                  <span>{privacyNotice}</span>
                </div>
              )}

              <div className="p-6 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm space-y-4">
                <h2 className="font-display font-bold text-2xl text-[#1E1B3A]">{result.title}</h2>
                <p className="text-sm text-[#1E1B3A]/85 leading-relaxed">{result.summary}</p>

                {result.keyPoints?.length > 0 && (
                  <div>
                    <h3 className="font-display font-bold text-sm text-[#6256D9] mb-2">
                      Points essentiels à retenir
                    </h3>
                    <ul className="space-y-1.5 list-disc list-inside text-sm text-[#1E1B3A]">
                      {result.keyPoints.map((kp) => (
                        <li key={kp}>{kp}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.uncertaintyNotice && (
                  <div className="p-3.5 rounded-xl bg-[#FFB84D]/20 border border-[#FFB84D]/45 text-xs text-[#1E1B3A]">
                    <strong>Suggestion générée par IA · Contrôle recommandé :</strong> {result.uncertaintyNotice}
                  </div>
                )}
              </div>

              {result.quizQuestions?.length > 0 && (
                <div className="p-6 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm space-y-4">
                  <h3 className="font-display font-bold text-lg text-[#1E1B3A]">
                    Quiz & corrigé générés
                  </h3>
                  {result.quizQuestions.map((q, idx) => (
                    <div key={idx} className="p-4 rounded-xl bg-[#F5F3EC] border border-[#6256D9]/10 space-y-1.5">
                      <p className="font-semibold text-sm text-[#1E1B3A]">
                        {idx + 1}. {q.question}
                      </p>
                      <p className="text-xs text-[#46C7A5] font-bold">
                        Réponse : {q.correctAnswer}
                      </p>
                      <p className="text-xs text-[#1E1B3A]/75">{q.explanation}</p>
                    </div>
                  ))}
                </div>
              )}

              {result.flashcards?.length > 0 && (
                <div className="p-6 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm space-y-3">
                  <h3 className="font-display font-bold text-lg text-[#1E1B3A]">Flashcards</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {result.flashcards.map((fc, idx) => (
                      <div key={idx} className="p-4 rounded-xl bg-[#F5F3EC] border border-[#6256D9]/10">
                        <p className="text-xs font-bold text-[#1E1B3A] mb-1">{fc.front}</p>
                        <p className="text-xs text-[#1E1B3A]/75">{fc.back}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
