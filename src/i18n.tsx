import { createContext, useContext, useState, type ReactNode } from 'react';

type Lang = 'zh' | 'en';

const translations = {
  zh: {
    discover: '发现',
    creations: '创作',
    about: '关于',
    join: '加入',
    dreamOn: '梦想启程',
    hopeIs: '希望是一场',
    wakingDream: '醒着的梦',
    subtitle: '从一粒星火到整片星座 —— 我相信一个梦想的力量。',
    placeholder: '追逐你的梦想',
    fuelDreams: '我相信我的创作能为你的梦想助燃。',
    chaseStars: '追逐星光',
    ourCreations: '我们的创作',
    builtWith: '以 ✦ 梦想 · 星光 · 祥瑞 打造',
    create: '创造',
    audioConverterDesc: '轻松转换音频格式。从 MP3 到 WAV，FLAC 到 AAC —— 你的创意音频管道从这里开始。下载桌面应用，让你的声音传遍世界每个角落。',
    download: '下载 AudioConverter',
    ourOrigin: '我们的起源',
    everyStar: '每一颗星都始于',
    asADream: '一个梦想',
    ignitedBy: '被那些敢于相信的人点燃。',
    theDream: '梦想',
    dreamDesc: '每个星系都始于一个光点。每个梦想也是如此。我们在想象与技术的交汇处建造 —— 星光引路，祥瑞之风推我们前行。',
    beginJourney: '开始旅程',
    dreamsXStarlight: '梦想 × 星光',
    nurtureSpark: '守护星火',
    sparkDesc: '每一项伟大成就都始于一个微小的火花——一个拒绝熄灭的灵感瞬间。我们相信要守护并滋养这星火，直到它成为指引方向的明星。',
    auspiciousBeginnings: '祥瑞之始',
    auspiciousDesc: '每一个终点都孕育着新的开始。我们走在梦想与命运交汇的路上，深信头顶的星辰正注视着我们的每一步。',
    welcomeDream: '欢迎来到 Dream',
    signInPrompt: '登录后与我们一起追逐星光',
    continueWith: '继续使用',
    or: '或',
    signInEmail: '使用邮箱登录',
    terms: '登录即表示你同意我们的条款，与我们一起追梦。',
    dailyAphorism: '✦ 今日星光箴言 ✦',
    leaveDream: '留下你的梦想',
    yourName: '你的名字 (选填)',
    writeDream: '写下你的梦想...',
    cancel: '取消',
    dreamSubmitted: '✦ 你的梦想已汇入星河 ✦',
    rateLimited: '星光也有呼吸的节奏，请稍等片刻再发送',
    sensitiveContent: '您的梦想含有违规信息，请修改后再试',
    dreamArchive: '梦想档案馆',
    loadMore: '加载更多',
    noDreams: '还没有梦想，成为第一个许愿的人吧',
    totalDreams: (n: number) => `共有 ${n} 个梦想`,
    myDream: '我的梦想',
    sending: '汇入星河中...',
    dreamsCount: (n: number) => `${n} 个梦想在星光中闪耀`,
  },
  en: {
    discover: 'Discover',
    creations: 'Creations',
    about: 'About',
    join: 'Join',
    dreamOn: 'Dream On',
    hopeIs: 'Hope is a',
    wakingDream: 'waking dream',
    subtitle: 'From a spark to a constellation — I believe in the power of one dream.',
    placeholder: 'Chasing your dreams',
    fuelDreams: 'I believe my creations can fuel your dreams.',
    chaseStars: 'Chase the Stars',
    ourCreations: 'Our Creations',
    builtWith: 'Built with ✦ Dream · Star · Auspicious',
    create: 'Create',
    audioConverterDesc: 'Transform audio between formats effortlessly. From MP3 to WAV, FLAC to AAC — your creative sound pipeline starts here. Download the desktop app and let your voice reach every corner of the world.',
    download: 'Download AudioConverter',
    ourOrigin: 'Our Origin',
    everyStar: 'Every star began',
    asADream: 'as a dream',
    ignitedBy: 'ignited by those who dared to believe.',
    theDream: 'The Dream',
    dreamDesc: 'Every galaxy once began as a single point of light. So does every dream. We build at the intersection of imagination and technology — where starlight guides the way and auspicious winds carry us forward.',
    beginJourney: 'Begin the journey',
    dreamsXStarlight: 'Dreams × Starlight',
    nurtureSpark: 'Nurture the spark',
    sparkDesc: 'Every great achievement begins with a single spark — a moment of inspiration that refuses to fade. We believe in protecting and nurturing that spark until it becomes a guiding star.',
    auspiciousBeginnings: 'Auspicious beginnings',
    auspiciousDesc: 'In every ending lies the seed of a new beginning. We walk the path where dreams meet destiny, guided by the quiet certainty that the stars above are watching over every step we take.',
    welcomeDream: 'Welcome to Dream',
    signInPrompt: 'Sign in to chase the stars with us',
    continueWith: 'Continue with',
    or: 'or',
    signInEmail: 'Sign in with Email',
    terms: 'By signing in, you agree to our Terms and dream with us.',
    dailyAphorism: `✦ Today's Starlight Aphorism ✦`,
    leaveDream: 'Leave your dream',
    yourName: 'Your name (optional)',
    writeDream: 'Write your dream...',
    cancel: 'Cancel',
    dreamSubmitted: '✦ Your dream has joined the starlight ✦',
    rateLimited: 'The starlight needs a breath — please wait a moment',
    sensitiveContent: 'Your dream contains inappropriate content, please revise',
    dreamArchive: 'Dream Archive',
    loadMore: 'Load more',
    noDreams: 'No dreams yet — be the first to wish',
    totalDreams: (n: number) => `${n} dreams in total`,
    myDream: 'My Dream',
    sending: 'Joining the starlight...',
    dreamsCount: (n: number) => `${n} dreams shining in the starlight`,
  },
};

interface I18nContextType {
  lang: Lang;
  t: typeof translations.zh;
  toggleLang: () => void;
}

const I18nContext = createContext<I18nContextType>(null!);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>('zh');

  const toggleLang = () => setLang(prev => prev === 'zh' ? 'en' : 'zh');

  return (
    <I18nContext.Provider value={{ lang, t: translations[lang], toggleLang }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
