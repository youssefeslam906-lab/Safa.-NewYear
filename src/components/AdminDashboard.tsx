import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Heart,
  ImagePlus,
  Loader2,
  LogOut,
  Mail,
  MailOpen,
  MessageSquareHeart,
  Save,
  Settings,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CHOICE_LABELS,
  clampStr,
  DEFAULT_GIFT_SETTINGS,
  DEFAULT_MEMORIES,
  formatArabicDateTime,
  isValidImageUrl,
  MOOD_LABELS,
  type ChoiceRecord,
  type ChoiceValue,
  type GiftSettings,
  type HeartMessageRecord,
  type MemoryItem,
  type MemoryThemeVariant,
  type MessageMood,
} from '../lib/defaults';
import {
  ADMIN_EMAIL,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { compressImageFile } from '../lib/imageUpload';

type AdminTab = 'overview' | 'messages' | 'settings';

interface AdminDashboardProps {
  onBackToGift: () => void;
}

const THEME_OPTIONS: { value: MemoryThemeVariant; label: string }[] = [
  { value: 'twilight', label: 'نجوم الليل' },
  { value: 'rose', label: 'وردي دافئ' },
  { value: 'gold', label: 'ذهبي لامع' },
  { value: 'crimson', label: 'نبيتي' },
  { value: 'moon', label: 'قمر هادئ' },
  { value: 'spark', label: 'بريق' },
];

export function AdminDashboard({ onBackToGift }: AdminDashboardProps) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [responses, setResponses] = useState<ChoiceRecord[]>([]);
  const [messages, setMessages] = useState<HeartMessageRecord[]>([]);
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [settingsForm, setSettingsForm] = useState<GiftSettings>(DEFAULT_GIFT_SETTINGS);
  const [letterText, setLetterText] = useState(DEFAULT_GIFT_SETTINGS.letterLines.join('\n'));
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState('');
  const [settingsError, setSettingsError] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  // Photo cards manager state
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [replacingId, setReplacingId] = useState<string | null>(null);
  const [photoStatusMsg, setPhotoStatusMsg] = useState('');
  const [photoErrorMsg, setPhotoErrorMsg] = useState('');
  const [seedingDefaults, setSeedingDefaults] = useState(false);

  const isAdminUser = Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load settings once when authenticated as admin
  useEffect(() => {
    if (!authReady || !isAdminUser) return;

    const loadSettings = async () => {
      try {
        const snap = await getDoc(doc(db, 'settings', 'gift'));
        if (snap.exists()) {
          const data = snap.data();
          const lines = Array.isArray(data.letterLines)
            ? data.letterLines.filter((l): l is string => typeof l === 'string')
            : DEFAULT_GIFT_SETTINGS.letterLines;
          const loaded: GiftSettings = {
            recipientName: String(data.recipientName ?? DEFAULT_GIFT_SETTINGS.recipientName),
            senderName: String(data.senderName ?? DEFAULT_GIFT_SETTINGS.senderName),
            countdownTargetIso: String(
              data.countdownTargetIso ?? DEFAULT_GIFT_SETTINGS.countdownTargetIso
            ),
            countdownSubtitle: String(
              data.countdownSubtitle ?? DEFAULT_GIFT_SETTINGS.countdownSubtitle
            ),
            allowEarlyOpen:
              typeof data.allowEarlyOpen === 'boolean'
                ? data.allowEarlyOpen
                : DEFAULT_GIFT_SETTINGS.allowEarlyOpen,
            envelopeHint: String(data.envelopeHint ?? DEFAULT_GIFT_SETTINGS.envelopeHint),
            letterLines: lines,
            finalQuestion: String(data.finalQuestion ?? DEFAULT_GIFT_SETTINGS.finalQuestion),
            finalSubtitle: String(data.finalSubtitle ?? DEFAULT_GIFT_SETTINGS.finalSubtitle),
            songUrl: String(data.songUrl ?? DEFAULT_GIFT_SETTINGS.songUrl),
          };
          setSettingsForm(loaded);
          setLetterText(lines.join('\n'));
        }
      } catch (error) {
        console.error('Failed to load settings:', error);
      }
    };

    void loadSettings();
  }, [authReady, isAdminUser]);

  // Live listeners for responses, messages, and memories
  useEffect(() => {
    if (!authReady || !isAdminUser) return;

    const responsesQuery = query(
      collection(db, 'responses'),
      where('choice', 'in', ['yes', 'thinking', 'no']),
      limit(100)
    );
    const unsubResponses = onSnapshot(
      responsesQuery,
      (snapshot) => {
        const list: ChoiceRecord[] = snapshot.docs.map((d) => {
          const raw = d.data();
          const ts = raw.createdAt as Timestamp | null | undefined;
          return {
            id: d.id,
            choice: (raw.choice as ChoiceValue) ?? 'thinking',
            hesitationCount: Number(raw.hesitationCount ?? 0),
            senderTag: raw.senderTag ? String(raw.senderTag) : '',
            note: raw.note ? String(raw.note) : '',
            createdAt: ts && typeof ts.toDate === 'function' ? ts.toDate() : null,
          };
        });
        list.sort(
          (a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0)
        );
        setResponses(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'responses');
      }
    );

    const messagesQuery = query(
      collection(db, 'messages'),
      where('mood', 'in', ['yes', 'thinking', 'no', 'love']),
      limit(100)
    );
    const unsubMessages = onSnapshot(
      messagesQuery,
      (snapshot) => {
        const list: HeartMessageRecord[] = snapshot.docs.map((d) => {
          const raw = d.data();
          const ts = raw.createdAt as Timestamp | null | undefined;
          return {
            id: d.id,
            body: String(raw.body ?? ''),
            mood: (raw.mood as MessageMood) ?? 'love',
            senderName: String(raw.senderName ?? 'صفا'),
            isRead: Boolean(raw.isRead),
            createdAt: ts && typeof ts.toDate === 'function' ? ts.toDate() : null,
          };
        });
        list.sort(
          (a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0)
        );
        setMessages(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'messages');
      }
    );

    const memoriesQuery = query(
      collection(db, 'memories'),
      where('order', '>=', 0),
      orderBy('order', 'asc'),
      limit(24)
    );
    const unsubMemories = onSnapshot(
      memoriesQuery,
      (snapshot) => {
        const list: MemoryItem[] = snapshot.docs.map((d) => {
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
        setMemories(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'memories');
      }
    );

    return () => {
      unsubResponses();
      unsubMessages();
      unsubMemories();
    };
  }, [authReady, isAdminUser]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      setAuthError('تعذر تسجيل الدخول بحساب جوجل، جرب مرة تانية.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const latestChoice = useMemo(() => {
    const definitive = responses.find((r) => r.choice === 'yes' || r.choice === 'no');
    return definitive ?? responses[0] ?? null;
  }, [responses]);

  const maxHesitation = useMemo(() => {
    return responses.reduce((max, r) => Math.max(max, r.hesitationCount), 0);
  }, [responses]);

  const unreadCount = useMemo(
    () => messages.filter((m) => !m.isRead).length,
    [messages]
  );

  const handleCopyShareLink = async () => {
    try {
      const shareUrl = `${window.location.origin}${window.location.pathname}`;
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleToggleRead = async (msg: HeartMessageRecord) => {
    const path = `messages/${msg.id}`;
    try {
      await updateDoc(doc(db, 'messages', msg.id), {
        isRead: !msg.isRead,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleDeleteMessage = async (msgId: string) => {
    const path = `messages/${msgId}`;
    try {
      await deleteDoc(doc(db, 'messages', msgId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const handleDeleteResponse = async (resId: string) => {
    const path = `responses/${resId}`;
    try {
      await deleteDoc(doc(db, 'responses', resId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsSavedMsg('');
    setSettingsError('');

    const parsedLines = letterText
      .split('\n')
      .map((l) => clampStr(l, 500))
      .filter((l) => l.length > 0)
      .slice(0, 12);

    if (parsedLines.length === 0) {
      setSettingsError('لازم تكتب سطر واحد على الأقل في الجواب.');
      setSavingSettings(false);
      return;
    }

    if (!isValidImageUrl(settingsForm.songUrl) && !settingsForm.songUrl.startsWith('/assets/')) {
      setSettingsError('رابط الأغنية غير صحيح.');
      setSavingSettings(false);
      return;
    }

    const payload = {
      recipientName: clampStr(settingsForm.recipientName || 'صفا', 60),
      senderName: clampStr(settingsForm.senderName || 'حبيبك', 60),
      countdownTargetIso: clampStr(
        settingsForm.countdownTargetIso || '2027-01-01T00:00:00',
        40
      ),
      countdownSubtitle: clampStr(settingsForm.countdownSubtitle, 160),
      allowEarlyOpen: Boolean(settingsForm.allowEarlyOpen),
      envelopeHint: clampStr(settingsForm.envelopeHint, 80),
      letterLines: parsedLines,
      finalQuestion: clampStr(settingsForm.finalQuestion || 'نكمّل 2027 سوا؟', 120),
      finalSubtitle: clampStr(settingsForm.finalSubtitle, 160),
      songUrl: clampStr(settingsForm.songUrl || '/assets/song.mp3', 500),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'settings', 'gift'), payload);
      setSettingsSavedMsg('تم حفظ الإعدادات وتحديث صفحة الهدية بنجاح.');
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.WRITE, 'settings/gift');
      } catch {
        setSettingsError('حصل خطأ أثناء حفظ الإعدادات.');
      }
    } finally {
      setSavingSettings(false);
    }
  };

  const handleUploadNewPhotos = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingPhotos(true);
    setPhotoStatusMsg('');
    setPhotoErrorMsg('');
    const fileArray = Array.from(files);
    let savedCount = 0;

    try {
      for (let i = 0; i < fileArray.length; i++) {
        const compressed = await compressImageFile(fileArray[i]);
        const id = `mem_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`;
        const theme = THEME_OPTIONS[(memories.length + i) % THEME_OPTIONS.length].value;
        await setDoc(doc(db, 'memories', id), {
          monthLabel: '',
          caption: '',
          imageUrl: compressed,
          themeVariant: theme,
          order: memories.length + i,
          createdAt: serverTimestamp(),
        });
        savedCount += 1;
      }
      setPhotoStatusMsg(
        savedCount === 1
          ? 'تم رفع الصورة وحفظها تلقائياً ✓'
          : `تم رفع ${savedCount} صور وحفظها تلقائياً ✓`
      );
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'حصل خطأ أثناء رفع الصورة';
      setPhotoErrorMsg(msg);
      if (msg.includes('permission')) {
        handleFirestoreError(error, OperationType.CREATE, 'memories');
      }
    } finally {
      setUploadingPhotos(false);
    }
  };

  const handleReplaceCardPhoto = async (mem: MemoryItem, file: File | null) => {
    if (!file) return;
    setReplacingId(mem.id);
    setPhotoStatusMsg('');
    setPhotoErrorMsg('');
    try {
      const compressed = await compressImageFile(file);
      await updateDoc(doc(db, 'memories', mem.id), {
        imageUrl: compressed,
        monthLabel: '',
      });
      setPhotoStatusMsg('تم تحديث الصورة وحفظها تلقائياً ✓');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'حصل خطأ أثناء تغيير الصورة';
      setPhotoErrorMsg(msg);
    } finally {
      setReplacingId(null);
    }
  };

  const handleUpdateCaption = async (mem: MemoryItem, nextCaption: string) => {
    const cleaned = clampStr(nextCaption, 200);
    if (cleaned === (mem.caption || '')) return;
    setPhotoStatusMsg('');
    setPhotoErrorMsg('');
    try {
      await updateDoc(doc(db, 'memories', mem.id), {
        caption: cleaned,
      });
      setPhotoStatusMsg('تم حفظ الوصف تلقائياً ✓');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `memories/${mem.id}`);
    }
  };

  const handleDeleteMemory = async (id: string) => {
    setPhotoStatusMsg('');
    try {
      await deleteDoc(doc(db, 'memories', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `memories/${id}`);
    }
  };

  const handleSeedDefaultMemories = async () => {
    setSeedingDefaults(true);
    setPhotoStatusMsg('');
    try {
      for (const item of DEFAULT_MEMORIES) {
        await setDoc(doc(db, 'memories', item.id), {
          monthLabel: '',
          caption: item.caption,
          imageUrl: item.imageUrl,
          themeVariant: item.themeVariant,
          order: item.order,
          createdAt: serverTimestamp(),
        });
      }
      setPhotoStatusMsg('تم تجهيز الكروت وتقدر تحط صورك عليها فوراً.');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'memories');
    } finally {
      setSeedingDefaults(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen night-sky-bg flex items-center justify-center text-[#f5ede0]">
        <Loader2 className="w-7 h-7 animate-spin text-[#e6c67c]" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen night-sky-bg flex items-center justify-center px-6 py-12 text-[#f5ede0]">
        <div className="max-w-md w-full rounded-3xl bg-[#220712]/90 border border-[#e6c67c]/25 p-8 sm:p-10 text-center shadow-2xl">
          <Heart className="w-8 h-8 text-[#e6c67c] mx-auto mb-4" />
          <h1 className="font-serif-ar text-3xl sm:text-4xl font-bold text-[#f8f0e2] mb-2">
            لوحة التحكم
          </h1>
          <p className="text-sm text-[#e8d9c4]/75 leading-relaxed mb-8">
            سجّل دخولك بحساب جوجل الخاص بك لمتابعة اختيار صفا ورسائلها وتعديل تفاصيل الهدية.
          </p>
          <button
            type="button"
            disabled={signingIn}
            onClick={handleSignIn}
            className="w-full gold-gradient-btn min-h-[48px] rounded-full text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-95 disabled:opacity-70"
          >
            {signingIn ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <span>تسجيل الدخول بحساب Google</span>
            )}
          </button>
          {authError && (
            <p className="mt-4 text-xs text-rose-300">{authError}</p>
          )}
          <button
            type="button"
            onClick={onBackToGift}
            className="mt-6 inline-flex items-center gap-1.5 text-xs text-[#e8d9c4]/65 hover:text-[#e6c67c] cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>العودة لصفحة الهدية</span>
          </button>
        </div>
      </div>
    );
  }

  if (!isAdminUser) {
    return (
      <div className="min-h-screen night-sky-bg flex items-center justify-center px-6 py-12 text-[#f5ede0]">
        <div className="max-w-md w-full rounded-3xl bg-[#220712]/90 border border-rose-300/25 p-8 text-center shadow-2xl">
          <h1 className="font-serif-ar text-3xl font-bold text-[#f8f0e2] mb-3">
            غير مصرح لك بالدخول
          </h1>
          <p className="text-sm text-[#e8d9c4]/75 leading-relaxed mb-6">
            هذه الصفحة مخصصة لصاحب الهدية فقط لحماية خصوصية رسائل صفا.
          </p>
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full min-h-[44px] rounded-full border border-[#e6c67c]/35 text-sm text-[#f5ede0] hover:bg-[#3a0d1d] cursor-pointer"
            >
              تسجيل الخروج
            </button>
            <button
              type="button"
              onClick={onBackToGift}
              className="text-xs text-[#e6c67c] underline underline-offset-4 cursor-pointer py-2"
            >
              العودة لصفحة الهدية
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen night-sky-bg text-[#f5ede0]">
      {/* Clean 3-zone top bar */}
      <header className="sticky top-0 z-30 bg-[#1a050e]/95 border-b border-[#e6c67c]/18">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-6">
          <div className="font-serif-ar text-2xl font-bold text-[#e6c67c] whitespace-nowrap shrink-0">
            لوحة التحكم
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm">
            <button
              type="button"
              onClick={() => setTab('overview')}
              className={`py-1 cursor-pointer whitespace-nowrap transition-colors ${
                tab === 'overview'
                  ? 'text-[#f8f0e2] border-b border-[#e6c67c]'
                  : 'text-[#e8d9c4]/65 hover:text-[#f8f0e2]'
              }`}
            >
              الردود والإجابات
            </button>
            <button
              type="button"
              onClick={() => setTab('messages')}
              className={`py-1 cursor-pointer whitespace-nowrap transition-colors ${
                tab === 'messages'
                  ? 'text-[#f8f0e2] border-b border-[#e6c67c]'
                  : 'text-[#e8d9c4]/65 hover:text-[#f8f0e2]'
              }`}
            >
              رسائل صفا {unreadCount > 0 ? `(${unreadCount})` : ''}
            </button>
            <button
              type="button"
              onClick={() => setTab('settings')}
              className={`py-1 cursor-pointer whitespace-nowrap transition-colors ${
                tab === 'settings'
                  ? 'text-[#f8f0e2] border-b border-[#e6c67c]'
                  : 'text-[#e8d9c4]/65 hover:text-[#f8f0e2]'
              }`}
            >
              إعدادات الهدية
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onBackToGift}
              className="gold-gradient-btn px-4 py-2 rounded-full text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              معاينة الهدية
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="تسجيل الخروج"
              title="تسجيل الخروج"
              className="w-10 h-10 rounded-full border border-[#e6c67c]/25 flex items-center justify-center text-[#e8d9c4]/80 hover:text-[#f8f0e2] hover:bg-[#3a0d1d] cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile segmented tabs */}
        <div className="flex md:hidden items-center justify-around px-3 pb-2.5 gap-2">
          {[
            { id: 'overview' as AdminTab, label: 'الردود' },
            { id: 'messages' as AdminTab, label: `الرسائل (${messages.length})` },
            { id: 'settings' as AdminTab, label: 'الإعدادات' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex-1 py-2 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                tab === item.id
                  ? 'bg-[#e6c67c] text-[#220712]'
                  : 'bg-[#2a0916]/80 text-[#e8d9c4]/80'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 sm:py-10 space-y-8">
        {/* Share bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-[#220712]/75 border border-[#e6c67c]/20 px-6 py-4">
          <div>
            <p className="text-sm font-semibold text-[#f8f0e2]">
              رابط هدية {settingsForm.recipientName} جاهز للمشاركة
            </p>
            <p className="text-xs text-[#e8d9c4]/65 mt-0.5">
              ابعت الرابط ده لصفا.. وأول ما تختار أو تكتب رسالة هتوصلك هنا فوراً.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full border border-[#e6c67c]/40 text-xs font-semibold text-[#f3e1b8] hover:bg-[#380d1e] cursor-pointer whitespace-nowrap min-h-[42px]"
          >
            {copiedLink ? (
              <>
                <Check className="w-4 h-4 text-[#e6c67c]" />
                <span>تم نسخ الرابط</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-[#e6c67c]" />
                <span>نسخ رابط الهدية</span>
              </>
            )}
          </button>
        </div>

        {/* Summary KPI Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-[#220712]/75 border border-[#e6c67c]/18 p-5">
            <p className="text-xs text-[#e8d9c4]/65">اختيار صفا</p>
            <p className="mt-2 font-serif-ar text-2xl font-bold text-[#e6c67c]">
              {latestChoice ? CHOICE_LABELS[latestChoice.choice] : 'لسه ما اختارتش'}
            </p>
          </div>
          <div className="rounded-2xl bg-[#220712]/75 border border-[#e6c67c]/18 p-5">
            <p className="text-xs text-[#e8d9c4]/65">إجمالي الرسائل</p>
            <p className="mt-2 text-3xl font-bold text-[#f8f0e2] tabular-nums">
              {messages.length}
            </p>
          </div>
          <div className="rounded-2xl bg-[#220712]/75 border border-[#e6c67c]/18 p-5">
            <p className="text-xs text-[#e8d9c4]/65">رسائل غير مقروءة</p>
            <p className="mt-2 text-3xl font-bold text-[#e6c67c] tabular-nums">
              {unreadCount}
            </p>
          </div>
          <div className="rounded-2xl bg-[#220712]/75 border border-[#e6c67c]/18 p-5">
            <p className="text-xs text-[#e8d9c4]/65">محاولات زر «هفكر»</p>
            <p className="mt-2 text-3xl font-bold text-[#f8f0e2] tabular-nums">
              {maxHesitation}
            </p>
          </div>
        </section>

        {/* Tab 1: Overview / Responses */}
        {tab === 'overview' && (
          <section className="rounded-3xl bg-[#220712]/75 border border-[#e6c67c]/18 overflow-hidden">
            <div className="px-6 py-5 border-b border-[#e6c67c]/14 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-[#e6c67c]" />
                <h2 className="font-serif-ar text-2xl font-bold text-[#f8f0e2]">
                  سجل اختيارات نكمّل سوا
                </h2>
              </div>
              <span className="text-xs text-[#e8d9c4]/60 tabular-nums">
                {responses.length} تفاعل
              </span>
            </div>

            {responses.length === 0 ? (
              <div className="px-6 py-14 text-center text-sm text-[#e8d9c4]/60">
                لسه مفيش ردود متسجلة. أول ما صفا تدوس على «أكيد» أو «هفكر» أو «لا» هيظهرلك هنا مباشرة.
              </div>
            ) : (
              <div className="divide-y divide-[#e6c67c]/10">
                {responses.map((res) => (
                  <div
                    key={res.id}
                    className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-3 flex-wrap">
                        <span
                          className={`text-sm font-bold ${
                            res.choice === 'yes'
                              ? 'text-[#e6c67c]'
                              : res.choice === 'no'
                              ? 'text-rose-300'
                              : 'text-[#f2e2c8]'
                          }`}
                        >
                          {CHOICE_LABELS[res.choice]}
                        </span>
                        <span aria-hidden="true" className="text-[#e8d9c4]/30">
                          ·
                        </span>
                        <span className="text-xs text-[#e8d9c4]/65 tabular-nums">
                          {formatArabicDateTime(res.createdAt)}
                        </span>
                        {res.hesitationCount > 0 && (
                          <>
                            <span aria-hidden="true" className="text-[#e8d9c4]/30">
                              ·
                            </span>
                            <span className="text-xs text-[#e8d9c4]/65 tabular-nums">
                              ضغطات هفكر: {res.hesitationCount}
                            </span>
                          </>
                        )}
                      </div>
                      {res.note && (
                        <p className="text-xs text-[#e8d9c4]/70">{res.note}</p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteResponse(res.id)}
                      aria-label="حذف السجل"
                      className="self-start sm:self-center p-2 rounded-lg text-[#e8d9c4]/50 hover:text-rose-300 hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Tab 2: Heartfelt Messages */}
        {tab === 'messages' && (
          <section className="space-y-4">
            <div className="flex items-center gap-2.5">
              <MessageSquareHeart className="w-5 h-5 text-[#e6c67c]" />
              <h2 className="font-serif-ar text-2xl font-bold text-[#f8f0e2]">
                الرسائل اللي كتبتها صفا من قلبها
              </h2>
            </div>

            {messages.length === 0 ? (
              <div className="rounded-3xl bg-[#220712]/75 border border-[#e6c67c]/18 px-6 py-16 text-center text-sm text-[#e8d9c4]/60">
                لسه مفيش رسائل واصلة. أول ما صفا تبعت رسالة من المربع اللي في آخر الصفحة هتوصلك هنا فوراً.
              </div>
            ) : (
              <div className="grid gap-4">
                {messages.map((msg) => (
                  <article
                    key={msg.id}
                    className={`rounded-2xl p-6 border transition-colors ${
                      msg.isRead
                        ? 'bg-[#1c0610]/70 border-[#e6c67c]/14'
                        : 'bg-[#2a0917]/88 border-[#e6c67c]/40'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                      <div className="flex items-center gap-2.5 text-xs text-[#e8d9c4]/70">
                        <span className="font-bold text-[#f8f0e2]">{msg.senderName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{MOOD_LABELS[msg.mood]}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {formatArabicDateTime(msg.createdAt)}
                        </span>
                        {!msg.isRead && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#e6c67c]">جديدة</span>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleRead(msg)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#e6c67c]/25 text-xs text-[#f3e1b8] hover:bg-[#3a0d1e] cursor-pointer"
                        >
                          {msg.isRead ? (
                            <>
                              <Mail className="w-3.5 h-3.5" />
                              <span>تحديد كغير مقروءة</span>
                            </>
                          ) : (
                            <>
                              <MailOpen className="w-3.5 h-3.5" />
                              <span>تمت القراءة</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMessage(msg.id)}
                          aria-label="حذف الرسالة"
                          className="p-2 rounded-lg text-[#e8d9c4]/55 hover:text-rose-300 hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <p className="font-serif-ar text-xl leading-[1.85] text-[#f8f0e2] whitespace-pre-wrap">
                      {msg.body}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Tab 3: Gift Settings & Memories */}
        {tab === 'settings' && (
          <div className="grid lg:grid-cols-12 gap-8">
            <form
              onSubmit={handleSaveSettings}
              className="lg:col-span-7 rounded-3xl bg-[#220712]/78 border border-[#e6c67c]/20 p-6 sm:p-8 space-y-5"
            >
              <div className="flex items-center gap-2.5 pb-2 border-b border-[#e6c67c]/14">
                <Settings className="w-5 h-5 text-[#e6c67c]" />
                <h2 className="font-serif-ar text-2xl font-bold text-[#f8f0e2]">
                  تعديل تفاصيل الهدية
                </h2>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#e8d9c4]/75 mb-1.5">
                    اسم صاحبة الهدية
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={settingsForm.recipientName}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({
                        ...prev,
                        recipientName: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl bg-[#14040b] border border-[#e6c67c]/25 px-3.5 py-2.5 text-sm text-[#f8f0e2] focus:outline-none focus:ring-2 focus:ring-[#e6c67c]/50"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#e8d9c4]/75 mb-1.5">
                    التوقيع (اسمك)
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={settingsForm.senderName}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({
                        ...prev,
                        senderName: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl bg-[#14040b] border border-[#e6c67c]/25 px-3.5 py-2.5 text-sm text-[#f8f0e2] focus:outline-none focus:ring-2 focus:ring-[#e6c67c]/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#e8d9c4]/75 mb-1.5">
                  نص الجواب (كل سطر فقرة مستقلة)
                </label>
                <textarea
                  rows={5}
                  value={letterText}
                  onChange={(e) => setLetterText(e.target.value)}
                  className="w-full rounded-xl bg-[#14040b] border border-[#e6c67c]/25 px-3.5 py-3 text-sm text-[#f8f0e2] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#e6c67c]/50"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#e8d9c4]/75 mb-1.5">
                    السؤال الأخير
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={settingsForm.finalQuestion}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({
                        ...prev,
                        finalQuestion: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl bg-[#14040b] border border-[#e6c67c]/25 px-3.5 py-2.5 text-sm text-[#f8f0e2] focus:outline-none focus:ring-2 focus:ring-[#e6c67c]/50"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#e8d9c4]/75 mb-1.5">
                    تاريخ العد التنازلي
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    maxLength={40}
                    value={settingsForm.countdownTargetIso}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({
                        ...prev,
                        countdownTargetIso: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl bg-[#14040b] border border-[#e6c67c]/25 px-3.5 py-2.5 text-sm text-[#f8f0e2] font-mono focus:outline-none focus:ring-2 focus:ring-[#e6c67c]/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#e8d9c4]/75 mb-1.5">
                  رابط الأغنية (افتراضي: الأغنية المدمجة /assets/song.mp3)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  maxLength={500}
                  value={settingsForm.songUrl}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({ ...prev, songUrl: e.target.value }))
                  }
                  className="w-full rounded-xl bg-[#14040b] border border-[#e6c67c]/25 px-3.5 py-2.5 text-sm text-[#f8f0e2] font-mono focus:outline-none focus:ring-2 focus:ring-[#e6c67c]/50"
                />
              </div>

              <label className="flex items-center gap-3 cursor-pointer select-none pt-1">
                <input
                  type="checkbox"
                  checked={settingsForm.allowEarlyOpen}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({
                      ...prev,
                      allowEarlyOpen: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 accent-[#e6c67c]"
                />
                <span className="text-sm text-[#e8d9c4]/85">
                  السماح بفتح الهدية قبل ليلة 31 ديسمبر للتجربة
                </span>
              </label>

              {settingsError && (
                <p className="text-xs text-rose-300">{settingsError}</p>
              )}
              {settingsSavedMsg && (
                <p className="text-xs text-[#e6c67c]">{settingsSavedMsg}</p>
              )}

              <button
                type="submit"
                disabled={savingSettings}
                className="w-full sm:w-auto gold-gradient-btn px-8 py-3 rounded-full text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
              >
                {savingSettings ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>حفظ التعديلات</span>
              </button>
            </form>

            {/* Instant Photo Cards Manager */}
            <div className="lg:col-span-5 rounded-3xl bg-[#220712]/90 border border-[#e6c67c]/20 p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#e6c67c]/14">
                <h2 className="font-serif-ar text-2xl font-bold text-[#f8f0e2]">
                  صور الكروت
                </h2>
                {memories.length === 0 && (
                  <button
                    type="button"
                    disabled={seedingDefaults}
                    onClick={handleSeedDefaultMemories}
                    className="text-xs text-[#e6c67c] underline underline-offset-4 cursor-pointer"
                  >
                    {seedingDefaults ? 'جاري التجهيز...' : 'إضافة كروت جاهزة'}
                  </button>
                )}
              </div>

              {/* Direct multi-photo upload — auto-saves immediately */}
              <label className="w-full rounded-2xl border border-dashed border-[#e6c67c]/45 bg-[#14040b]/70 hover:bg-[#2a0917] px-4 py-6 flex flex-col items-center justify-center gap-2 text-center cursor-pointer transition-colors">
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={uploadingPhotos}
                  className="hidden"
                  onChange={(e) => {
                    void handleUploadNewPhotos(e.target.files);
                    e.currentTarget.value = '';
                  }}
                />
                {uploadingPhotos ? (
                  <>
                    <Loader2 className="w-6 h-6 text-[#e6c67c] animate-spin" />
                    <span className="text-sm font-semibold text-[#f3e1b8]">
                      جاري رفع الصور وحفظها...
                    </span>
                  </>
                ) : (
                  <>
                    <ImagePlus className="w-6 h-6 text-[#e6c67c]" />
                    <span className="text-sm font-bold text-[#f8f0e2]">
                      اختار صور من جهازك
                    </span>
                    <span className="text-xs text-[#e8d9c4]/60">
                      تقدر تختار أكتر من صورة مرة واحدة وهتتسيف فوراً
                    </span>
                  </>
                )}
              </label>

              {photoStatusMsg && (
                <p className="text-xs text-[#e6c67c] text-center font-medium">
                  {photoStatusMsg}
                </p>
              )}
              {photoErrorMsg && (
                <p className="text-xs text-rose-300 text-center">{photoErrorMsg}</p>
              )}

              {/* Live cards list with thumbnail, replace photo, caption auto-save, and delete */}
              <div className="space-y-3 max-h-[460px] overflow-y-auto pl-1">
                {memories.length === 0 ? (
                  <p className="text-xs text-center text-[#e8d9c4]/55 py-6">
                    لسه مفيش صور مرفوعة. دوس فوق واختار صوركم وهتتسيف وتظهر في صفحة الهدية فوراً.
                  </p>
                ) : (
                  memories.map((mem, idx) => (
                    <div
                      key={mem.id}
                      className="flex items-center gap-3 rounded-2xl bg-[#14040b]/80 border border-[#e6c67c]/16 p-3"
                    >
                      {/* Thumbnail */}
                      <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#2b0b18] shrink-0 flex items-center justify-center border border-[#e6c67c]/15">
                        {mem.imageUrl ? (
                          <img
                            src={mem.imageUrl}
                            alt={mem.caption || `صورة ${idx + 1}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-[11px] text-[#e8d9c4]/50 tabular-nums">
                            #{idx + 1}
                          </span>
                        )}
                      </div>

                      {/* Caption & replace control */}
                      <div className="flex-1 min-w-0 space-y-2">
                        <input
                          type="text"
                          defaultValue={mem.caption}
                          maxLength={200}
                          onBlur={(e) => void handleUpdateCaption(mem, e.target.value)}
                          placeholder="اكتب جملة قصيرة على الكارت (اختياري)"
                          className="w-full rounded-lg bg-[#220712] border border-[#e6c67c]/20 px-2.5 py-1.5 text-xs text-[#f8f0e2] placeholder:text-[#e8d9c4]/40 focus:outline-none focus:border-[#e6c67c]/60"
                        />

                        <div className="flex items-center gap-2">
                          <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#2f0b19] border border-[#e6c67c]/25 text-[11px] text-[#f3e1b8] hover:bg-[#3f1022] cursor-pointer">
                            <input
                              type="file"
                              accept="image/*"
                              disabled={replacingId === mem.id}
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0] ?? null;
                                void handleReplaceCardPhoto(mem, file);
                                e.currentTarget.value = '';
                              }}
                            />
                            {replacingId === mem.id ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Upload className="w-3 h-3 text-[#e6c67c]" />
                            )}
                            <span>{mem.imageUrl ? 'تغيير الصورة' : 'رفع صورة'}</span>
                          </label>

                          <button
                            type="button"
                            onClick={() => handleDeleteMemory(mem.id)}
                            aria-label="حذف الكارت"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] text-rose-300/80 hover:bg-rose-950/40 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>حذف</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
