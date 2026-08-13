import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { useI18n } from './i18n';

export default function PhilosophySection() {
  const { t } = useI18n();
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section ref={ref} className="py-28 md:py-40 px-6 overflow-hidden">
      <div className="max-w-6xl mx-auto">
        <motion.h2 initial={{ opacity: 0, y: 40 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.8 }}
          className="text-5xl md:text-7xl lg:text-8xl text-white tracking-tight mb-16 md:mb-24">
          {t.dreamsXStarlight}
        </motion.h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
          <motion.div initial={{ opacity: 0, x: -40 }} animate={isInView ? { opacity: 1, x: 0 } : {}} transition={{ duration: 0.8, delay: 0.2 }}
            className="rounded-3xl overflow-hidden aspect-[4/3] flex items-center justify-center bg-black/30">
            <img src="/app-icon.jpg" alt="Dream 之梦" className="w-28 h-28 md:w-40 md:h-40 rounded-3xl object-cover"
              style={{ boxShadow: '0 0 50px rgba(255,200,100,0.3), 0 0 100px rgba(180,130,60,0.15)' }} />
          </motion.div>
          <motion.div initial={{ opacity: 0, x: 40 }} animate={isInView ? { opacity: 1, x: 0 } : {}} transition={{ duration: 0.8, delay: 0.2 }}
            className="flex flex-col gap-8">
            <div>
              <p className="text-white/40 text-xs tracking-widest uppercase mb-4">{t.nurtureSpark}</p>
              <p className="text-white/70 text-base md:text-lg leading-relaxed">{t.sparkDesc}</p>
            </div>
            <div className="w-full h-px bg-white/10" />
            <div>
              <p className="text-white/40 text-xs tracking-widest uppercase mb-4">{t.auspiciousBeginnings}</p>
              <p className="text-white/70 text-base md:text-lg leading-relaxed">{t.auspiciousDesc}</p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
