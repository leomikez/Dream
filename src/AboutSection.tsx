import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { useI18n } from './i18n';

export default function AboutSection() {
  const { t } = useI18n();
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section ref={ref} className="pt-32 md:pt-44 pb-10 md:pb-14 px-6 overflow-hidden relative">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(255,180,60,0.04)_0%,_transparent_70%)] pointer-events-none" />
      <div className="max-w-6xl mx-auto relative z-10">
        <motion.p initial={{ opacity: 0, y: 20 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }}
          className="text-white/40 text-sm tracking-widest uppercase mb-6">{t.ourOrigin}</motion.p>
        <motion.h2 initial={{ opacity: 0, y: 40 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.8, delay: 0.1 }}
          className="text-4xl md:text-6xl lg:text-7xl text-white leading-[1.1] tracking-tight">
          {t.everyStar}{' '}<em className="font-['Instrument_Serif',serif] italic text-white/60">{t.asADream}</em>{' '}
          <br className="hidden md:block" />
          <span className="font-['Instrument_Serif',serif] italic text-white/60"> {t.ignitedBy}</span>
        </motion.h2>
      </div>
    </section>
  );
}
