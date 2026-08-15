import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { Download, Music } from 'lucide-react';
import { useI18n } from './i18n';

export default function ServicesSection() {
  const { t } = useI18n();
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section ref={ref} className="py-28 md:py-40 px-6 overflow-hidden relative">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(255,180,60,0.03)_0%,_transparent_60%)] pointer-events-none" />
      <div className="max-w-3xl mx-auto relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7 }}
          className="text-center mb-12 md:mb-16"
        >
          <h2 className="text-3xl md:text-5xl text-white tracking-tight mb-3">{t.ourCreations}</h2>
          <p className="text-white/40 text-sm">{t.builtWith}</p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8 }}
          className="liquid-glass rounded-3xl overflow-hidden group"
        >
          <div className="aspect-video overflow-hidden relative flex items-center justify-center bg-black/40">
            <img src="/app-icon.jpg" alt="AudioConverter" className="w-32 h-32 md:w-48 md:h-48 rounded-3xl object-cover shadow-2xl"
              style={{ boxShadow: '0 0 60px rgba(255,180,60,0.25), 0 0 120px rgba(200,140,40,0.12)' }} />
          </div>
          <div className="p-6 md:p-10 text-center">
            <div className="flex items-center justify-center gap-3 mb-4">
              <Music size={20} className="text-amber-300/70" />
              <span className="text-white/40 text-xs tracking-widest uppercase">{t.create}</span>
            </div>
            <h3 className="text-white text-2xl md:text-3xl tracking-tight mb-4">AudioConverter</h3>
            <p className="text-white/50 text-sm md:text-base leading-relaxed max-w-lg mx-auto mb-6">{t.audioConverterDesc}</p>
            <a href="https://dream-7uv.pages.dev/AudioConverter.zip" download
              className="inline-flex items-center gap-2 liquid-glass rounded-full px-8 py-3 text-white text-sm font-medium hover:bg-white/5 transition-colors">
              <Download size={16} />{t.download}
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
