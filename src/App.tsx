import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { BikeRunnerGame } from './components/BikeRunnerGame';
import { BrickBreakerGame } from './components/BrickBreakerGame';
import { CarRacerGame } from './components/CarRacerGame';
import { CloudAccountButton } from './components/CloudAccountButton';
import { JungleRunnerGame } from './components/JungleRunnerGame';
import { LoadingScreen } from './components/LoadingScreen';
import { MathSprintGame } from './components/MathSprintGame';
import { MemoryMatchGame } from './components/MemoryMatchGame';
import { MeteorArcadeGame } from './components/MeteorArcadeGame';
import { PatternTrainGame } from './components/PatternTrainGame';
import { PlayHub } from './components/PlayHub';
import { RhymeGarden } from './components/RhymeGarden';
import { SpellBlocksGame } from './components/SpellBlocksGame';
import { StarCatcherGame } from './components/StarCatcherGame';
import { StickerAlbum } from './components/StickerAlbum';
import { BuddyIcon, StarIcon } from './components/StoryIcons';
import { TriviaQuestGame } from './components/TriviaQuestGame';
import { VolumePopover } from './components/VolumePopover';
import { WelcomePopup } from './components/WelcomePopup';
import { auth, googleProvider } from './firebase';
import { ActivityFilter, AgeLevel, AppPhase, BuddyId, PlayerProgress, ScreenRoute } from './types';
import { calculateArcadeStars, calculateBikeStars } from './utils/arcadeLogic';
import { playAudio, StoryVoiceId } from './utils/audio';
import { getProgressFingerprint, loadCloudProgress, mergeProgress, saveCloudProgress } from './utils/cloudSync';
import { calculateGameStars } from './utils/extraGamesLogic';
import { computeUnlockedStickers, loadProgress, saveProgress } from './utils/gameLogic';

function shouldAutostart(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

const CANVAS_ROUTES = new Set<ScreenRoute>([
  'star-catcher',
  'bike-runner',
  'jungle-runner',
  'car-racer',
  'meteor-arcade',
  'brick-breaker',
]);

export default function App() {
  const [phase, setPhase] = useState<AppPhase>(() => (shouldAutostart() ? 'playing' : 'loading'));
  const [route, setRoute] = useState<ScreenRoute>('hub');
  const [filter, setFilter] = useState<ActivityFilter>('all');
  const [isMuted, setIsMuted] = useState(() => playAudio.isMuted());
  const [volume, setVolume] = useState(() => playAudio.getVolume());
  const [voice, setVoice] = useState<StoryVoiceId>(() => playAudio.getVoice());
  const [showProfilePopup, setShowProfilePopup] = useState(false);
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [syncState, setSyncState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);

  const cloudDocExistsRef = useRef(false);
  const lastSyncedFingerprintRef = useRef<string | null>(null);
  const hydratedUidRef = useRef<string | null>(null);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  useEffect(() => {
    if (CANVAS_ROUTES.has(route) && phase === 'playing') return;
    document.body.dataset.state = phase;
  }, [phase, route]);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  // Subscribe to Firebase Auth readiness and hydrate cloud profile on sign-in
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        cloudDocExistsRef.current = false;
        lastSyncedFingerprintRef.current = null;
        hydratedUidRef.current = null;
        setSyncState('idle');
        setSyncError(null);
        return;
      }

      if (hydratedUidRef.current === nextUser.uid) return;
      hydratedUidRef.current = nextUser.uid;
      setSyncState('saving');
      setSyncError(null);

      try {
        const cloud = await loadCloudProgress(nextUser.uid);
        const currentLocal = progressRef.current;
        if (cloud) {
          cloudDocExistsRef.current = true;
          const merged = mergeProgress(currentLocal, cloud);
          const cloudFp = getProgressFingerprint(cloud);
          const mergedFp = getProgressFingerprint(merged);
          setProgress(merged);
          if (mergedFp !== cloudFp) {
            await saveCloudProgress(nextUser.uid, merged, true);
          }
          lastSyncedFingerprintRef.current = mergedFp;
        } else {
          cloudDocExistsRef.current = false;
          await saveCloudProgress(nextUser.uid, currentLocal, false);
          cloudDocExistsRef.current = true;
          lastSyncedFingerprintRef.current = getProgressFingerprint(currentLocal);
        }
        setSyncState('saved');
      } catch (err) {
        console.error('Cloud hydration failed:', err);
        setSyncState('error');
        setSyncError('Cloud sync paused — local progress is safe.');
      }
    });
    return unsubscribe;
  }, []);

  // Debounced cloud save (skips no-op writes and never runs while signed out)
  useEffect(() => {
    if (!authReady || !user || hydratedUidRef.current !== user.uid) return;
    const fp = getProgressFingerprint(progress);
    if (fp === lastSyncedFingerprintRef.current) return;

    const timer = window.setTimeout(async () => {
      setSyncState('saving');
      setSyncError(null);
      try {
        await saveCloudProgress(user.uid, progress, cloudDocExistsRef.current);
        cloudDocExistsRef.current = true;
        lastSyncedFingerprintRef.current = fp;
        setSyncState('saved');
      } catch (err) {
        console.error('Cloud save failed:', err);
        setSyncState('error');
        setSyncError('Could not save right now. Will retry on next change.');
      }
    }, 1500);

    return () => window.clearTimeout(timer);
  }, [authReady, user, progress]);

  const handleGoogleSignIn = useCallback(async () => {
    setSyncError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      playAudio.playSuccess();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled.';
      setSyncError(msg.includes('popup-closed') ? 'Sign-in popup was closed.' : 'Could not sign in with Google.');
    }
  }, []);

  const handleGoogleSignOut = useCallback(async () => {
    await signOut(auth);
    playAudio.playTap();
  }, []);

  const handleSyncNow = useCallback(async () => {
    if (!user) return;
    setSyncState('saving');
    setSyncError(null);
    try {
      const current = progressRef.current;
      await saveCloudProgress(user.uid, current, cloudDocExistsRef.current);
      cloudDocExistsRef.current = true;
      lastSyncedFingerprintRef.current = getProgressFingerprint(current);
      setSyncState('saved');
      playAudio.playSuccess();
    } catch (err) {
      console.error('Manual cloud sync failed:', err);
      setSyncState('error');
      setSyncError('Could not reach cloud save right now.');
    }
  }, [user]);

  const applyProgressUpdate = useCallback((updater: (prev: PlayerProgress) => PlayerProgress) => {
    setProgress((prev) => {
      const next = updater(prev);
      const unlockedStickers = computeUnlockedStickers(next);
      return { ...next, unlockedStickers };
    });
  }, []);

  const handleLoadingDone = useCallback(() => {
    setPhase('welcome');
  }, []);

  const handleWelcomeStart = useCallback(
    (profile: { childName: string; buddy: BuddyId; level: AgeLevel }) => {
      playAudio.playSuccess();
      applyProgressUpdate((prev) => ({
        ...prev,
        childName: profile.childName,
        buddy: profile.buddy,
        level: profile.level,
      }));
      setShowProfilePopup(false);
      setPhase('playing');
    },
    [applyProgressUpdate]
  );

  const handleToggleMute = useCallback(() => {
    const muted = playAudio.toggleMuted();
    setIsMuted(muted);
    setVolume(playAudio.getVolume());
  }, []);

  const handleVolumeChange = useCallback((nextVolume: number) => {
    const saved = playAudio.setVolume(nextVolume);
    setVolume(saved);
    setIsMuted(playAudio.isMuted());
  }, []);

  const handleVoiceChange = useCallback((nextVoice: StoryVoiceId) => {
    playAudio.setVoice(nextVoice);
    setVoice(nextVoice);
  }, []);

  const handleCompletePoem = useCallback(
    (poemId: string) => {
      applyProgressUpdate((prev) => {
        const alreadyDone = prev.poemsCompleted.includes(poemId);
        return {
          ...prev,
          stars: prev.stars + (alreadyDone ? 0 : 1),
          poemsCompleted: alreadyDone ? prev.poemsCompleted : [...prev.poemsCompleted, poemId],
        };
      });
    },
    [applyProgressUpdate]
  );

  const handleWordSpelled = useCallback(() => {
    applyProgressUpdate((prev) => ({
      ...prev,
      stars: prev.stars + 1,
      wordsSpelled: prev.wordsSpelled + 1,
    }));
  }, [applyProgressUpdate]);

  const handlePatternSolved = useCallback(() => {
    applyProgressUpdate((prev) => ({
      ...prev,
      stars: prev.stars + 1,
      patternsSolved: prev.patternsSolved + 1,
    }));
  }, [applyProgressUpdate]);

  const handleTriviaSolved = useCallback(() => {
    applyProgressUpdate((prev) => ({
      ...prev,
      stars: prev.stars + 1,
      triviaSolved: prev.triviaSolved + 1,
    }));
  }, [applyProgressUpdate]);

  const handleStarCatcherFinish = useCallback(
    (score: number) => {
      const bonusStars = score >= 20 ? Math.min(3, Math.floor(score / 20)) : 0;
      applyProgressUpdate((prev) => ({
        ...prev,
        stars: prev.stars + bonusStars,
        starCatcherBest: Math.max(prev.starCatcherBest, score),
      }));
    },
    [applyProgressUpdate]
  );

  const handleBikeRunnerFinish = useCallback(
    (score: number) => {
      const bonusStars = calculateBikeStars(score);
      applyProgressUpdate((prev) => ({
        ...prev,
        stars: prev.stars + bonusStars,
        bikeRunnerBest: Math.max(prev.bikeRunnerBest, score),
      }));
    },
    [applyProgressUpdate]
  );

  const handleMeteorFinish = useCallback(
    (score: number) => {
      const bonusStars = calculateArcadeStars(score);
      applyProgressUpdate((prev) => ({
        ...prev,
        stars: prev.stars + bonusStars,
        meteorArcadeBest: Math.max(prev.meteorArcadeBest, score),
      }));
    },
    [applyProgressUpdate]
  );

  const handleBrickFinish = useCallback(
    (score: number) => {
      const bonusStars = calculateArcadeStars(score);
      applyProgressUpdate((prev) => ({
        ...prev,
        stars: prev.stars + bonusStars,
        brickBreakerBest: Math.max(prev.brickBreakerBest, score),
      }));
    },
    [applyProgressUpdate]
  );

  const handleJungleFinish = useCallback(
    (score: number) => {
      const bonusStars = calculateGameStars(score, 40);
      applyProgressUpdate((prev) => ({
        ...prev,
        stars: prev.stars + bonusStars,
        jungleRunnerBest: Math.max(prev.jungleRunnerBest, score),
      }));
    },
    [applyProgressUpdate]
  );

  const handleCarFinish = useCallback(
    (score: number) => {
      const bonusStars = calculateGameStars(score, 50);
      applyProgressUpdate((prev) => ({
        ...prev,
        stars: prev.stars + bonusStars,
        carRacerBest: Math.max(prev.carRacerBest, score),
      }));
    },
    [applyProgressUpdate]
  );

  const handleMathSprintFinish = useCallback(
    (score: number) => {
      const bonusStars = calculateGameStars(score, 30);
      applyProgressUpdate((prev) => ({
        ...prev,
        stars: prev.stars + bonusStars,
        mathSprintBest: Math.max(prev.mathSprintBest, score),
      }));
    },
    [applyProgressUpdate]
  );

  const handleMemoryWin = useCallback(() => {
    applyProgressUpdate((prev) => ({
      ...prev,
      stars: prev.stars + 2,
      memoryMatchesWon: prev.memoryMatchesWon + 1,
    }));
  }, [applyProgressUpdate]);

  const openRoute = useCallback((next: ScreenRoute) => {
    playAudio.stopSpeaking();
    playAudio.playTap();
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  if (phase === 'loading') {
    return <LoadingScreen onComplete={handleLoadingDone} />;
  }

  const navItems: { id: ScreenRoute; label: string }[] = [
    { id: 'hub', label: 'Garden' },
    { id: 'bike-runner', label: 'Bike' },
    { id: 'meteor-arcade', label: 'Arcade' },
    { id: 'trivia-quest', label: 'Quiz' },
    { id: 'stickers', label: 'Stickers' },
  ];

  return (
    <div className="min-h-screen bg-[#FAF7F0] text-[#1E293B] flex flex-col">
      {/* Clean 3-zone top bar */}
      <header className="sticky top-0 z-30 bg-[#FAF7F0]/95 border-b border-[#E5DCCB]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <button
            type="button"
            onClick={() => openRoute('hub')}
            className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#1E293B] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Play with <span className="text-[#15803D]">Shivam</span>
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-bold text-[#526072]" aria-label="Main navigation">
            {navItems.map((item) => {
              const active =
                route === item.id ||
                (item.id === 'bike-runner' && (route === 'jungle-runner' || route === 'car-racer')) ||
                (item.id === 'meteor-arcade' && (route === 'brick-breaker' || route === 'star-catcher')) ||
                (item.id === 'trivia-quest' && (route === 'spell-blocks' || route === 'pattern-train' || route === 'math-sprint' || route === 'memory-match'));
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openRoute(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    active
                      ? 'text-[#1E293B] border-[#15803D]'
                      : 'border-transparent hover:text-[#1E293B]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <div className="flex items-center gap-1.5 text-sm font-bold text-[#1E293B] tabular-nums" aria-label={`${progress.stars} stars earned`}>
              <StarIcon className="w-5 h-5" />
              <span data-testid="total-stars">{progress.stars}</span>
            </div>
            <VolumePopover
              volume={volume}
              isMuted={isMuted}
              voice={voice}
              onVolumeChange={handleVolumeChange}
              onToggleMute={handleToggleMute}
              onVoiceChange={handleVoiceChange}
            />
            <CloudAccountButton
              user={user}
              authReady={authReady}
              syncState={syncState}
              errorMessage={syncError}
              onSignIn={handleGoogleSignIn}
              onSignOut={handleGoogleSignOut}
              onSyncNow={handleSyncNow}
            />
            <button
              type="button"
              onClick={() => {
                playAudio.playTap();
                setShowProfilePopup(true);
              }}
              aria-label={`Change player profile for ${progress.childName}`}
              className="w-10 h-10 rounded-xl bg-[#FEF3C7] border-2 border-[#FDE68A] flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
            >
              <BuddyIcon id={progress.buddy} className="w-7 h-7" />
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <div className="flex-1">
        {route === 'hub' && (
          <PlayHub
            progress={progress}
            filter={filter}
            onSelectFilter={setFilter}
            onOpenRoute={openRoute}
          />
        )}
        {route === 'poems' && (
          <RhymeGarden
            level={progress.level}
            completedIds={progress.poemsCompleted}
            volume={volume}
            isMuted={isMuted}
            onVolumeChange={handleVolumeChange}
            onBack={() => openRoute('hub')}
            onCompletePoem={handleCompletePoem}
          />
        )}
        {route === 'bike-runner' && (
          <BikeRunnerGame
            bestScore={progress.bikeRunnerBest}
            onBack={() => openRoute('hub')}
            onFinishRun={handleBikeRunnerFinish}
          />
        )}
        {route === 'jungle-runner' && (
          <JungleRunnerGame
            bestScore={progress.jungleRunnerBest}
            onBack={() => openRoute('hub')}
            onFinishRun={handleJungleFinish}
          />
        )}
        {route === 'car-racer' && (
          <CarRacerGame
            bestScore={progress.carRacerBest}
            onBack={() => openRoute('hub')}
            onFinishRun={handleCarFinish}
          />
        )}
        {route === 'meteor-arcade' && (
          <MeteorArcadeGame
            bestScore={progress.meteorArcadeBest}
            onBack={() => openRoute('hub')}
            onFinishRun={handleMeteorFinish}
          />
        )}
        {route === 'brick-breaker' && (
          <BrickBreakerGame
            bestScore={progress.brickBreakerBest}
            onBack={() => openRoute('hub')}
            onFinishRun={handleBrickFinish}
          />
        )}
        {route === 'math-sprint' && (
          <MathSprintGame
            level={progress.level}
            bestScore={progress.mathSprintBest}
            onBack={() => openRoute('hub')}
            onFinishRun={handleMathSprintFinish}
          />
        )}
        {route === 'memory-match' && (
          <MemoryMatchGame
            level={progress.level}
            wins={progress.memoryMatchesWon}
            onBack={() => openRoute('hub')}
            onWin={handleMemoryWin}
          />
        )}
        {route === 'trivia-quest' && (
          <TriviaQuestGame
            level={progress.level}
            totalSolved={progress.triviaSolved}
            onBack={() => openRoute('hub')}
            onSolved={handleTriviaSolved}
          />
        )}
        {route === 'star-catcher' && (
          <StarCatcherGame
            level={progress.level}
            bestScore={progress.starCatcherBest}
            isMuted={isMuted}
            onToggleMute={handleToggleMute}
            onBack={() => openRoute('hub')}
            onFinishRun={handleStarCatcherFinish}
          />
        )}
        {route === 'spell-blocks' && (
          <SpellBlocksGame
            level={progress.level}
            totalSpelled={progress.wordsSpelled}
            onBack={() => openRoute('hub')}
            onWordSpelled={handleWordSpelled}
          />
        )}
        {route === 'pattern-train' && (
          <PatternTrainGame
            level={progress.level}
            totalSolved={progress.patternsSolved}
            onBack={() => openRoute('hub')}
            onSolved={handlePatternSolved}
          />
        )}
        {route === 'stickers' && (
          <StickerAlbum progress={progress} onBack={() => openRoute('hub')} />
        )}
      </div>

      {/* Quiet footer */}
      <footer className="border-t border-[#E5DCCB] py-5 text-center text-xs font-semibold text-[#526072]">
        Play with Shivam · Ages 3–16 · {user ? 'Cloud progress synced with your Google account' : 'Sign in anytime to sync stars & high scores across devices'}
      </footer>

      {(phase === 'welcome' || showProfilePopup) && (
        <WelcomePopup
          initialName={progress.childName}
          initialBuddy={progress.buddy}
          initialLevel={progress.level}
          stars={progress.stars}
          isReturning={progress.stars > 0 || showProfilePopup}
          onStart={handleWelcomeStart}
        />
      )}
    </div>
  );
}
