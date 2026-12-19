import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Play,
  Quote,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  MARKETING_PILLARS,
  MARKETING_TESTIMONIALS,
} from '../data/marketingContent.ts';
import type { AppView, BlogPostView } from '../types/savia.ts';
import type { Locale, TranslationDict } from '../i18n/translations.ts';

interface MarketingPagesViewProps {
  mode: 'marketing' | 'blog';
  locale: Locale;
  t: TranslationDict;
  onNavigate: (view: AppView) => void;
}

function renderSimpleMarkdown(md: string) {
  const lines = md.split('\n');
  const blocks: React.ReactNode[] = [];
  lines.forEach((raw, idx) => {
    const line = raw.trim();
    if (!line) return;
    if (line.startsWith('### ')) {
      blocks.push(
        <h3 key={idx} className="font-display font-bold text-lg text-[#1E1B3A] pt-3">
          {line.slice(4)}
        </h3>,
      );
    } else if (line.startsWith('## ')) {
      blocks.push(
        <h2 key={idx} className="font-display font-bold text-xl text-[#1E1B3A] pt-4">
          {line.slice(3)}
        </h2>,
      );
    } else {
      blocks.push(
        <p key={idx} className="text-sm text-[#1E1B3A]/85 leading-relaxed">
          {line}
        </p>,
      );
    }
  });
  return blocks;
}

export const MarketingPagesView: React.FC<MarketingPagesViewProps> = ({
  mode,
  locale,
  t,
  onNavigate,
}) => {
  const [posts, setPosts] = useState<BlogPostView[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [demoMode, setDemoMode] = useState<'kids' | 'campus' | 'parent'>('kids');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (mode === 'blog') {
      setLoading(true);
      fetch(`/api/blog?locale=${locale}`)
        .then((r) => (r.ok ? r.json() : { posts: [] }))
        .then((d) => {
          const list = Array.isArray(d.posts) ? (d.posts as BlogPostView[]) : [];
          setPosts(list);
          setSelectedSlug(null);
        })
        .catch(() => setPosts([]))
        .finally(() => setLoading(false));
    }
  }, [mode, locale]);

  if (mode === 'blog') {
    const activePost = posts.find((p) => p.slug === selectedSlug) || null;
    return (
      <div className="max-w-6xl mx-auto px-6 py-10 space-y-8">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-bold text-[#6256D9] inline-flex items-center gap-1.5">
            <BookOpen className="w-4 h-4" /> Ressources &amp; conseils ({locale.toUpperCase()})
          </p>
          <h1 className="font-display font-bold text-3xl text-[#1E1B3A]">{t.blogTitle}</h1>
          <p className="text-sm text-[#1E1B3A]/75 leading-relaxed">{t.blogSubtitle}</p>
        </div>

        {activePost ? (
          <article className="p-8 rounded-3xl bg-white border border-[#6256D9]/15 shadow-sm space-y-4">
            <button
              onClick={() => setSelectedSlug(null)}
              className="text-xs font-bold text-[#6256D9] cursor-pointer"
            >
              ← Retour aux articles
            </button>
            <p className="text-xs font-bold text-[#1B4D3E]">{activePost.category}</p>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#1E1B3A]">
              {activePost.title}
            </h2>
            <p className="text-xs text-[#1E1B3A]/60 inline-flex items-center gap-2">
              <span>{activePost.authorLabel}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> {activePost.readingMinutes} min
              </span>
            </p>
            <div className="pt-2 space-y-2 border-t border-[#1E1B3A]/10">
              {renderSimpleMarkdown(activePost.contentMarkdown)}
            </div>
            <div className="pt-6 border-t border-[#1E1B3A]/10 flex flex-wrap gap-3">
              <button
                onClick={() => onNavigate('pricing')}
                className="px-5 py-2.5 rounded-xl bg-[#6256D9] text-white text-xs font-bold cursor-pointer"
              >
                Découvrir nos offres
              </button>
              <button
                onClick={() => onNavigate('marketing')}
                className="px-5 py-2.5 rounded-xl border border-[#6256D9]/25 text-[#1E1B3A] text-xs font-bold cursor-pointer"
              >
                Présentation SAVIA
              </button>
            </div>
          </article>
        ) : (
          <>
            {loading ? (
              <p className="text-sm text-[#1E1B3A]/70">Chargement des articles...</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {posts.map((post) => (
                  <article
                    key={post.slug}
                    className="p-6 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <p className="text-xs font-bold text-[#6256D9]">{post.category}</p>
                      <h2 className="font-display font-bold text-lg text-[#1E1B3A] leading-snug">
                        {post.title}
                      </h2>
                      <p className="text-xs text-[#1E1B3A]/75 leading-relaxed">{post.excerpt}</p>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-[#1E1B3A]/8">
                      <span className="text-[11px] text-[#1E1B3A]/60">
                        {post.readingMinutes} min de lecture
                      </span>
                      <button
                        onClick={() => setSelectedSlug(post.slug)}
                        className="text-xs font-bold text-[#6256D9] inline-flex items-center gap-1 cursor-pointer"
                      >
                        Lire <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  // ==================== MARKETING SHOWCASE PAGE ====================
  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-12">
      {/* Hero */}
      <section className="p-8 sm:p-12 rounded-[32px] bg-white border border-[#6256D9]/15 shadow-sm space-y-6">
        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-bold text-[#6256D9] inline-flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#FFB84D]" /> Plateforme EdTech CP – Terminale · Tunisie &amp; International
          </p>
          <h1 className="font-display font-bold text-3xl sm:text-5xl text-[#1E1B3A] leading-tight">
            SAVIA réunit l’accompagnement scolaire, l’IA bienveillante et le suivi parental.
          </h1>
          <p className="text-sm sm:text-base text-[#1E1B3A]/80 leading-relaxed">
            Deux univers adaptés à chaque âge — <strong>SAVIA Kids</strong> pour le primaire et{' '}
            <strong>SAVIA Campus</strong> pour le collège et le lycée — reliés à un espace
            professionnel dédié aux parents et aux enseignants.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => onNavigate('pricing')}
            className="px-6 py-3 rounded-xl bg-[#6256D9] hover:bg-[#5145c7] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            Voir les 3 offres <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => onNavigate('programme-cp')}
            className="px-6 py-3 rounded-xl bg-[#F5F3EC] border border-[#6256D9]/20 text-[#1E1B3A] text-sm font-bold cursor-pointer"
          >
            Explorer SAVIA Kids
          </button>
          <button
            onClick={() => onNavigate('campus')}
            className="px-6 py-3 rounded-xl bg-[#F5F3EC] border border-[#6256D9]/20 text-[#1E1B3A] text-sm font-bold cursor-pointer"
          >
            Explorer SAVIA Campus
          </button>
        </div>
      </section>

      {/* 3 Pillars (Kids / Campus / Parents & Enseignants) */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {MARKETING_PILLARS.map((pillar) => (
          <div
            key={pillar.id}
            className="p-7 rounded-3xl bg-white border border-[#6256D9]/15 shadow-sm flex flex-col justify-between gap-5"
          >
            <div className="space-y-3">
              <p className="text-xs font-bold text-[#6256D9]">{pillar.badge}</p>
              <h2 className="font-display font-bold text-2xl text-[#1E1B3A]">{pillar.title}</h2>
              <p className="text-xs text-[#1E1B3A]/80 leading-relaxed">{pillar.summary}</p>
              <ul className="space-y-2 pt-2 text-xs text-[#1E1B3A]/85">
                {pillar.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#46C7A5] shrink-0 mt-0.5" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>
            <button
              onClick={() =>
                onNavigate(
                  pillar.id === 'kids'
                    ? 'programme-cp'
                    : pillar.id === 'campus'
                      ? 'campus'
                      : 'parent',
                )
              }
              className="text-xs font-bold text-[#6256D9] inline-flex items-center gap-1 cursor-pointer self-start"
            >
              Ouvrir cet espace <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </section>

      {/* Interactive Platform Demo Preview */}
      <section className="p-8 rounded-3xl bg-white border border-[#6256D9]/15 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-[#6256D9] inline-flex items-center gap-1.5">
              <Play className="w-3.5 h-3.5" /> Démonstration interactive
            </p>
            <h2 className="font-display font-bold text-2xl text-[#1E1B3A]">
              Découvrez un parcours type avant de vous inscrire
            </h2>
          </div>
          <div className="inline-flex gap-1 p-1 rounded-xl bg-[#F5F3EC]">
            {(
              [
                ['kids', 'SAVIA Kids'],
                ['campus', 'SAVIA Campus'],
                ['parent', 'Espace Parents'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setDemoMode(id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  demoMode === id ? 'bg-[#6256D9] text-white' : 'text-[#1E1B3A]/75'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-[#F5F3EC] grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          <div className="space-y-2">
            <h3 className="font-display font-bold text-xl text-[#1E1B3A]">
              {demoMode === 'kids'
                ? 'Leçon structurée CP en 10 étapes + Savi / Savia IA'
                : demoMode === 'campus'
                  ? 'Simulation chronométrée Brevet / Baccalauréat'
                  : 'Suivi honnête sur 4 états de compétence'}
            </h3>
            <p className="text-xs text-[#1E1B3A]/80 leading-relaxed">
              {demoMode === 'kids'
                ? 'L’élève découvre une notion illustrée, pratique avec des exercices audio ou à glisser-déposer, reçoit des indices progressifs et gagne des Étoiles SAVIA pour son effort.'
                : demoMode === 'campus'
                  ? 'L’adolescent lance un sujet blanc minuté (avec mention claire de sa provenance officielle ou IA), estime sa mention avec les coefficients et approfondit ses erreurs avec le coach méthodologique.'
                  : 'Le parent distingue immédiatement ce qui est acquis, en cours, à renforcer ou non encore évalué, et pilote les consentements granulaires pour chaque enfant.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 md:justify-end">
            <button
              onClick={() =>
                onNavigate(
                  demoMode === 'kids'
                    ? 'programme-cp'
                    : demoMode === 'campus'
                      ? 'campus'
                      : 'parent',
                )
              }
              className="px-5 py-3 rounded-xl bg-[#1E1B3A] text-white text-xs font-bold cursor-pointer"
            >
              Tester en direct
            </button>
          </div>
        </div>
      </section>

      {/* Testimonials with Explicit Consent Labels */}
      <section className="space-y-5">
        <div>
          <h2 className="font-display font-bold text-2xl text-[#1E1B3A]">
            Retours d’expérience (formats éditoriaux)
          </h2>
          <p className="text-xs text-[#1E1B3A]/70 mt-1 inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#46C7A5]" />
            Aucun faux témoignage client n’est présenté comme certifié : les consentements écrits
            sont exigés avant publication commerciale.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {MARKETING_TESTIMONIALS.map((item) => (
            <div
              key={item.id}
              className="p-6 rounded-2xl bg-white border border-[#6256D9]/15 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <Quote className="w-5 h-5 text-[#6256D9]" />
                <p className="text-sm text-[#1E1B3A]/85 leading-relaxed">{item.quote}</p>
              </div>
              <div className="space-y-1.5 pt-3 border-t border-[#1E1B3A]/8">
                <p className="text-xs font-bold text-[#1E1B3A]">
                  {item.authorLabel} · {item.location}
                </p>
                <p className="text-[11px] text-[#1E1B3A]/65">{item.roleLabel}</p>
                <p className="text-[10px] font-semibold text-[#B45309]">{item.consentBadge}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
