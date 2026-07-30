import { useState, useEffect, useRef } from 'react';
import { X, Send } from 'lucide-react';
import { useI18n } from './i18n';
import { supabase, type DreamMessage } from './supabase';

interface DreamOnPageProps {
  onClose: () => void;
}

const DAILY_APHORISMS = [
  { text: '每一颗星都曾是无人知晓的尘埃，直到它决定发光。', author: 'Dream' },
  { text: '你凝视星空时，星空也在凝视你未完成的梦想。', author: 'Dream' },
  { text: '希望不是等来的黎明，而是你亲手点燃的星火。', author: 'Dream' },
  { text: '最暗的夜，才能看见最亮的星光。', author: 'Dream' },
  { text: '梦想从不问起点，它只在乎你是否仍在路上。', author: 'Dream' },
  { text: '把心放逐到银河，它会找到属于自己的轨道。', author: 'Dream' },
  { text: '今天你迈出的一小步，是未来星图上最亮的一笔。', author: 'Dream' },
  { text: '祥瑞不来自天意，来自你日复一日的相信。', author: 'Dream' },
  { text: '别怕做梦，宇宙就是一场做了137亿年的梦。', author: 'Dream' },
  { text: '你许下的每一个愿望，都在深空中有了回声。', author: 'Dream' },
  { text: '星光的秘密：它从不比较谁更亮，只是安静地亮着。', author: 'Dream' },
  { text: '风起于青萍之末，梦始于心动之时。', author: 'Dream' },
];

const SIDE_WORDS = [
  '相信', '勇敢', '前行', '发光', '坚持', '自由',
  '梦想成真', '星光不负', '未来可期', '心之所向',
  '步履不停', '向阳而生', '破茧成蝶', '不负热爱',
  '微光汇聚', '终成星河', '念念不忘', '必有回响',
  '山海皆可平', '万物皆有裂痕', '那是光照进来的地方',
  '你比你想象的更强大', '今天也是值得的一天',
  '慢慢来', '别着急', '都会好的', '你在发光',
  '保持热爱', '奔赴山海', '以梦为马', '不负韶华',
  '心有繁星', '沐光而行', '未来很长', '何必慌张',
  '你所坚持的', '终将美好', '别回头', '向前走',
];

function getAphorismOfTheDay() {
  const today = new Date();
  const day = Math.floor((today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) / 86400000);
  return DAILY_APHORISMS[day % DAILY_APHORISMS.length];
}



export default function DreamOnPage({ onClose }: DreamOnPageProps) {
  const { t } = useI18n();
  const [messages, setMessages] = useState<(DreamMessage & { created_at: string })[]>([]);
  const [input, setInput] = useState('');
  const [author, setAuthor] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Floating dream messages around edges
  const [floating, setFloating] = useState<{ id: string; text: string; author: string; top: string; left: string; opacity: number; blur: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const msgPoolRef = useRef<(DreamMessage & { created_at: string })[]>([]);
  const msgUsedRef = useRef<Set<string>>(new Set());




  // Side words state: each side shows a word with fade
  const [leftWord, setLeftWord] = useState({ text: '', opacity: 0 });
  const [rightWord, setRightWord] = useState({ text: '', opacity: 0 });
  const leftIdx = useRef(0);
  const rightIdx = useRef(Math.floor(SIDE_WORDS.length / 2));

  const aphorism = getAphorismOfTheDay();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  // Canvas starfield
  useEffect(() => {
    const c = canvasRef.current!;
    const ctx = c.getContext('2d')!;
    const resize = () => { c.width = window.innerWidth; c.height = window.innerHeight; };
    resize();
    window.addEventListener('resize', resize);
    const stars: { x: number; y: number; r: number; a: number; s: number; p: number }[] = [];
    for (let i = 0; i < 250; i++) {
      stars.push({
        x: Math.random() * c.width, y: Math.random() * c.height,
        r: Math.random() * 2 + 0.2,
        a: Math.random() * 0.7 + 0.3,
        s: Math.random() * 0.03 + 0.01,
        p: Math.random() * Math.PI * 2,
      });
    }
    let t = 0;
    const draw = () => {
      t += 0.016;
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(0, 0, c.width, c.height);
      for (const s of stars) {
        const tw = Math.sin(t * s.s * 100 + s.p) * 0.4 + 0.6;
        const a = s.a * tw;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
        ctx.fill();
      }
      animRef.current = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(animRef.current); window.removeEventListener('resize', resize); };
  }, []);

  // Load messages
  useEffect(() => {
    const fetchDreams = async () => {
      const { data, error } = await supabase
        .from('dreams')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (!error && data) {
        setMessages(data);
        msgPoolRef.current = data;
      }
      setLoading(false);
    };
    fetchDreams();
  }, []);
  // Track occupied regions to avoid overlap
  const occupiedRef = useRef<{ top: number; left: number; w: number; h: number }[]>([]);

  function findFreeSpot(): { top: string; left: string } {
    const cardW = 20; // % of viewport width
    const cardH = 12; // % of viewport height
    const margin = 3;  // % margin from edges

    for (let attempt = 0; attempt < 30; attempt++) {
      const left = margin + Math.random() * (100 - margin * 2 - cardW);
      const top = margin + Math.random() * (100 - margin * 2 - cardH);

      // Check overlap with existing occupied regions
      const overlaps = occupiedRef.current.some(r =>
        left < r.left + r.w && left + cardW > r.left &&
        top < r.top + r.h && top + cardH > r.top
      );

      if (!overlaps) {
        occupiedRef.current.push({ top, left, w: cardW, h: cardH });
        // Clean old occupied entries periodically
        if (occupiedRef.current.length > 60) occupiedRef.current = occupiedRef.current.slice(-50);
        return { top: top.toFixed(1) + '%', left: left.toFixed(1) + '%' };
      }
    }
    // Fallback: random position anyway
    return {
      top: (margin + Math.random() * (100 - margin * 2 - cardW)).toFixed(1) + '%',
      left: (margin + Math.random() * (100 - margin * 2 - cardW)).toFixed(1) + '%',
    };
  }

  // Spawn floating messages — full screen
  useEffect(() => {
    msgPoolRef.current = [...messages];
    msgUsedRef.current = new Set();
    setFloating([]);
    occupiedRef.current = [];

    if (messages.length === 0) return;

    const spawn = () => {
      const pool = msgPoolRef.current.filter(m => !msgUsedRef.current.has(m.id));
      if (pool.length === 0) { msgUsedRef.current = new Set(); return; }
      const msg = pool[Math.floor(Math.random() * pool.length)];
      msgUsedRef.current.add(msg.id);
      const pos = findFreeSpot();
      const id = String(msg.id) + '-' + Date.now();
      const entry = { id, text: msg.text, author: msg.author, top: pos.top, left: pos.left, opacity: 0, blur: 4 };
      setFloating(prev => [...prev.slice(-50), entry]);
      setTimeout(() => setFloating(prev => prev.map(p => p.id === id ? { ...p, opacity: 0.7, blur: 0 } : p)), 800);
      setTimeout(() => setFloating(prev => prev.map(p => p.id === id ? { ...p, opacity: 0, blur: 4 } : p)), 7500);
      setTimeout(() => setFloating(prev => prev.filter(p => p.id !== id)), 8300);
    };

    spawn();
    const interval = setInterval(spawn, 4000);
    return () => clearInterval(interval);
  }, [messages.length]);


  // Side words rotation
  useEffect(() => {
    const cycle = () => {
      // Left side fade out → change → fade in
      setLeftWord(prev => ({ ...prev, opacity: 0 }));
      setTimeout(() => {
        leftIdx.current = (leftIdx.current + 1) % SIDE_WORDS.length;
        setLeftWord({ text: SIDE_WORDS[leftIdx.current], opacity: 1 });
      }, 600);

      // Right side offset timing
      setTimeout(() => {
        setRightWord(prev => ({ ...prev, opacity: 0 }));
        setTimeout(() => {
          rightIdx.current = (rightIdx.current + 1) % SIDE_WORDS.length;
          setRightWord({ text: SIDE_WORDS[rightIdx.current], opacity: 1 });
        }, 600);
      }, 2000);
    };

    cycle();
    // Show first words immediately
    setLeftWord({ text: SIDE_WORDS[0], opacity: 1 });
    setRightWord({ text: SIDE_WORDS[Math.floor(SIDE_WORDS.length / 2)], opacity: 1 });

    const interval = setInterval(cycle, 4500);
    return () => clearInterval(interval);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    const { data, error } = await supabase
      .from('dreams')
      .insert([{ text: input.trim(), author: author.trim() || 'Anonymous Dreamer' }])
      .select()
      .single();
    if (!error && data) {
      const updated = [data, ...messages];
      setMessages(updated);
      msgPoolRef.current = updated;
    }
    setInput(''); setAuthor('');
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black">
      {/* Starfield canvas */}
      <canvas ref={canvasRef} className="absolute inset-0" />

      {/* Top bar: Dream logo + close */}
      <div className="absolute top-0 left-0 right-0 z-20 px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img src="/app-icon.jpg" alt="Dream" className="w-7 h-7 rounded-full object-cover" />
          <span className="text-white/70 font-semibold text-base">Dream</span>
        </div>
        <button onClick={onClose} className="liquid-glass rounded-full p-3 text-white/50 hover:text-white transition-colors">
          <X size={20} />
        </button>
      </div>

      {/* Center: aphorism + side words */}
      <div className="absolute inset-0 z-10 flex items-center justify-center px-6">
        <div className="flex items-center gap-8 md:gap-16 w-full max-w-5xl">
          {/* Left side words */}
          <div className="hidden md:flex flex-1 justify-end transition-opacity duration-[600ms]" style={{ opacity: leftWord.opacity }}>
            <p className="text-white/45 text-base md:text-lg font-['Instrument_Serif',serif] italic text-right leading-relaxed"
              style={{ textShadow: '0 0 20px rgba(255,200,100,0.15)' }}>
              {leftWord.text}
            </p>
          </div>

          {/* Center aphorism */}
          <div className="text-center max-w-lg shrink-0">
            <p className="text-amber-300/25 text-xs tracking-widest uppercase mb-6">
              {t.dailyAphorism}
            </p>
            <p
              className="text-xl md:text-3xl lg:text-4xl text-white leading-relaxed font-['Instrument_Serif',serif] italic mb-4"
              style={{ textShadow: '0 0 50px rgba(255,200,100,0.35), 0 0 100px rgba(180,130,60,0.2)' }}
            >
              「{aphorism.text}」
            </p>
            <p className="text-white/25 text-sm">— {aphorism.author}</p>
          </div>

          {/* Right side words */}
          <div className="hidden md:flex flex-1 justify-start transition-opacity duration-[600ms]" style={{ opacity: rightWord.opacity }}>
            <p className="text-white/45 text-base md:text-lg font-['Instrument_Serif',serif] italic text-left leading-relaxed"
              style={{ textShadow: '0 0 20px rgba(255,200,100,0.15)' }}>
              {rightWord.text}
            </p>
          </div>
        </div>
      </div>

      {/* Mobile side words — shown below aphorism */}
      <div className="absolute inset-x-0 top-[58%] z-10 flex justify-center gap-12 px-6 md:hidden transition-opacity duration-[600ms]"
        style={{ opacity: Math.max(leftWord.opacity, rightWord.opacity) }}>
        <p className="text-white/35 text-sm italic">{leftWord.text}</p>
        <p className="text-white/35 text-sm italic">{rightWord.text}</p>
      </div>


      {/* Floating dream messages */}
      {floating.map((f) => (
        <div
          key={f.id}
          className="absolute z-10 max-w-[180px] md:max-w-[240px] transition-all duration-[800ms] ease-out"
          style={{ top: f.top, left: f.left, opacity: f.opacity, filter: `blur(${f.blur}px)` }}
        >
          <div className="liquid-glass rounded-2xl px-4 py-3">
            <p className="text-white/55 text-xs md:text-sm leading-relaxed italic">
              「{f.text.substring(0, 50)}{f.text.length > 50 ? '...' : ''}」
            </p>
            <p className="text-white/25 text-[10px] mt-1.5">— {f.author}</p>
          </div>
        </div>
      ))}

      {/* Bottom: leave dream form */}
      <div className="absolute bottom-0 left-0 right-0 z-20 pb-10 flex flex-col items-center gap-4">
        {!showForm ? (
          <div className="flex flex-col items-center gap-4">
            {submitted ? (
              <p className="text-amber-300/60 text-sm">{t.dreamSubmitted}</p>
            ) : (
              <button
                onClick={() => setShowForm(true)}
                className="liquid-glass rounded-full px-8 py-3 text-white/70 text-sm font-medium flex items-center gap-2 hover:text-white hover:bg-white/5 transition-all"
              >
                <Send size={16} />
                留下你的梦想
              </button>
            )}
            <p className="text-white/15 text-xs">{t.dreamsCount(messages.length)}</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="w-full max-w-md px-6 space-y-3">
            <textarea
              value={input} onChange={(e) => setInput(e.target.value)}
              placeholder={t.writeDream} rows={2} maxLength={200}
              className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-white placeholder:text-white/25 text-sm outline-none focus:border-white/30 transition-colors resize-none"
            />
            <div className="flex items-center gap-3">
              <input
                type="text" value={author} onChange={(e) => setAuthor(e.target.value)}
                placeholder={t.yourName} maxLength={20}
                className="flex-1 bg-white/5 border border-white/10 rounded-full px-4 py-2 text-white placeholder:text-white/25 text-sm outline-none focus:border-white/30 transition-colors"
              />
              <button type="submit" disabled={!input.trim()}
                className="liquid-glass rounded-full px-5 py-2 text-white text-sm font-medium disabled:opacity-30 hover:bg-white/5 transition-all">
                <Send size={16} />
              </button>
              <button type="button" onClick={() => setShowForm(false)}
                className="text-white/30 hover:text-white/60 text-sm transition-colors">{t.cancel}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
