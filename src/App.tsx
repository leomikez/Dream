import { useState, useRef, lazy, Suspense } from 'react';
import { ArrowRight, ChevronDown, Globe } from 'lucide-react';
import { useI18n } from './i18n';
import CosmicBackground from './CosmicBackground';

// Lazy load non-critical components
const ServicesSection = lazy(() => import('./ServicesSection'));
const AboutSection = lazy(() => import('./AboutSection'));
const FeaturedVideoSection = lazy(() => import('./FeaturedVideoSection'));
const PhilosophySection = lazy(() => import('./PhilosophySection'));
const LoginModal = lazy(() => import('./LoginModal'));
const DreamOnModal = lazy(() => import('./DreamOnModal'));

export default function App() {
  const { t, lang, toggleLang } = useI18n();
  const [discoverOpen, setDiscoverOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [dreamOnOpen, setDreamOnOpen] = useState(false);
  const creationsRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scrollToCreations = () => {
    creationsRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleMouseEnter = () => {
    if (closeTimer.current) { clearTimeout(closeTimer.current); closeTimer.current = null; }
    setDiscoverOpen(true);
  };

  const handleMouseLeave = () => {
    closeTimer.current = setTimeout(() => setDiscoverOpen(false), 200);
  };

  if (dreamOnOpen) {
    return <Suspense fallback={<div className="fixed inset-0 bg-black" />}><DreamOnModal onClose={() => setDreamOnOpen(false)} /></Suspense>;
  }

  return (
    <div className="relative bg-black text-white min-h-screen">
      <CosmicBackground starCount={500} nebulaCount={10} speed={0.4} />

      <Suspense fallback={null}>{loginOpen && <LoginModal isOpen={loginOpen} onClose={() => setLoginOpen(false)} />}</Suspense>

      {/* Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-30 px-6 py-6">
        <div className="liquid-glass rounded-full max-w-5xl mx-auto px-6 py-3 flex items-center justify-between overflow-visible">
          <div className="flex items-center">
            {/* Language toggle — left side */}
            <button
              onClick={toggleLang}
              className="flex items-center gap-1.5 text-white/60 hover:text-white transition-colors mr-4"
              title={lang === 'zh' ? 'Switch to English' : '切换到中文'}
            >
              <Globe size={16} />
              <span className="text-xs font-medium">{lang === 'zh' ? '中' : 'EN'}</span>
            </button>

            <img
              src="/app-icon.jpg"
              alt="Dream"
              className="w-7 h-7 rounded-full object-cover"
            />
            <span className="text-white font-semibold text-lg ml-2">Dream</span>
            <div className="hidden md:flex items-center gap-8 ml-8">
              <div
                className="relative"
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
              >
                <button className="text-white/80 hover:text-white text-sm font-medium transition-colors flex items-center gap-1">
                  {t.discover}
                  <ChevronDown size={14} className={`transition-transform ${discoverOpen ? 'rotate-180' : ''}`} />
                </button>
                {discoverOpen && (
                  <div
                    className="absolute top-full left-0 mt-2 w-52 liquid-glass rounded-xl py-2 shadow-lg z-50"
                    onMouseEnter={handleMouseEnter}
                    onMouseLeave={handleMouseLeave}
                  >
                    <a
                      href="#creations"
                      onClick={(e) => { e.preventDefault(); setDiscoverOpen(false); scrollToCreations(); }}
                      className="block px-4 py-2.5 text-sm text-white/80 hover:text-white hover:bg-white/5 transition-colors"
                    >
                      ✦ AudioConverter
                    </a>
                  </div>
                )}
              </div>
              <a href="#creations" className="text-white/80 hover:text-white text-sm font-medium transition-colors">
                {t.creations}
              </a>
              <a href="#about" className="text-white/80 hover:text-white text-sm font-medium transition-colors">
                {t.about}
              </a>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setLoginOpen(true)}
              className="text-white text-sm font-medium hover:text-white/80 transition-colors"
            >
              {t.join}
            </button>
            <button
              onClick={() => setDreamOnOpen(true)}
              className="liquid-glass rounded-full px-6 py-2 text-white text-sm font-medium hover:bg-white/5 transition-colors"
            >
              {t.dreamOn}
            </button>
          </div>
        </div>
      </nav>

      {/* SECTION 1 — HERO */}
      <section className="min-h-screen relative flex flex-col pt-16">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_transparent_40%,_rgba(0,0,0,0.6)_100%)] pointer-events-none" />

        <div
          className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-12 text-center"
          style={{ paddingTop: '5rem' }}
        >
          <h1
            className="text-6xl md:text-8xl lg:text-9xl text-white tracking-tight mb-6"
            style={{
              fontFamily: "'Instrument Serif', serif",
              textShadow: '0 0 80px rgba(255,200,100,0.4), 0 0 160px rgba(180,130,60,0.2)',
            }}
          >
            {t.hopeIs}{' '}
            <em className="italic">{t.wakingDream}</em>
          </h1>

          <p className="text-white/70 text-lg md:text-xl mb-10 max-w-xl leading-relaxed font-['Instrument_Serif',serif] italic">
            {t.subtitle}
          </p>

          <div className="liquid-glass rounded-full max-w-xl w-full pl-6 pr-2 py-2 flex items-center gap-3 mb-5">
            <input
              type="text"
              placeholder={t.placeholder}
              className="bg-transparent flex-1 text-white placeholder:text-white/40 text-sm outline-none"
            />
            <button
              onClick={scrollToCreations}
              className="bg-white rounded-full p-3 text-black shrink-0 hover:bg-white/90 transition-colors"
            >
              <ArrowRight size={20} />
            </button>
          </div>

          <p className="text-white/50 text-sm leading-relaxed px-4 max-w-xl mb-8">
            {t.fuelDreams}
          </p>

          <button
            onClick={scrollToCreations}
            className="liquid-glass rounded-full px-8 py-3 text-white text-sm font-medium hover:bg-white/5 transition-colors"
          >
            {t.chaseStars}
          </button>
        </div>
      </section>

      <div ref={creationsRef} id="creations">
        <Suspense fallback={<div className="py-40" />}><ServicesSection /></Suspense>
      </div>
      <div id="about">
        <Suspense fallback={<div className="py-40" />}><AboutSection /></Suspense>
      </div>
      <Suspense fallback={<div className="py-40" />}><FeaturedVideoSection onBeginJourney={scrollToCreations} /></Suspense>
      <Suspense fallback={<div className="py-40" />}><PhilosophySection /></Suspense>
    </div>
  );
}
