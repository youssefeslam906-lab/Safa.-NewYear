import { Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface AudioControllerProps {
  songUrl: string;
}

export function AudioController({ songUrl }: AudioControllerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [userMuted, setUserMuted] = useState(false);
  const unlockedRef = useRef(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.volume = 0.72;

    const tryPlay = async () => {
      if (userMuted) return;
      try {
        await audio.play();
        setIsPlaying(true);
        unlockedRef.current = true;
      } catch {
        setIsPlaying(false);
      }
    };

    void tryPlay();

    const unlockOnGesture = () => {
      if (unlockedRef.current || userMuted) return;
      void tryPlay();
    };

    window.addEventListener('pointerdown', unlockOnGesture, { passive: true });
    window.addEventListener('keydown', unlockOnGesture, { passive: true });
    window.addEventListener('touchstart', unlockOnGesture, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
      window.removeEventListener('touchstart', unlockOnGesture);
    };
  }, [songUrl, userMuted]);

  const toggleAudio = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      setUserMuted(true);
    } else {
      setUserMuted(false);
      try {
        await audio.play();
        setIsPlaying(true);
        unlockedRef.current = true;
      } catch {
        setIsPlaying(false);
      }
    }
  };

  return (
    <>
      <audio
        ref={audioRef}
        src={songUrl || '/assets/song.mp3'}
        loop
        preload="auto"
        playsInline
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />
      <button
        type="button"
        onClick={toggleAudio}
        aria-label={isPlaying ? 'كتم الأغنية' : 'تشغيل الأغنية'}
        title={isPlaying ? 'كتم الأغنية' : 'تشغيل الأغنية'}
        className="fixed bottom-4 left-4 z-40 flex items-center gap-2 min-h-[44px] px-4 rounded-full bg-[#240812]/92 border border-[#d8b468]/35 text-[#f3e1b8] text-xs font-medium shadow-md hover:bg-[#330b1a] transition-colors cursor-pointer whitespace-nowrap"
      >
        {isPlaying ? (
          <>
            <Volume2 className="w-4 h-4 text-[#e6c67c]" />
            <span>الأغنية شغالة</span>
          </>
        ) : (
          <>
            <VolumeX className="w-4 h-4 text-[#e6c67c]/80" />
            <span>تشغيل الأغنية</span>
          </>
        )}
      </button>
    </>
  );
}
