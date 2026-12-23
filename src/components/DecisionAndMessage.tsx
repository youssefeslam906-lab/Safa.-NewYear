import { Check, Heart, Loader2, Send } from 'lucide-react';
import { collection, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useState, type FormEvent } from 'react';
import {
  clampStr,
  MOOD_LABELS,
  THINKING_RESPONSES,
  type ChoiceValue,
  type MessageMood,
} from '../lib/defaults';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

interface DecisionAndMessageProps {
  recipientName: string;
  finalQuestion: string;
  finalSubtitle: string;
  onCelebrate: () => void;
}

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

export function DecisionAndMessage({
  recipientName,
  finalQuestion,
  finalSubtitle,
  onCelebrate,
}: DecisionAndMessageProps) {
  const [thinkingClicks, setThinkingClicks] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<ChoiceValue | null>(null);
  const [savingChoice, setSavingChoice] = useState(false);
  const [choiceError, setChoiceError] = useState('');
  const [showHonestOption, setShowHonestOption] = useState(false);

  // Heartfelt message form state
  const [messageBody, setMessageBody] = useState('');
  const [mood, setMood] = useState<MessageMood>('love');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [msgSent, setMsgSent] = useState(false);
  const [msgError, setMsgError] = useState('');

  const recordChoice = async (
    choice: ChoiceValue,
    hesitationCount: number,
    note = ''
  ) => {
    const path = 'responses';
    const docId = generateId('res');
    try {
      await setDoc(doc(collection(db, path), docId), {
        choice,
        hesitationCount: Math.min(500, Math.max(0, hesitationCount)),
        senderTag: clampStr(recipientName || 'صفا', 60),
        note: clampStr(note, 300),
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `${path}/${docId}`);
    }
  };

  const handleYes = async () => {
    if (savingChoice) return;
    setChoiceError('');
    setSavingChoice(true);
    try {
      await recordChoice('yes', thinkingClicks, 'اختارت أكيد من الزر الرئيسي');
      setSelectedChoice('yes');
      setMood('yes');
      onCelebrate();
    } catch {
      setChoiceError('حصل مشكلة في حفظ اختيارك، جربي تاني.');
    } finally {
      setSavingChoice(false);
    }
  };

  const handlePlayfulThinking = async () => {
    const nextCount = thinkingClicks + 1;
    setThinkingClicks(nextCount);
    setChoiceError('');
    try {
      await recordChoice(
        'thinking',
        nextCount,
        THINKING_RESPONSES[Math.min(nextCount - 1, THINKING_RESPONSES.length - 1)]
      );
    } catch {
      // Non-blocking playful click logging
    }
  };

  const handleHonestChoice = async (choice: ChoiceValue, label: string) => {
    if (savingChoice) return;
    setChoiceError('');
    setSavingChoice(true);
    try {
      await recordChoice(choice, thinkingClicks, label);
      setSelectedChoice(choice);
      setMood(choice === 'no' ? 'no' : 'thinking');
      setShowHonestOption(false);
    } catch {
      setChoiceError('حصل مشكلة في حفظ ردك، جربي تاني.');
    } finally {
      setSavingChoice(false);
    }
  };

  const handleSendMessage = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = clampStr(messageBody, 2000);
    if (!trimmed) {
      setMsgError('اكتبي ولو كلمة واحدة قبل ما تبعتي.');
      return;
    }

    setSendingMsg(true);
    setMsgError('');
    const path = 'messages';
    const docId = generateId('msg');
    try {
      await setDoc(doc(collection(db, path), docId), {
        body: trimmed,
        mood,
        senderName: clampStr(recipientName || 'صفا', 60),
        isRead: false,
        createdAt: serverTimestamp(),
      });
      setMsgSent(true);
      setMessageBody('');
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.CREATE, `${path}/${docId}`);
      } catch {
        setMsgError('حصل مشكلة في إرسال الرسالة، جربي تاني بعد لحظة.');
      }
    } finally {
      setSendingMsg(false);
    }
  };

  const thinkingResigned = thinkingClicks >= 4;
  const thinkingMessage =
    thinkingClicks > 0
      ? THINKING_RESPONSES[Math.min(thinkingClicks - 1, THINKING_RESPONSES.length - 1)]
      : '';

  const moodOptions: MessageMood[] = ['yes', 'love', 'thinking', 'no'];

  return (
    <div className="relative z-10 w-full px-6">
      {/* Decision section matching video */}
      <section className="max-w-xl mx-auto pt-12 pb-20 sm:pt-16 sm:pb-24 text-center flex flex-col items-center">
        <p className="text-[11px] sm:text-xs tracking-[0.38em] text-[#e6c67c]/65 uppercase mb-4">
          ONE LAST THING
        </p>

        <h2 className="font-serif-ar text-4xl sm:text-5xl md:text-6xl font-bold text-[#f8f0e2] mb-10">
          {finalQuestion}
        </h2>

        {selectedChoice === 'yes' ? (
          <div className="w-full flex flex-col items-center">
            <div className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full gold-gradient-btn text-base font-bold shadow-lg mb-8">
              <Check className="w-5 h-5" />
              <span>أكيد</span>
            </div>

            <div className="mt-4 space-y-3">
              <p className="text-sm text-[#e8d9c4]/75">معمولة بحب</p>
              <p
                className="text-2xl sm:text-3xl text-[#e6c67c] tracking-widest"
                style={{ fontFamily: '"Cormorant Garamond", serif' }}
              >
                | Welcome 2027 |
              </p>
              <p className="font-serif-ar text-2xl sm:text-3xl text-[#f7efe2] mt-2">
                {finalSubtitle}
              </p>
              <p className="text-xs text-[#e6c67c]/75 pt-2">
                اختيارك اتحفظ ووصلني يا {recipientName}
              </p>
            </div>
          </div>
        ) : selectedChoice === 'no' || selectedChoice === 'thinking' ? (
          <div className="w-full max-w-md rounded-2xl bg-[#240712]/80 border border-[#e6c67c]/25 p-7 text-center">
            <p className="font-serif-ar text-2xl text-[#f7efe2] mb-2">
              {selectedChoice === 'no'
                ? 'احترم رأيك وصراحتك دايماً'
                : 'خدي وقتك براحتك خالص'}
            </p>
            <p className="text-sm text-[#e8d9c4]/75 leading-relaxed mb-5">
              إجابتك وصلتني بصراحة، ولو حابة تكتبيلي اللي جواكي هتلاقي المربع تحت.
            </p>
            <button
              type="button"
              onClick={() => setSelectedChoice(null)}
              className="text-xs text-[#e6c67c] underline underline-offset-4 cursor-pointer"
            >
              تغيير الاختيار
            </button>
          </div>
        ) : (
          <div className="w-full flex flex-col items-center">
            <div className="flex flex-wrap items-center justify-center gap-4 min-h-[60px]">
              <button
                type="button"
                disabled={savingChoice}
                onClick={handleYes}
                className="gold-gradient-btn min-w-[132px] min-h-[50px] px-8 py-3 rounded-full text-base font-bold transition-transform active:scale-95 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-70"
              >
                {savingChoice ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <span>أكيد</span>
                )}
              </button>

              {!thinkingResigned && (
                <button
                  type="button"
                  onClick={handlePlayfulThinking}
                  className="min-w-[122px] min-h-[50px] px-7 py-3 rounded-full border border-dashed border-[#e8d9c4]/45 text-[#f0e3cf] text-base font-medium hover:border-[#e6c67c]/75 transition-transform duration-150 cursor-pointer active:scale-95"
                  style={{
                    transform: `scale(${Math.max(0.76, 1 - thinkingClicks * 0.08)})`,
                  }}
                >
                  هفكر
                </button>
              )}
            </div>

            {thinkingMessage && (
              <p className="mt-5 text-sm sm:text-base text-[#e6c67c] min-h-[24px] transition-opacity">
                {thinkingMessage}
              </p>
            )}

            {choiceError && (
              <p className="mt-4 text-xs text-rose-300">{choiceError}</p>
            )}

            {/* Honest fallback so Safaa can genuinely record No or Thinking if she wants */}
            <div className="mt-8">
              {!showHonestOption ? (
                <button
                  type="button"
                  onClick={() => setShowHonestOption(true)}
                  className="text-xs text-[#e8d9c4]/55 hover:text-[#e6c67c] underline underline-offset-4 transition-colors cursor-pointer py-1"
                >
                  عايزة تردّي بصراحة (محتاجة وقت أو لا)؟
                </button>
              ) : (
                <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
                  <button
                    type="button"
                    disabled={savingChoice}
                    onClick={() => handleHonestChoice('thinking', 'محتاجة وقت أفكر')}
                    className="px-5 py-2.5 rounded-full border border-[#e6c67c]/35 text-xs text-[#f2e5d0] hover:bg-[#3a0e1f] cursor-pointer transition-colors"
                  >
                    محتاجة وقت أفكر
                  </button>
                  <button
                    type="button"
                    disabled={savingChoice}
                    onClick={() => handleHonestChoice('no', 'لا بصراحة')}
                    className="px-5 py-2.5 rounded-full border border-rose-300/35 text-xs text-rose-200 hover:bg-rose-950/60 cursor-pointer transition-colors"
                  >
                    لا، مش هينفع
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Heartfelt Message Section at the very bottom */}
      <section className="section-isolate max-w-xl mx-auto pb-20 sm:pb-24">
        <div className="rounded-3xl bg-[#220712]/94 border border-[#e6c67c]/24 shadow-[0_10px_24px_rgba(0,0,0,0.34)] p-7 sm:p-10 text-center">
          <Heart className="w-6 h-6 text-[#e6c67c] mx-auto mb-3 opacity-90" />
          <h3 className="font-serif-ar text-3xl sm:text-4xl font-bold text-[#f8f0e2]">
            اكتبيلي اللي جواكي
          </h3>
          <p className="mt-2.5 text-sm text-[#e8d9c4]/75 leading-relaxed max-w-md mx-auto">
            أي كلمة أو إحساس نفسك تقوليهولي قبل السنة الجديدة.. هيوصلني لوحدي بكل حب.
          </p>

          {msgSent ? (
            <div className="mt-8 rounded-2xl bg-[#340d1d]/80 border border-[#e6c67c]/30 px-6 py-8">
              <div className="w-12 h-12 rounded-full bg-[#e6c67c]/18 text-[#e6c67c] flex items-center justify-center mx-auto mb-3">
                <Check className="w-6 h-6" />
              </div>
              <p className="font-serif-ar text-2xl text-[#f8f0e2] mb-1">
                رسالتك وصلتني يا {recipientName}
              </p>
              <p className="text-xs text-[#e8d9c4]/75 mb-5">
                هقرا كل كلمة فيها من قلبي.
              </p>
              <button
                type="button"
                onClick={() => setMsgSent(false)}
                className="text-xs text-[#e6c67c] hover:text-[#f5dfb0] underline underline-offset-4 cursor-pointer"
              >
                ابعتي رسالة تانية
              </button>
            </div>
          ) : (
            <form onSubmit={handleSendMessage} className="mt-7 text-right space-y-5">
              <div>
                <p className="text-xs text-[#e8d9c4]/70 mb-2.5">إحساسك دلوقتي</p>
                <div className="flex flex-wrap gap-2">
                  {moodOptions.map((option) => {
                    const active = mood === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setMood(option)}
                        className={`px-4 py-2 rounded-full text-xs font-medium transition-colors cursor-pointer min-h-[38px] ${
                          active
                            ? 'bg-[#e6c67c] text-[#220712]'
                            : 'bg-[#360e1e]/80 text-[#e8d9c4]/85 border border-[#e6c67c]/20 hover:border-[#e6c67c]/50'
                        }`}
                      >
                        {MOOD_LABELS[option]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="safaa-message" className="sr-only">
                  رسالتك
                </label>
                <textarea
                  id="safaa-message"
                  rows={5}
                  maxLength={2000}
                  value={messageBody}
                  onChange={(e) => {
                    setMessageBody(e.target.value);
                    if (msgError) setMsgError('');
                  }}
                  placeholder={`اكتبيلي كل اللي في قلبك هنا يا ${recipientName}...`}
                  className="w-full rounded-2xl bg-[#14040b]/85 border border-[#e6c67c]/25 px-4 py-3.5 text-sm sm:text-base text-[#f8f0e2] placeholder:text-[#e8d9c4]/40 focus:outline-none focus:ring-2 focus:ring-[#e6c67c]/55 focus:border-[#e6c67c]/55 resize-none leading-relaxed"
                />
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#e8d9c4]/55">
                  <span>رسالتك خاصة وتوصل لصاحب الهدية فقط</span>
                  <span className="tabular-nums">{messageBody.length} / 2000</span>
                </div>
              </div>

              {msgError && (
                <p className="text-xs text-rose-300 text-center">{msgError}</p>
              )}

              <button
                type="submit"
                disabled={sendingMsg}
                className="w-full gold-gradient-btn min-h-[48px] rounded-full text-sm font-bold flex items-center justify-center gap-2 transition-transform active:scale-[0.98] cursor-pointer disabled:opacity-70"
              >
                {sendingMsg ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>جاري الإرسال...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>ابعتي الرسالة</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
