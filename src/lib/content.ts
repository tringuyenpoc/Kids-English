// Nạp toàn bộ bài học từ thư mục content/ lúc build (không cần database).
import type { Track } from './scoring';

export interface Question {
  type:
    | 'listen_pick_image'
    | 'pick_word'
    | 'spell_word'
    | 'fill_blank'
    | 'vocab_meaning'
    | 'listen_pick_text';
  say?: string;
  image?: string;
  text?: string;
  word?: string;
  options?: string[];
  answer: string;
  explainVi?: string;
}

export interface Stage {
  id: string;
  track: Track;
  order: number;
  title: string;
  titleVi: string;
  questions: Question[];
}

const files = import.meta.glob<Stage>('../../content/*/*.json', { eager: true, import: 'default' });

export const stages: Stage[] = Object.values(files).sort((a, b) => a.order - b.order);

export function stagesFor(track: Track) {
  return stages.filter((s) => s.track === track);
}
