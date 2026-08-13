import { useState, useEffect, useRef } from 'react';
import { X, Send, Archive, Loader2 } from 'lucide-react';
import { useI18n } from './i18n';
import {
  submitDream,
  fetchFloatingPool,
  fetchDreamsPage,
  fetchDreamStats,
  type DreamMessage,
  type DreamStats,
} from './supabase';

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

// 客户端敏感词预检（与数据库 contains_sensitive_words 同规则）
const SENSITIVE_PATTERN = /(微信|vx|wx|加微信|手机号|电话|广告|代开|发票|赌博|博彩|贷款|兼职|日赚|1[3-9][0-9]{9}|[0-9]{7,})/i;

function getAphorismOfTheDay() {
  const today = new Date();
  const day = Math.floor((today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) / 86400000);
  return DAILY_APHORISMS[day % DAILY_APHORISMS.length];
}

function getLaneCount(): number {
  return typeof window !== 'undefined' && window.innerWidth < 768 ? 3 : 6;
}

interface LaneSlot {
  key: number;
  lane: number;
  item: DreamMessage;
  nonce: number;
  duration: number;
  delay: number;
  leftPct: number;
}

export default function DreamOnPage({ onClose }: DreamOnPageProps) {
  const { t } = useI18n();

  // ── 弹幕池 ──
  const [pool, setPool] = useState<DreamMessage[]>([]);
  const [laneSlots, setLaneSlots] = useState<LaneSlot[]>([]);
  const activePerLaneRef = useRef<number[]>([]);
  const itemSeqRef = useRef(0);
  const poolRef = useRef<DreamMessage[]>([]);
  const cursorRef = useRef(0);
  const seededRef = useRef(false);
  const laneCountRef = useRef(getLaneCount());

  // ── 我的留言荧光 ──
  const [myGlow, setMyGlow] = useState<DreamMessage | null>(null);

  // ── 表单 ──
  const [input, setInput] = useState('');
  const [author, setAuthor] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<'SENSITIVE_CONTENT' | 'RATE_LIMITED' | 'UNKNOWN' | null>(null);
  const [errorDetail, setErrorDetail] = useState<string>('');

  // ── 档案馆 ──
  const [showArchive, setShowArchive] = useState(false);
  const [archive, setArchive] = useState<DreamMessage[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [loadingArchive, setLoadingArchive] = useState(false);
  const nextPageRef = useRef(0);

  // ── 统计 ──
  const [stats, setStats] = useState<DreamStats>({ total: 0, today: 0 });

  // ── 两侧励志词 ──
  const [leftWord, setLeftWord] = useState({ text: '', opacity: 0 });
  const [rightWord, setRightWord] = useState({ text: '', opacity: 0 });
  const leftIdx = useRef(0);
  const rightIdx = useRef(Math.floor(SIDE_WORDS.length / 2));

  const aphorism = getAphorismOfTheDay();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  // ── Canvas 星空背景 ──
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
    let t0 = 0;
    const draw = () => {
      t0 += 0.016;
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(0, 0, c.width, c.height);
      for (const s of stars) {
        const tw = Math.sin(t0 * s.s * 100 + s.p) * 0.4 + 0.6;
        const a = s.a * tw;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(2) + ')';
        ctx.fill();
      }
      animRef.current = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(animRef.current); window.removeEventListener('resize', resize); };
  }, []);

  // ── 拉取今日弹幕池 + 20秒轮询 ──
  useEffect(() => {
    const mergePool = (prev: DreamMessage[], incoming: DreamMessage[]): DreamMessage[] => {
      const map = new Map<number, DreamMessage>();
      for (const m of [...prev, ...incoming]) map.set(m.id, m);
      return [...map.values()]
        .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
        .slice(-500);
    };
    const load = async () => {
      const data = await fetchFloatingPool();
      setPool(prev => mergePool(prev, data));
    };
    load();
    const timer = setInterval(load, 20000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => { poolRef.current = pool; }, [pool]);

  // ── 弹幕河：播种 + 持续生成（时长 22-34 秒，全屏自下而上漂浮） ──
  useEffect(() => {
    if (pool.length === 0) return;
    if (!seededRef.current) {
      seededRef.current = true;
      const count = laneCountRef.current;
      const seeds: LaneSlot[] = [];
      for (let lane = 0; lane < count; lane++) {
        activePerLaneRef.current[lane] = 0;
        for (let i = 0; i < 3; i++) {
          const s = makeItem(lane, 0);
          if (s) {
            s.delay = -s.duration * (0.2 + i * 0.3);
            seeds.push(s);
            activePerLaneRef.current[lane] += 1;
          }
        }
      }
      setLaneSlots(seeds);
    }
    const timer = setInterval(() => {
      const count = laneCountRef.current;
      const fresh: LaneSlot[] = [];
      for (let lane = 0; lane < count; lane++) {
        if (activePerLaneRef.current[lane] < 9 && Math.random() < 0.7) {
          const s = makeItem(lane, Math.random() * 2);
          if (s) {
            fresh.push(s);
            activePerLaneRef.current[lane] += 1;
          }
        }
      }
      if (fresh.length) setLaneSlots(prev => [...prev, ...fresh]);
    }, 2800);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pool]);

  function makeItem(lane: number, delay: number): LaneSlot | null {
    const p = poolRef.current;
    if (p.length === 0) return null;
    const item = p[cursorRef.current % p.length];
    cursorRef.current = (cursorRef.current + 1) % p.length;
    const duration = 22 + Math.random() * 12;
    const laneWidth = 100 / laneCountRef.current;
    const leftPct = (lane + 0.5 + (Math.random() - 0.5) * 0.5) * laneWidth;
    return { key: ++itemSeqRef.current, lane, item, nonce: Math.random(), duration, delay, leftPct };
  }

  function handleItemEnd(key: number, lane: number) {
    activePerLaneRef.current[lane] = Math.max(0, activePerLaneRef.current[lane] - 1);
    setLaneSlots(prev => prev.filter(s => s.key !== key));
  }

  // ── 统计 ──
  useEffect(() => {
    fetchDreamStats().then(setStats).catch(() => {});
  }, []);

  // ── 两侧励志词轮换 ──
  useEffect(() => {
    setLeftWord({ text: SIDE_WORDS[0], opacity: 1 });
    setRightWord({ text: SIDE_WORDS[Math.floor(SIDE_WORDS.length / 2)], opacity: 1 });
    const cycle = () => {
      setLeftWord(prev => ({ ...prev, opacity: 0 }));
      setTimeout(() => {
        leftIdx.current = (leftIdx.current + 1) % SIDE_WORDS.length;
        setLeftWord({ text: SIDE_WORDS[leftIdx.current], opacity: 1 });
      }, 600);
      setTimeout(() => {
        setRightWord(prev => ({ ...prev, opacity: 0 }));
        setTimeout(() => {
          rightIdx.current = (rightIdx.current + 1) % SIDE_WORDS.length;
          setRightWord({ text: SIDE_WORDS[rightIdx.current], opacity: 1 });
        }, 600);
      }, 2000);
    };
    const interval = setInterval(cycle, 4500);
    return () => clearInterval(interval);
  }, []);

  // ── 提交留言 ──
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || submitting) return;

    if (SENSITIVE_PATTERN.test(input.trim())) {
      setError('SENSITIVE_CONTENT');
      return;
    }

    setSubmitting(true);
    setError(null);
    const result = await submitDream(input, author);
    setSubmitting(false);

    if (!result.ok || !result.message) {
      setError(result.error ?? 'UNKNOWN');
      setErrorDetail(result.detail ?? '');
      return;
    }

    const msg = result.message;
    // 列表最顶 + 弹幕池强插
    setPool(prev => [msg, ...prev.filter(m => m.id !== msg.id)].slice(-500));
    setArchive(prev => [msg, ...prev]);
    setStats(prev => ({ total: prev.total + 1, today: prev.today + 1 }));
    setMyGlow(msg);
    setInput('');
    setAuthor('');
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 3000);
    setTimeout(() => setMyGlow(null), 5000);
  }

  // ── 档案馆分页 ──
  async function loadArchivePage() {
    if (loadingArchive || !hasMore) return;
    setLoadingArchive(true);
    const page = nextPageRef.current;
    const rows = await fetchDreamsPage(page, 50);
    if (rows.length < 50) setHasMore(false);
    setArchive(prev => [...prev, ...rows]);
    nextPageRef.current = page + 1;
    setLoadingArchive(false);
  }

  function openArchive() {
    setShowArchive(true);
    if (archive.length === 0) loadArchivePage();
  }

  return (
    <div className="fixed inset-0 z-50 bg-black">
      <canvas ref={canvasRef} className="absolute inset-0" />

      {/* ── 顶栏：Dream 标识 + 关闭 ── */}
      <div className="absolute top-0 left-0 right-0 z-30 px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img src="/app-icon.jpg" alt="Dream" className="w-7 h-7 rounded-full object-cover" />
          <span className="text-white/70 font-semibold text-base">Dream</span>
        </div>
        <button onClick={onClose} className="liquid-glass rounded-full p-3 text-white/50 hover:text-white transition-colors">
          <X size={20} />
        </button>
      </div>

      {/* ── 中央：箴言 + 两侧励志词 ── */}
      <div className="absolute inset-0 z-20 flex items-center justify-center px-6 pointer-events-none">
        <div className="flex items-center gap-8 md:gap-16 w-full max-w-5xl">
          <div className="hidden md:flex flex-1 justify-end transition-opacity duration-[600ms]" style={{ opacity: leftWord.opacity }}>
            <p className="text-white/45 text-base md:text-lg font-['Instrument_Serif',serif] italic text-right leading-relaxed"
              style={{ textShadow: '0 0 20px rgba(255,200,100,0.15)' }}>
              {leftWord.text}
            </p>
          </div>

          <div className="text-center max-w-lg shrink-0">
            <p className="text-amber-300/25 text-xs tracking-widest uppercase mb-6">{t.dailyAphorism}</p>
            <p
              className="text-xl md:text-3xl lg:text-4xl text-white leading-relaxed font-['Instrument_Serif',serif] italic mb-4"
              style={{ textShadow: '0 0 50px rgba(255,200,100,0.35), 0 0 100px rgba(180,130,60,0.2)' }}
            >
              「{aphorism.text}」
            </p>
            <p className="text-white/25 text-sm">— {aphorism.author}</p>
          </div>

          <div className="hidden md:flex flex-1 justify-start transition-opacity duration-[600ms]" style={{ opacity: rightWord.opacity }}>
            <p className="text-white/45 text-base md:text-lg font-['Instrument_Serif',serif] italic text-left leading-relaxed"
              style={{ textShadow: '0 0 20px rgba(255,200,100,0.15)' }}>
              {rightWord.text}
            </p>
          </div>
        </div>
      </div>

      {/* ── 弹幕河：各车道消息自底部向上流动 ── */}
      {laneSlots.map(slot => slot.item && (
        <div
          key={slot.key}
          className="lane-item"
          style={{
            left: slot.leftPct + '%',
            animationDuration: slot.duration + 's',
            animationDelay: slot.delay + 's',
          }}
          onAnimationEnd={() => handleItemEnd(slot.key, slot.lane)}
        >
          <div className="liquid-glass rounded-2xl px-4 py-3">
            <p className="text-white/60 text-xs md:text-sm leading-relaxed italic">
              「{slot.item.text.length > 40 ? slot.item.text.substring(0, 40) + '…' : slot.item.text}」
            </p>
            <p className="text-white/30 text-[10px] mt-1.5">— {slot.item.author}</p>
          </div>
        </div>
      ))}

      {/* ── 我的留言荧光（强插，5秒） ── */}
      {myGlow && (
        <div className="glow-dream absolute left-1/2 bottom-[38%] z-[25] max-w-[320px] md:max-w-[420px] pointer-events-none">
          <div className="rounded-2xl px-5 py-4 border border-amber-300/60"
            style={{
              background: 'rgba(20,12,4,0.55)',
              backdropFilter: 'blur(10px)',
              boxShadow: '0 0 40px rgba(255,190,90,0.45), 0 0 90px rgba(255,170,60,0.25)',
            }}
          >
            <p className="text-white text-sm md:text-base leading-relaxed font-medium"
              style={{ textShadow: '0 0 12px rgba(255,200,120,0.9)' }}>
              「{myGlow.text}」
            </p>
            <p className="text-amber-200/80 text-xs mt-2">— {myGlow.author}</p>
          </div>
        </div>
      )}

      {/* ── 底部：留言表单 ── */}
      <div className="absolute bottom-0 left-0 right-0 z-30 pb-10 flex flex-col items-center gap-4">
        {error && (
          <div className="flex flex-col items-center gap-1">
            <p className="text-amber-300/80 text-xs md:text-sm">
              {error === 'SENSITIVE_CONTENT' ? t.sensitiveContent : error === 'RATE_LIMITED' ? t.rateLimited : 'Error'}
            </p>
            {error === 'UNKNOWN' && errorDetail && (
              <p className="text-white/30 text-[10px] max-w-sm text-center break-all">{errorDetail}</p>
            )}
          </div>
        )}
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
                {t.leaveDream}
              </button>
            )}
            <div className="flex items-center gap-4">
              <p className="text-white/15 text-xs">{t.totalDreams(stats.total)}</p>
              <button
                onClick={showArchive ? () => setShowArchive(false) : openArchive}
                className="text-white/30 hover:text-white/60 text-xs flex items-center gap-1 transition-colors"
              >
                <Archive size={12} />
                {t.dreamArchive}
              </button>
            </div>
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
              <button type="submit" disabled={!input.trim() || submitting}
                className="liquid-glass rounded-full px-5 py-2 text-white text-sm font-medium disabled:opacity-30 hover:bg-white/5 transition-all flex items-center gap-1">
                {submitting ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                {submitting ? t.sending : ''}
              </button>
              <button type="button" onClick={() => { setShowForm(false); setError(null); }}
                className="text-white/30 hover:text-white/60 text-sm transition-colors">{t.cancel}</button>
            </div>
          </form>
        )}
      </div>

      {/* ── 梦想档案馆（瀑布流 + 分页） ── */}
      {showArchive && (
        <div className="absolute inset-0 z-40 bg-black/80 backdrop-blur-md flex flex-col">
          <div className="pt-6 px-6 flex items-center justify-between">
            <h3 className="text-white/80 text-base font-medium flex items-center gap-2">
              <Archive size={16} />
              {t.dreamArchive} · {t.totalDreams(stats.total)}
            </h3>
            <button onClick={() => setShowArchive(false)} className="liquid-glass rounded-full p-2.5 text-white/50 hover:text-white transition-colors">
              <X size={18} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-6 py-6">
            {archive.length === 0 && !loadingArchive ? (
              <p className="text-white/30 text-sm text-center pt-20">{t.noDreams}</p>
            ) : (
              <div className="max-w-2xl mx-auto space-y-4">
                {archive.map((m, i) => (
                  <div
                    key={m.id + '-' + i}
                    className={
                      'liquid-glass rounded-2xl px-5 py-4 ' +
                      (myGlow && myGlow.id === m.id
                        ? 'border border-amber-300/60'
                        : '')
                    }
                    style={myGlow && myGlow.id === m.id ? { boxShadow: '0 0 30px rgba(255,190,90,0.4)' } : {}}
                  >
                    <p className="text-white/80 text-sm leading-relaxed">「{m.text}」</p>
                    <p className="text-white/35 text-xs mt-2">
                      — {m.author} · {new Date(m.created_at).toLocaleString()}
                    </p>
                  </div>
                ))}
                {hasMore && (
                  <div className="text-center pt-2">
                    <button
                      onClick={loadArchivePage}
                      disabled={loadingArchive}
                      className="liquid-glass rounded-full px-6 py-2.5 text-white/60 text-xs hover:text-white hover:bg-white/5 transition-all flex items-center gap-1.5 mx-auto"
                    >
                      {loadingArchive ? <Loader2 size={14} className="animate-spin" /> : null}
                      {t.loadMore}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <style>{'@keyframes danmaku-rise{0%{transform:translate(-50%,105vh);opacity:0}8%{opacity:1}85%{opacity:1}100%{transform:translate(-50%,-18vh);opacity:0}}'}</style>
    </div>
  );
}
