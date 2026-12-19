import React, { useState } from 'react';
import { GraduationCap, KeyRound, Mail, ShieldCheck, Users } from 'lucide-react';
import { GRADES } from '../data/curriculumCatalog.ts';
import { sendPasswordReset, signInWithEmail, signUpWithEmail } from '../lib/firebase.ts';
import type { CompanionGender, UserRole } from '../types/savia.ts';

interface AuthViewProps {
  isAuthenticated: boolean;
  companionGender: CompanionGender;
  onChangeCompanionGender: (gender: CompanionGender) => void;
  onGoogleSignIn: (
    selectedRole: UserRole,
    selectedGrade: string,
    selectedGender: CompanionGender,
  ) => Promise<void>;
  onEmailAuthComplete?: (
    selectedRole: UserRole,
    selectedGrade: string,
    selectedGender: CompanionGender,
  ) => Promise<void>;
  onNavigateDashboard: (role: UserRole, gradeCode?: string) => void;
}

export const AuthView: React.FC<AuthViewProps> = ({
  isAuthenticated,
  companionGender,
  onChangeCompanionGender,
  onGoogleSignIn,
  onEmailAuthComplete,
  onNavigateDashboard,
}) => {
  const [role, setRole] = useState<UserRole>('student');
  const [gradeCode, setGradeCode] = useState('4e');
  const [authTab, setAuthTab] = useState<'google' | 'login' | 'signup' | 'reset'>('google');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const handleGoogleStart = async () => {
    setLoading(true);
    setMessage(null);
    try {
      await onGoogleSignIn(role, gradeCode, companionGender);
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    if (!email.trim().includes('@')) {
      setMessage({ type: 'error', text: 'Veuillez saisir une adresse e-mail valide.' });
      return;
    }

    setLoading(true);
    try {
      if (authTab === 'reset') {
        await sendPasswordReset(email);
        setMessage({
          type: 'ok',
          text: 'Si un compte correspond à cet e-mail, un lien de réinitialisation a été envoyé.',
        });
        return;
      }

      if (password.length < 6) {
        setMessage({
          type: 'error',
          text: 'Le mot de passe doit contenir au moins 6 caractères.',
        });
        return;
      }

      if (authTab === 'signup') {
        await signUpWithEmail(email, password, displayName);
      } else {
        await signInWithEmail(email, password);
      }

      if (onEmailAuthComplete) {
        await onEmailAuthComplete(role, gradeCode, companionGender);
      } else {
        onNavigateDashboard(role, gradeCode);
      }
    } catch (err: unknown) {
      const text =
        err instanceof Error && err.message
          ? 'Authentification refusée ou méthode non activée dans la console Firebase.'
          : 'Impossible de finaliser la connexion.';
      setMessage({ type: 'error', text });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <div className="p-8 rounded-3xl bg-white border border-[#6256D9]/20 shadow-sm space-y-6">
        <div>
          <p className="text-xs font-bold text-[#6256D9] mb-1">
            Authentification sécurisée SAVIA · Parents, Élèves &amp; Enseignants
          </p>
          <h1 className="font-display font-bold text-3xl text-[#1E1B3A]">
            {isAuthenticated ? 'Votre compte est connecté' : 'Créer un compte ou se connecter'}
          </h1>
          <p className="text-sm text-[#1E1B3A]/75 mt-1">
            Choisissez votre profil avant de vous connecter. La gestion des comptes enfants s’effectue
            ensuite depuis l’Espace Parents.
          </p>
        </div>

        {/* Role Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(
            [
              {
                id: 'student',
                label: 'Élève',
                desc: 'Cours, exercices et Savi / Savia IA',
                Icon: GraduationCap,
              },
              {
                id: 'parent',
                label: 'Parent',
                desc: 'Inscription parent & profils enfants',
                Icon: Users,
              },
              {
                id: 'teacher',
                label: 'Enseignant',
                desc: 'Classes, devoirs et suivis',
                Icon: ShieldCheck,
              },
            ] as const
          ).map(({ id, label, desc, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setRole(id)}
              className={`text-left p-4 rounded-2xl border transition-colors cursor-pointer ${
                role === id
                  ? 'border-[#6256D9] bg-[#6256D9]/10'
                  : 'border-[#1E1B3A]/15 bg-[#F5F3EC] hover:border-[#6256D9]'
              }`}
            >
              <Icon className="w-5 h-5 text-[#6256D9] mb-2" />
              <p className="font-display font-bold text-base text-[#1E1B3A]">{label}</p>
              <p className="text-xs text-[#1E1B3A]/70">{desc}</p>
            </button>
          ))}
        </div>

        {role === 'student' && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#1E1B3A] mb-2">
                Compagnon d’apprentissage
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onChangeCompanionGender('boy')}
                  className={`p-3.5 rounded-2xl border flex items-center gap-3 text-left transition-colors cursor-pointer ${
                    companionGender === 'boy'
                      ? 'border-[#6256D9] bg-[#EFEBFD]'
                      : 'border-[#1E1B3A]/15 bg-[#F5F3EC] hover:border-[#6256D9]'
                  }`}
                >
                  <img
                    src="/assets/savi/savi_avatar_hd.png"
                    alt="Savi"
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 rounded-full object-cover border-2 border-white shadow-sm shrink-0"
                  />
                  <div>
                    <p className="font-display font-bold text-sm text-[#1E1B3A]">
                      Savi t’accompagne
                    </p>
                    <p className="text-xs text-[#1E1B3A]/70">Guide bienveillant pas à pas.</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onChangeCompanionGender('girl')}
                  className={`p-3.5 rounded-2xl border flex items-center gap-3 text-left transition-colors cursor-pointer ${
                    companionGender === 'girl'
                      ? 'border-[#FF7185] bg-[#FFEBEF]'
                      : 'border-[#1E1B3A]/15 bg-[#F5F3EC] hover:border-[#FF7185]'
                  }`}
                >
                  <img
                    src="/assets/savi/savia_girl_avatar_hd.png"
                    alt="Savia"
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 rounded-full object-cover border-2 border-white shadow-sm shrink-0"
                  />
                  <div>
                    <p className="font-display font-bold text-sm text-[#1E1B3A]">
                      Savia t’accompagne
                    </p>
                    <p className="text-xs text-[#1E1B3A]/70">Guide bienveillante pas à pas.</p>
                  </div>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1E1B3A] mb-1.5">
                Classe actuelle (CP à Terminale)
              </label>
              <select
                value={gradeCode}
                onChange={(e) => setGradeCode(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#6256D9]/25 bg-[#F5F3EC] text-sm font-semibold"
              >
                {GRADES.map((g) => (
                  <option key={g.code} value={g.code}>
                    {g.code} — {g.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {isAuthenticated ? (
          <div className="pt-2">
            <button
              onClick={() => onNavigateDashboard(role, gradeCode)}
              className="px-6 py-3 rounded-xl bg-[#6256D9] hover:bg-[#5146c4] text-white text-sm font-bold cursor-pointer"
            >
              Accéder à mon espace
            </button>
          </div>
        ) : (
          <div className="space-y-4 pt-2 border-t border-[#1E1B3A]/10">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'google', label: 'Compte Google' },
                  { id: 'login', label: 'E-mail (Connexion)' },
                  { id: 'signup', label: 'E-mail (Inscription)' },
                  { id: 'reset', label: 'Mot de passe oublié' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setAuthTab(tab.id);
                    setMessage(null);
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    authTab === tab.id
                      ? 'bg-[#1E1B3A] text-white'
                      : 'bg-[#F5F3EC] text-[#1E1B3A]/80 hover:bg-[#6256D9]/15'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {message && (
              <div
                className={`p-3 rounded-xl text-xs font-semibold ${
                  message.type === 'error'
                    ? 'bg-[#FF7185]/15 text-[#9F1239]'
                    : 'bg-[#46C7A5]/15 text-[#1B4D3E]'
                }`}
              >
                {message.text}
              </div>
            )}

            {authTab === 'google' ? (
              <button
                onClick={handleGoogleStart}
                disabled={loading}
                className="px-6 py-3 rounded-xl bg-[#6256D9] hover:bg-[#5146c4] disabled:opacity-50 text-white text-sm font-bold cursor-pointer"
              >
                {loading ? 'Connexion en cours...' : 'Continuer avec Google'}
              </button>
            ) : (
              <form onSubmit={handleEmailSubmit} className="space-y-3">
                {authTab === 'signup' && (
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Prénom et nom"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#6256D9]/25 bg-[#F5F3EC] text-sm"
                  />
                )}
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Adresse e-mail"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#6256D9]/25 bg-[#F5F3EC] text-sm"
                />
                {authTab !== 'reset' && (
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mot de passe (min. 6 caractères)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#6256D9]/25 bg-[#F5F3EC] text-sm"
                  />
                )}
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-3 rounded-xl bg-[#6256D9] hover:bg-[#5145c7] disabled:opacity-50 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  {authTab === 'reset' ? (
                    <>
                      <KeyRound className="w-4 h-4" />
                      {loading ? 'Envoi...' : 'Envoyer le lien de réinitialisation'}
                    </>
                  ) : (
                    <>
                      <Mail className="w-4 h-4" />
                      {loading
                        ? 'Traitement...'
                        : authTab === 'signup'
                          ? 'Créer mon compte'
                          : 'Se connecter'}
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
