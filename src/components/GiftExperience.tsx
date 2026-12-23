import { Lock } from 'lucide-react';
import { collection, doc, getDoc, getDocs, limit, orderBy, query, where } from 'firebase/firestore';
import { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_GIFT_SETTINGS,
  DEFAULT_MEMORIES,
  type GiftSettings,
  type MemoryItem,
  type MemoryThemeVariant,
} from '../lib/defaults';
import { db } from '../lib/firebase';
import { AudioController } from './AudioController';
import { CountdownStage } from './CountdownStage';
import { DecisionAndMessage } from './DecisionAndMessage';
import { EnvelopeStage } from './EnvelopeStage';
import { LetterCard } from './LetterCard';
import { MemoriesGallery } from './MemoriesGallery';
import { StarfieldCanvas } from './StarfieldCanvas';

type Stage = 'countdown' | 'celebrate' | 'envelope' | 'revealed';

interface GiftExperienceProps {
  onOpenAdmin: () => void;
}

export function GiftExperience({ onOpenAdmin }: GiftExperienceProps) {
  const [settings, setSettings] = useState<GiftSettings>(DEFAULT_GIFT_SETTINGS);
  const [memories, setMemories] = useState<MemoryItem[]>(DEFAULT_MEMORIES);
  const [stage, setStage] = useState<Stage>('countdown');
  const [burstKey, setBurstKey] = useState(0);

  useEffect(() => {
    let active = true;
    const loadGiftData = async () => {
      try {
        const snap = await getDoc(doc(db, 'settings', 'gift'));
        if (active && snap.exists()) {
          const data = snap.data();
          setSettings({
            recipientName:
              typeof data.recipientName === 'string' && data.recipientName.trim()
                ? data.recipientName
                : DEFAULT_GIFT_SETTINGS.recipientName,
            senderName:
              typeof data.senderName === 'string' && data.senderName.trim()
                ? data.senderName
                : DEFAULT_GIFT_SETTINGS.senderName,
            countdownTargetIso:
              typeof data.countdownTargetIso === 'string'
                ? data.countdownTargetIso
                : DEFAULT_GIFT_SETTINGS.countdownTargetIso,
            countdownSubtitle:
              typeof data.countdownSubtitle === 'string'
                ? data.countdownSubtitle
                : DEFAULT_GIFT_SETTINGS.countdownSubtitle,
            allowEarlyOpen:
              typeof data.allowEarlyOpen === 'boolean'
                ? data.allowEarlyOpen
                : DEFAULT_GIFT_SETTINGS.allowEarlyOpen,
            envelopeHint:
              typeof data.envelopeHint === 'string'
                ? data.envelopeHint
                : DEFAULT_GIFT_SETTINGS.envelopeHint,
            letterLines:
              Array.isArray(data.letterLines) && data.letterLines.length > 0
                ? data.letterLines.filter((l): l is string => typeof l === 'string')
                : DEFAULT_GIFT_SETTINGS.letterLines,
            finalQuestion:
              typeof data.finalQuestion === 'string'
                ? data.finalQuestion
                : DEFAULT_GIFT_SETTINGS.finalQuestion,
            finalSubtitle:
              typeof data.finalSubtitle === 'string'
                ? data.finalSubtitle
                : DEFAULT_GIFT_SETTINGS.finalSubtitle,
            songUrl:
              typeof data.songUrl === 'string' && data.songUrl.trim()
                ? data.songUrl
                : DEFAULT_GIFT_SETTINGS.songUrl,
          });
        }
      } catch {
        // Fallback smoothly to defaults for visitors if doc is not yet seeded
      }

      try {
        const memQuery = query(
          collection(db, 'memories'),
          where('order', '>=', 0),
          orderBy('order', 'asc'),
          limit(24)
        );
        const memSnap = await getDocs(memQuery);
        if (active && !memSnap.empty) {
          const loaded: MemoryItem[] = memSnap.docs.map((d) => {
            const raw = d.data();
            return {
              id: d.id,
              monthLabel: String(raw.monthLabel ?? ''),
              caption: String(raw.caption ?? ''),
              imageUrl: String(raw.imageUrl ?? ''),
              themeVariant: (raw.themeVariant as MemoryThemeVariant) ?? 'rose',
              order: Number(raw.order ?? 0),
            };
          });
          setMemories(loaded);
        }
      } catch {
        // Keep curated default Polaroid memories
      }
    };

    void loadGiftData();
    return () => {
      active = false;
    };
  }, []);

  const triggerFireworks = useCallback(() => {
    setBurstKey((prev) => prev + 1);
  }, []);

  const handleCountdownComplete = useCallback(() => {
    setStage('celebrate');
    setBurstKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (stage !== 'celebrate') return;
    const t = window.setTimeout(() => {
      setStage('envelope');
    }, 3800);
    return () => window.clearTimeout(t);
  }, [stage]);

  const handleEnvelopeOpened = useCallback(() => {
    setBurstKey((prev) => prev + 1);
    setStage('revealed');
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="relative min-h-screen w-full night-sky-bg text-[#f5ede0] overflow-x-hidden">
      <StarfieldCanvas
        fireworksBurstKey={burstKey}
        continuousFireworks={stage === 'celebrate'}
      />

      <AudioController songUrl={settings.songUrl} />

      <main className="relative z-10 w-full">
        {stage === 'countdown' && (
          <CountdownStage
            targetIso={settings.countdownTargetIso}
            subtitle={settings.countdownSubtitle}
            allowEarlyOpen={settings.allowEarlyOpen}
            onComplete={handleCountdownComplete}
          />
        )}

        {stage === 'celebrate' && (
          <section
            onClick={() => setStage('envelope')}
            className="stage-enter min-h-screen w-full flex flex-col items-center justify-center px-6 py-16 text-center cursor-pointer select-none"
          >
            <h1
              className="text-5xl sm:text-6xl md:text-7xl font-medium text-[#f8f0e2] tracking-wide"
              style={{ fontFamily: '"Cormorant Garamond", serif' }}
            >
              Happy New Year
            </h1>
            <p className="mt-6 font-serif-ar text-4xl sm:text-5xl text-[#f3e1b8]">
              {settings.recipientName}
            </p>
            <p className="mt-10 text-xs text-[#e8d9c4]/55">اضغطي للمتابعة</p>
          </section>
        )}

        {stage === 'envelope' && (
          <EnvelopeStage
            recipientName={settings.recipientName}
            hint={settings.envelopeHint}
            onOpened={handleEnvelopeOpened}
          />
        )}

        {stage === 'revealed' && (
          <div className="stage-enter w-full">
            <div className="pt-14 sm:pt-20 pb-2 text-center px-6">
              <p
                className="text-3xl sm:text-4xl text-[#f6eee0]"
                style={{ fontFamily: '"Cormorant Garamond", serif' }}
              >
                Happy New Year
              </p>
              <p className="mt-2 font-serif-ar text-2xl sm:text-3xl text-[#e6c67c]">
                {settings.recipientName}
              </p>
            </div>

            <LetterCard
              recipientName={settings.recipientName}
              senderName={settings.senderName}
              lines={settings.letterLines}
            />

            <MemoriesGallery memories={memories} />

            <DecisionAndMessage
              recipientName={settings.recipientName}
              finalQuestion={settings.finalQuestion}
              finalSubtitle={settings.finalSubtitle}
              onCelebrate={triggerFireworks}
            />
          </div>
        )}
      </main>

      {/* Quiet, unobtrusive footer with discreet admin link */}
      <footer className="relative z-10 w-full py-8 px-6 text-center border-t border-[#e6c67c]/10">
        <div className="flex items-center justify-center gap-4 text-xs text-[#e8d9c4]/50">
          <span>معمولة بحب لـ {settings.recipientName}</span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="inline-flex items-center gap-1.5 hover:text-[#e6c67c] transition-colors cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>لوحة التحكم</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
