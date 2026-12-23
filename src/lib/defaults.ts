export type MemoryThemeVariant = 'rose' | 'gold' | 'twilight' | 'crimson' | 'moon' | 'spark';
export type ChoiceValue = 'yes' | 'thinking' | 'no';
export type MessageMood = 'yes' | 'thinking' | 'no' | 'love';

export interface GiftSettings {
  recipientName: string;
  senderName: string;
  countdownTargetIso: string;
  countdownSubtitle: string;
  allowEarlyOpen: boolean;
  envelopeHint: string;
  letterLines: string[];
  finalQuestion: string;
  finalSubtitle: string;
  songUrl: string;
}

export interface MemoryItem {
  id: string;
  monthLabel: string;
  caption: string;
  imageUrl: string;
  themeVariant: MemoryThemeVariant;
  order: number;
}

export interface ChoiceRecord {
  id: string;
  choice: ChoiceValue;
  hesitationCount: number;
  senderTag?: string;
  note?: string;
  createdAt: Date | null;
}

export interface HeartMessageRecord {
  id: string;
  body: string;
  mood: MessageMood;
  senderName: string;
  isRead: boolean;
  createdAt: Date | null;
}

export const DEFAULT_GIFT_SETTINGS: GiftSettings = {
  recipientName: 'صفا',
  senderName: 'حبيبك',
  countdownTargetIso: '2027-01-01T00:00:00',
  countdownSubtitle: 'الهدية هتفتح ليلة 31 ديسمبر الساعة 12',
  allowEarlyOpen: true,
  envelopeHint: 'دوس على الظرف',
  letterLines: [
    'السنة دي جريت بسرعة، بس أحلى ما فيها إنك كنتي فيها.',
    'شكراً على كل خروجة وكل ضحكة، وعلى كل مرة قلتيلي «هتعدي».. وعدت.',
    'السنة الجاية عندي ليها خطط كتير، وإنتي في كل واحدة منهم.',
  ],
  finalQuestion: 'نكمّل 2027 سوا؟',
  finalSubtitle: '2027 جاية.. ومستني أعيشها معاكي.',
  songUrl: '/assets/song.mp3',
};

export const DEFAULT_MEMORIES: MemoryItem[] = [
  {
    id: 'mem-1',
    monthLabel: '',
    caption: 'أول ضحكة لينا في السنة',
    imageUrl: '',
    themeVariant: 'twilight',
    order: 0,
  },
  {
    id: 'mem-2',
    monthLabel: '',
    caption: 'كل خروجة معاكي بتبقى حكاية',
    imageUrl: '',
    themeVariant: 'rose',
    order: 1,
  },
  {
    id: 'mem-3',
    monthLabel: '',
    caption: 'كلامنا اللي مبيخلصش أبداً',
    imageUrl: '',
    themeVariant: 'gold',
    order: 2,
  },
  {
    id: 'mem-4',
    monthLabel: '',
    caption: 'تفاصيلك الصغيرة اللي بحبها',
    imageUrl: '',
    themeVariant: 'crimson',
    order: 3,
  },
  {
    id: 'mem-5',
    monthLabel: '',
    caption: 'لما قلتيلي «هتعدي».. وعدت فعلاً',
    imageUrl: '',
    themeVariant: 'moon',
    order: 4,
  },
  {
    id: 'mem-6',
    monthLabel: '',
    caption: 'أحلى لحظاتنا سوا',
    imageUrl: '',
    themeVariant: 'spark',
    order: 5,
  },
];

export const THINKING_RESPONSES = [
  'مفيش تفكير في الموضوع ده',
  'الزرار ده في إجازة رأس السنة',
  'الإجابة التانية أسهل على فكرة',
  'خلاص.. الزرار استقال',
];

export const CHOICE_LABELS: Record<ChoiceValue, string> = {
  yes: 'أكيد مكملين سوا',
  thinking: 'هفكر شوية',
  no: 'محتاجة وقت / لا',
};

export const MOOD_LABELS: Record<MessageMood, string> = {
  yes: 'مكملين سوا',
  love: 'كلام من القلب',
  thinking: 'محتاجة أفكر',
  no: 'بصراحة / لا',
};

export function clampStr(val: string, max: number): string {
  return val.trim().slice(0, max);
}

export function isValidImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/assets/')) return true;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(trimmed)) return trimmed.length <= 350000;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function formatArabicDateTime(date: Date | null): string {
  if (!date) return 'الآن';
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}
