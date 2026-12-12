import { useCallback, useEffect, useState } from 'react';
import { supabase, friendlyError } from './supabase';
import { DEFAULT_TIMING, type Timing, type Track } from './scoring';
import { useSession } from './session';

export type ClaimStatus = 'cho_chon' | 'cho_duyet' | 'chon_lai' | 'da_trao';

export interface Claim {
  id: string;
  milestone_level: number;
  value_vnd: number;
  status: ClaimStatus;
  choice: 'cash' | 'gift' | 'custom' | null;
  gift_id: string | null;
  custom_text: string | null;
  admin_note: string | null;
  created_at: string;
  delivered_at: string | null;
}

export interface KidData {
  id: string;
  nickname: string;
  track: Track;
  avatar_key: string;
  best: Record<string, number>; // sao tốt nhất theo chặng
  total: number;
  milestones: { level: number; stars_required: number; value_vnd: number }[];
  openedLevels: number[];
  claims: Claim[];
  timing: Timing;
}

type State =
  | { kind: 'loading' }
  | { kind: 'no-session' }
  | { kind: 'admin' }
  | { kind: 'not-activated' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; data: KidData };

/** Nạp toàn bộ dữ liệu một bé cần (RLS bảo đảm chỉ đọc được của mình). */
export function useKidData() {
  const { session, loading, isAnonymous } = useSession();
  const [state, setState] = useState<State>({ kind: 'loading' });
  const userId = session?.user.id;

  const load = useCallback(async () => {
    const kidRes = await supabase.from('kids').select('id,nickname,track,avatar_key').maybeSingle();
    if (kidRes.error) return setState({ kind: 'error', message: friendlyError(kidRes.error) });
    if (!kidRes.data) return setState({ kind: 'not-activated' });
    const [prog, ms, claims, settings] = await Promise.all([
      supabase.from('stage_progress').select('stage_id,best_stars'),
      supabase.from('milestones').select('level,stars_required,value_vnd').order('level'),
      supabase
        .from('reward_claims')
        .select(
          'id,milestone_level,value_vnd,status,choice,gift_id,custom_text,admin_note,created_at,delivered_at',
        )
        .order('created_at', { ascending: false }),
      supabase.from('settings').select('value').eq('key', 'timing').maybeSingle(),
    ]);
    const err = prog.error ?? ms.error ?? claims.error;
    if (err) return setState({ kind: 'error', message: friendlyError(err) });
    const best: Record<string, number> = {};
    for (const r of prog.data ?? []) best[r.stage_id] = r.best_stars;
    const track = kidRes.data.track as Track;
    const fromDb = (settings.data?.value as Record<string, Timing> | undefined)?.[track];
    setState({
      kind: 'ready',
      data: {
        ...(kidRes.data as { id: string; nickname: string; avatar_key: string }),
        track,
        best,
        total: Object.values(best).reduce((s, v) => s + v, 0),
        milestones: ms.data ?? [],
        openedLevels: (claims.data ?? []).map((c) => c.milestone_level),
        claims: (claims.data ?? []) as Claim[],
        timing: fromDb?.three && fromDb?.two ? fromDb : DEFAULT_TIMING[track],
      },
    });
  }, []);

  useEffect(() => {
    if (loading) return;
    if (!userId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setState({ kind: 'no-session' });
      return;
    }
    if (!isAnonymous) {
      setState({ kind: 'admin' });
      return;
    }
    void load();
  }, [loading, userId, isAnonymous, load]);

  return { state, reload: load };
}
