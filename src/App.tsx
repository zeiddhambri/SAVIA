import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Menu, Sparkles, X } from 'lucide-react';
import { auth, authFetch, logOut, signInWithGoogle } from './lib/firebase.ts';
import { GRADES, type CycleId } from './data/curriculumCatalog.ts';
import type { AccountBundle, AppView, TutorContext } from './types/savia.ts';
import { SaviaLogo } from './components/SaviaBrand.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { CurriculumBrowser } from './components/CurriculumBrowser.tsx';
import { ChapterWorkspace } from './components/ChapterWorkspace.tsx';
import { InteractiveTools } from './components/InteractiveTools.tsx';
import { AiResourceGenerator } from './components/AiResourceGenerator.tsx';
import { ExamPrepView } from './components/ExamPrepView.tsx';
import { RoleDashboards } from './components/RoleDashboards.tsx';
import { PricingAndPrivacyView } from './components/PricingAndPrivacyView.tsx';
import { AiTutorDrawer } from './components/AiTutorDrawer.tsx';

export default function App() {
  const [view, setView] = useState<AppView>('landing');
  const [selectedGrade, setSelectedGrade] = useState<string>('4e');
  const [activeChapterSlug, setActiveChapterSlug] = useState<string>('4e-maths-pythagore');
  const [generatorPreset, setGeneratorPreset] = useState<{ grade: string; subject: string }>({
    grade: '4e',
    subject: 'maths',
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [account, setAccount] = useState<AccountBundle | null>(null);
  const [authError, setAuthError] = useState<string>('');

  const [tutorOpen, setTutorOpen] = useState(false);
  const [tutorContext, setTutorContext] = useState<TutorContext>({
    gradeCode: '4e',
    cycle: 'college',
    subjectName: 'Mathématiques',
    chapterTitle: 'Théorème de Pythagore et triangle rectangle',
    chapterSummary: 'Calcul de l’hypoténuse et réciproque dans un triangle rectangle.',
  });

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const res = await authFetch('/api/auth/sync', { method: 'POST' });
          if (res.ok) {
            const bundle = (await res.json()) as AccountBundle;
            setAccount(bundle);
            if (bundle.studentProfile?.gradeCode) {
              setSelectedGrade(bundle.studentProfile.gradeCode);
            }
          }
        } catch {
          // Keep session resilient if network lags
        }
      } else {
        setAccount(null);
      }
    });
    return () => unsub();
  }, []);

  const handleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithGoogle();
    } catch {
      setAuthError('Connexion annulée ou bloquée par le navigateur.');
    }
  };

  const handleSignOut = async () => {
    await logOut();
    setAccount(null);
    setView('landing');
  };

  const navigateTo = (nextView: AppView) => {
    setView(nextView);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openChapter = (slug: string) => {
    setActiveChapterSlug(slug);
    navigateTo('chapter');
  };

  const isAuthenticated = Boolean(firebaseUser);
  const isWorkspaceView =
    view === 'student' ||
    view === 'parent' ||
    view === 'teacher' ||
    view === 'admin' ||
    view === 'pricing';

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF7] text-[#0B2D5B]">
      {/* TOP BAR CONTRACT: 3 ZONES SEPARATED BY gap-8 */}
      <header className="sticky top-0 z-40 bg-[#FFFDF7]/95 backdrop-blur-sm border-b border-[#0B2D5B]/10">
        <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between gap-8">
          {/* Zone 1: Brand mark */}
          <button
            onClick={() => navigateTo('landing')}
            className="whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="Accueil SAVIA"
          >
            <SaviaLogo size="md" />
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-[#0B2D5B]/80">
            <button
              onClick={() => navigateTo('curriculum')}
              className={`hover:text-[#00B4A6] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'curriculum' || view === 'chapter' ? 'text-[#00B4A6]' : ''
              }`}
            >
              Parcours
            </button>
            <button
              onClick={() => navigateTo('tools')}
              className={`hover:text-[#00B4A6] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'tools' ? 'text-[#00B4A6]' : ''
              }`}
            >
              Outils
            </button>
            <button
              onClick={() => navigateTo('ai-generator')}
              className={`hover:text-[#00B4A6] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'ai-generator' ? 'text-[#00B4A6]' : ''
              }`}
            >
              Générateur IA
            </button>
            <button
              onClick={() => navigateTo('exams')}
              className={`hover:text-[#00B4A6] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'exams' ? 'text-[#00B4A6]' : ''
              }`}
            >
              Examens
            </button>
            <button
              onClick={() => navigateTo('student')}
              className={`hover:text-[#00B4A6] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isWorkspaceView ? 'text-[#00B4A6]' : ''
              }`}
            >
              Espaces
            </button>
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <div className="flex items-center gap-3 shrink-0">
            {isAuthenticated ? (
              <button
                onClick={handleSignOut}
                className="px-4 py-2 rounded-xl border border-[#0B2D5B]/20 hover:border-[#0B2D5B] text-xs font-semibold text-[#0B2D5B] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Déconnexion
              </button>
            ) : (
              <button
                onClick={handleSignIn}
                className="px-4 py-2 rounded-xl bg-[#00B4A6] hover:bg-[#009b8f] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Connexion
              </button>
            )}
            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Menu mobile"
              className="md:hidden p-2 rounded-lg text-[#0B2D5B] hover:bg-[#0B2D5B]/5 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#0B2D5B]/10 bg-white px-6 py-4 flex flex-col gap-3 text-sm font-semibold">
            <button onClick={() => navigateTo('curriculum')} className="text-left py-1.5">Parcours CP–Terminale</button>
            <button onClick={() => navigateTo('tools')} className="text-left py-1.5">Outils interactifs</button>
            <button onClick={() => navigateTo('ai-generator')} className="text-left py-1.5">Générateur IA</button>
            <button onClick={() => navigateTo('exams')} className="text-left py-1.5">Examens</button>
            <button onClick={() => navigateTo('student')} className="text-left py-1.5">Espace Élève</button>
            <button onClick={() => navigateTo('parent')} className="text-left py-1.5">Espace Parents</button>
            <button onClick={() => navigateTo('teacher')} className="text-left py-1.5">Espace Enseignants</button>
            <button onClick={() => navigateTo('admin')} className="text-left py-1.5">Administration</button>
          </div>
        )}
      </header>

      {authError && (
        <div className="max-w-7xl mx-auto px-6 mt-4 w-full">
          <div className="p-3 rounded-xl bg-[#FF8C42]/15 border border-[#FF8C42]/40 text-xs font-semibold text-[#0B2D5B]">
            {authError}
          </div>
        </div>
      )}

      {/* WORKSPACE ROLE BAR (below header fold when inside Espaces) */}
      {isWorkspaceView && (
        <div className="border-b border-[#0B2D5B]/10 bg-white">
          <div className="max-w-7xl mx-auto px-6 py-2.5 flex items-center gap-2 overflow-x-auto">
            {(
              [
                { id: 'student', label: 'Espace Élève' },
                { id: 'parent', label: 'SAVIA Parents' },
                { id: 'teacher', label: 'SAVIA Enseignants' },
                { id: 'admin', label: 'Back-office Admin' },
                { id: 'pricing', label: 'Abonnements (DT / €)' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => navigateTo(tab.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  view === tab.id
                    ? 'bg-[#0B2D5B] text-white'
                    : 'text-[#0B2D5B]/75 hover:bg-[#0B2D5B]/5'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* MAIN CONTENT VIEWPORT */}
      <main className="flex-1">
        {view === 'landing' && (
          <LandingPage
            onNavigate={navigateTo}
            onSelectGrade={(g) => setSelectedGrade(g)}
            onOpenChapter={openChapter}
            onOpenTutor={() => setTutorOpen(true)}
            isAuthenticated={isAuthenticated}
            onSignIn={handleSignIn}
          />
        )}

        {view === 'curriculum' && (
          <CurriculumBrowser
            selectedGrade={selectedGrade}
            onSelectGrade={setSelectedGrade}
            onOpenChapter={openChapter}
            onOpenGeneratorWithContext={(grade, subject) => {
              setGeneratorPreset({ grade, subject });
              navigateTo('ai-generator');
            }}
            onOpenTutorWithContext={(gradeCode, cycle, subjectName, chapterTitle) => {
              setTutorContext({
                gradeCode,
                cycle,
                subjectName,
                chapterTitle,
                chapterSummary: `Accompagnement sur ${chapterTitle} (${gradeCode}).`,
              });
              setTutorOpen(true);
            }}
          />
        )}

        {view === 'chapter' && (
          <ChapterWorkspace
            chapterSlug={activeChapterSlug}
            isAuthenticated={isAuthenticated}
            account={account}
            onAccountUpdated={setAccount}
            onBack={() => navigateTo('curriculum')}
            onOpenTutor={(ctx) => {
              setTutorContext(ctx);
              setTutorOpen(true);
            }}
          />
        )}

        {view === 'tools' && <InteractiveTools />}

        {view === 'ai-generator' && (
          <AiResourceGenerator
            initialGrade={generatorPreset.grade}
            initialSubject={generatorPreset.subject}
          />
        )}

        {view === 'exams' && <ExamPrepView />}

        {(view === 'student' || view === 'parent' || view === 'teacher' || view === 'admin') && (
          <RoleDashboards
            mode={view}
            isAuthenticated={isAuthenticated}
            account={account}
            onAccountUpdated={setAccount}
            onSignIn={handleSignIn}
            onOpenChapter={openChapter}
            onOpenTutor={() => {
              const gInfo = GRADES.find((g) => g.code === selectedGrade) || GRADES[7];
              setTutorContext({
                gradeCode: gInfo.code,
                cycle: gInfo.cycle as CycleId,
                subjectName: 'Révisions personnelles',
                chapterTitle: `Accompagnement ${gInfo.code}`,
                chapterSummary: gInfo.description,
              });
              setTutorOpen(true);
            }}
            onSignedOutAfterDelete={handleSignOut}
          />
        )}

        {(view === 'pricing' || view === 'privacy') && (
          <PricingAndPrivacyView
            mode={view}
            isAuthenticated={isAuthenticated}
            account={account}
            onAccountUpdated={setAccount}
            onSignIn={handleSignIn}
          />
        )}
      </main>

      {/* GLOBAL PERSISTENT AI TUTOR LAUNCHER */}
      <button
        onClick={() => setTutorOpen(true)}
        className="fixed bottom-5 right-5 z-40 px-4 py-2.5 rounded-full bg-[#0B2D5B] hover:bg-[#00B4A6] text-white text-xs font-bold shadow-lg inline-flex items-center gap-2 transition-colors cursor-pointer"
      >
        <Sparkles className="w-4 h-4 text-[#F4C430]" />
        <span>SAVIA IA</span>
      </button>

      <AiTutorDrawer
        isOpen={tutorOpen}
        onClose={() => setTutorOpen(false)}
        context={tutorContext}
      />
    </div>
  );
}
