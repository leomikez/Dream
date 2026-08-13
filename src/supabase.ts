import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface DreamMessage {
  id: number;
  text: string;
  author: string;
  created_at: string;
}

export interface SubmitResult {
  ok: boolean;
  error?: 'SENSITIVE_CONTENT' | 'RATE_LIMITED' | 'UNKNOWN';
  detail?: string;
  message?: DreamMessage;
}

export interface DreamStats {
  total: number;
  today: number;
}

// 设备ID：冷却校验的唯一标识，本地持久化
export function getDeviceId(): string {
  let id = localStorage.getItem('dream_device_id');
  if (!id) {
    id = (crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)) + Date.now().toString(36);
    localStorage.setItem('dream_device_id', id);
  }
  return id;
}

// 提交留言（唯一写入入口：敏感词 + 冷却 + 进池 全在服务端）
export async function submitDream(text: string, author: string): Promise<SubmitResult> {
  const { data, error } = await supabase.rpc('submit_dream', {
    p_text: text.trim(),
    p_author: author.trim() || 'Anonymous Dreamer',
    p_device_id: getDeviceId(),
  });
  if (error) return { ok: false, error: 'UNKNOWN', detail: error.message };
  if (!data || !data.ok) {
    return { ok: false, error: (data?.error as SubmitResult['error']) ?? 'UNKNOWN', detail: JSON.stringify(data) };
  }
  return { ok: true, message: data.message as DreamMessage };
}

// 今日弹幕池（最新500条，时间正序）
export async function fetchFloatingPool(): Promise<DreamMessage[]> {
  const { data, error } = await supabase.rpc('get_floating_pool');
  if (error) return [];
  return (data ?? []) as DreamMessage[];
}

// 永久档案分页
export async function fetchDreamsPage(page: number, size = 50): Promise<DreamMessage[]> {
  const { data, error } = await supabase.rpc('get_dreams_page', { p_page: page, p_size: size });
  if (error) return [];
  return (data ?? []) as DreamMessage[];
}

// 全站统计
export async function fetchDreamStats(): Promise<DreamStats> {
  const { data, error } = await supabase.rpc('get_dream_stats');
  if (error) return { total: 0, today: 0 };
  return (data ?? { total: 0, today: 0 }) as DreamStats;
}
