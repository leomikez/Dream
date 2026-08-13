import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useI18n } from './i18n';

interface FeaturedVideoSectionProps {
  onBeginJourney: () => void;
}

export default function FeaturedVideoSection({ onBeginJourney }: FeaturedVideoSectionProps) {
  const { t } = useI18n();
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section ref={ref} className="pt-6 md:pt-10 pb-20 md:pb-32 px-6 overflow-hidden">
      <div className="max-w-6xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 60 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.9 }}
          className="relative rounded-3xl overflow-hidden aspect-video flex items-center justify-center bg-black/30">
          <img src="/app-icon.jpg" alt="Dream 之梦" className="w-36 h-36 md:w-56 md:h-56 rounded-3xl object-cover"
            style={{ boxShadow: '0 0 80px rgba(255,200,100,0.35), 0 0 160px rgba(180,130,60,0.2)' }} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />
          <div className="absolute bottom-0 left-0 right-0 p-6 md:p-10 flex flex-col md:flex-row items-start md:items-end justify-between gap-6">
            <div className="liquid-glass rounded-2xl p-6 md:p-8 max-w-md">
              <p className="text-white/50 text-xs tracking-widest uppercase mb-3">{t.theDream}</p>
              <p className="text-white text-sm md:text-base leading-relaxed">{t.dreamDesc}</p>
            </div>
            <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={onBeginJourney}
              className="liquid-glass rounded-full px-8 py-3 text-white text-sm font-medium flex items-center gap-2 shrink-0">
              {t.beginJourney}<ArrowRight size={16} />
            </motion.button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
