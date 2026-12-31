import { useState } from 'react';
import { Award, Bike, BookOpen, Gamepad2, Music, Sparkles } from 'lucide-react';
import { AGE_LEVELS, ASSETS, POEMS, STICKERS } from '../data/content';
import { ActivityFilter, PlayerProgress, ScreenRoute } from '../types';
import { PatternTrainCardArt, StarIcon, TriviaQuestCardArt } from './StoryIcons';

interface PlayHubProps {
  progress: PlayerProgress;
  filter: ActivityFilter;
  onSelectFilter: (filter: ActivityFilter) => void;
  onOpenRoute: (route: ScreenRoute) => void;
}

interface ActivityCardDef {
  id: Exclude<ScreenRoute, 'hub' | 'stickers'>;
  title: string;
  category: Exclude<ActivityFilter, 'all'>;
  meta: string;
  description: string;
  cta: string;
  accentBg: string;
  ctaClass: string;
  statText: string;
  image?: string;
}

export function PlayHub({ progress, filter, onSelectFilter, onOpenRoute }: PlayHubProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [failedCards, setFailedCards] = useState<Record<string, boolean>>({});

  const activeLevelInfo = AGE_LEVELS.find((l) => l.id === progress.level) ?? AGE_LEVELS[0];

  const activities: ActivityCardDef[] = [
    {
      id: 'bike-runner',
      title: 'Turbo Bike Runner',
      category: 'arcade',
      meta: 'Bike Game · Ages 3–16',
      description: 'Jump cones, ride stunt ramps, duck overhead signs, and charge Turbo Boost!',
      cta: 'Start Ride',
      accentBg: 'bg-[#E0F2FE]',
      ctaClass: 'bg-[#0284C7] hover:bg-[#0369A1] btn-tactile-sky',
      statText: `Best score: ${progress.bikeRunnerBest}`,
      image: ASSETS.cardBikeRunner,
    },
    {
      id: 'meteor-arcade',
      title: 'Meteor Blaster',
      category: 'arcade',
      meta: 'Space Arcade · Ages 5–16',
      description: 'Steer your rocket through meteor waves, blast armored rocks, and grab 3× Blasters.',
      cta: 'Play Arcade',
      accentBg: 'bg-[#0F172A]',
      ctaClass: 'bg-[#E11D48] hover:bg-[#BE123C]',
      statText: `Best score: ${progress.meteorArcadeBest}`,
      image: ASSETS.cardMeteorArcade,
    },
    {
      id: 'brick-breaker',
      title: 'Brick Breaker Blitz',
      category: 'arcade',
      meta: 'Classic Arcade · Ages 5–16',
      description: 'Bounce the golden comet off your paddle, smash colorful walls, and clear stages.',
      cta: 'Break Bricks',
      accentBg: 'bg-[#ECFDF3]',
      ctaClass: 'bg-[#15803D] hover:bg-[#166534] btn-tactile-green',
      statText: `Best score: ${progress.brickBreakerBest}`,
      image: ASSETS.cardBrickBreaker,
    },
    {
      id: 'trivia-quest',
      title: 'Brain & Trivia Quest',
      category: 'learn',
      meta: 'Quiz & Riddles · Ages 3–16',
      description: 'Level-smart challenges in Science, Space, Coding, Math, Geography, and Riddles.',
      cta: 'Start Quiz',
      accentBg: 'bg-[#FEF3C7]',
      ctaClass: 'bg-[#D97706] hover:bg-[#B45309] btn-tactile-amber',
      statText: `${progress.triviaSolved} solved`,
    },
    {
      id: 'poems',
      title: 'Rhyme Garden',
      category: 'poems',
      meta: 'Poems · Natural Voice',
      description: 'Listen to English, Hindi-English & teen inspiration poems with a fun quiz.',
      cta: 'Open Poems',
      accentBg: 'bg-[#FEF3C7]',
      ctaClass: 'bg-[#D97706] hover:bg-[#B45309] btn-tactile-amber',
      statText: `${progress.poemsCompleted.length}/${POEMS.length} poems done`,
      image: ASSETS.cardRhymeGarden,
    },
    {
      id: 'star-catcher',
      title: 'Star Catcher',
      category: 'arcade',
      meta: 'Counting Game · Ages 3–12',
      description: 'Catch the right numbered stars in your woven basket and dodge sleepy clouds.',
      cta: 'Play Game',
      accentBg: 'bg-[#E0F2FE]',
      ctaClass: 'bg-[#0284C7] hover:bg-[#0369A1] btn-tactile-sky',
      statText: `Best score: ${progress.starCatcherBest}`,
      image: ASSETS.cardStarCatcher,
    },
    {
      id: 'spell-blocks',
      title: 'ABC Spell Blocks',
      category: 'learn',
      meta: 'Phonics · Word Builder',
      description: 'Listen to the word clue and snap wooden letter blocks into the right order.',
      cta: 'Build Words',
      accentBg: 'bg-[#FFE4E6]',
      ctaClass: 'bg-[#E11D48] hover:bg-[#BE123C]',
      statText: `${progress.wordsSpelled} words spelled`,
      image: ASSETS.cardSpellBlocks,
    },
    {
      id: 'jungle-runner',
      title: 'Jungle Dash',
      category: 'arcade',
      meta: 'Running Game · Ages 3–16',
      description: 'Sprint the forest trail, jump logs, bounce off mushrooms, and slide under branches!',
      cta: 'Run Trail',
      accentBg: 'bg-[#ECFDF3]',
      ctaClass: 'bg-[#15803D] hover:bg-[#166534] btn-tactile-green',
      statText: `Best score: ${progress.jungleRunnerBest}`,
      image: ASSETS.cardJungleRunner,
    },
    {
      id: 'car-racer',
      title: 'Highway Turbo',
      category: 'arcade',
      meta: 'Car Game · Ages 4–16',
      description: 'Switch lanes past sedans, taxis, and trucks, grab gold coins, and fire Nitro boost!',
      cta: 'Drive Car',
      accentBg: 'bg-[#FFE4E6]',
      ctaClass: 'bg-[#E11D48] hover:bg-[#BE123C]',
      statText: `Best score: ${progress.carRacerBest}`,
      image: ASSETS.cardCarRacer,
    },
    {
      id: 'math-sprint',
      title: 'Math Sprint',
      category: 'learn',
      meta: 'Math Game · Ages 3–16',
      description: 'Race the clock or practice calmly — from sums and times tables to algebra & %!',
      cta: 'Play Math',
      accentBg: 'bg-[#E0F2FE]',
      ctaClass: 'bg-[#0284C7] hover:bg-[#0369A1] btn-tactile-sky',
      statText: `Best score: ${progress.mathSprintBest}`,
      image: ASSETS.cardMathSprint,
    },
    {
      id: 'memory-match',
      title: 'Memory Match',
      category: 'learn',
      meta: 'Brain Game · Ages 3–16',
      description: 'Flip and pair animals, math equations, and science symbols across three themes.',
      cta: 'Match Cards',
      accentBg: 'bg-[#FEF3C7]',
      ctaClass: 'bg-[#D97706] hover:bg-[#B45309] btn-tactile-amber',
      statText: `${progress.memoryMatchesWon} boards won`,
      image: ASSETS.cardMemoryMatch,
    },
    {
      id: 'pattern-train',
      title: 'Color & Pattern Train',
      category: 'learn',
      meta: 'Shapes · Visual Math',
      description: 'Pick the missing colorful train car and solve friendly fruit counting puzzles.',
      cta: 'Ride Train',
      accentBg: 'bg-[#ECFDF3]',
      ctaClass: 'bg-[#15803D] hover:bg-[#166534] btn-tactile-green',
      statText: `${progress.patternsSolved} puzzles solved`,
    },
  ];

  const visibleActivities =
    filter === 'all' ? activities : activities.filter((a) => a.category === filter);

  const filterButtons: { id: ActivityFilter; label: string }[] = [
    { id: 'all', label: `All (${activities.length})` },
    { id: 'arcade', label: 'Action & Arcade' },
    { id: 'poems', label: 'Poems' },
    { id: 'learn', label: 'Learn & Fun' },
  ];

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
      {/* Storybook Hero Stage */}
      <section className="relative rounded-3xl border-2 border-[#E5DCCB] overflow-hidden bg-[#FAF7F0] shadow-sm min-h-[248px] sm:min-h-[272px] grid md:grid-cols-12 items-stretch">
        {!heroImgFailed && (
          <img
            src={ASSETS.heroPlayground}
            alt="Sunny storybook learning garden with wooden train and reading treehouse"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="hidden md:block absolute inset-0 w-full h-full object-cover object-right pointer-events-none"
          />
        )}
        <div className="relative z-10 md:col-span-7 p-6 sm:p-8 flex flex-col justify-center bg-gradient-to-r from-[#FAF7F0] via-[#FAF7F0]/95 to-transparent">
          <div className="text-sm font-bold text-[#15803D]">
            {activeLevelInfo.label} · {activeLevelInfo.ages}
          </div>
          <h1 className="mt-1.5 font-display text-4xl sm:text-5xl font-bold text-[#1E293B] tracking-tight leading-[1.08] text-balance">
            Hi, {progress.childName}!
          </h1>
          <p className="mt-3 max-w-md text-base sm:text-lg font-semibold text-[#526072] leading-relaxed">
            Run the jungle trail, race cars &amp; bikes, blast meteors, play math &amp; memory games, or hear warm poems.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenRoute('bike-runner')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#0284C7] hover:bg-[#0369A1] text-white font-display text-base sm:text-lg font-semibold btn-tactile btn-tactile-sky cursor-pointer whitespace-nowrap"
            >
              <Bike className="w-5 h-5" />
              Play Bike Runner
            </button>
            <button
              type="button"
              onClick={() => onOpenRoute('poems')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#15803D] hover:bg-[#166534] text-white font-display text-base sm:text-lg font-semibold btn-tactile btn-tactile-green cursor-pointer whitespace-nowrap"
            >
              <Music className="w-5 h-5" />
              Sing a Poem
            </button>
          </div>
          <div className="mt-3 text-sm font-bold text-[#526072] tabular-nums">
            {progress.stars} {progress.stars === 1 ? 'star' : 'stars'} · {progress.poemsCompleted.length} {progress.poemsCompleted.length === 1 ? 'poem' : 'poems'} · {progress.unlockedStickers.length}/{STICKERS.length} stickers
          </div>
        </div>

        {!heroImgFailed && (
          <div className="md:hidden h-52 w-full overflow-hidden border-t border-[#E5DCCB]">
            <img
              src={ASSETS.heroPlayground}
              alt="Sunny storybook learning garden"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full object-cover object-[78%_center] scale-110"
            />
          </div>
        )}
      </section>

      {/* Activity Filter Bar + Section Title */}
      <section aria-labelledby="activities-heading">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <h2 id="activities-heading" className="font-display text-2xl sm:text-3xl font-bold text-[#1E293B]">
            Play &amp; Learn Arcade
          </h2>
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#F3EDE0] border border-[#E5DCCB] max-w-full" role="tablist" aria-label="Filter activities">
            {filterButtons.map((btn) => {
              const active = filter === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectFilter(btn.id)}
                  className={`px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white text-[#1E293B] shadow-sm'
                      : 'text-[#526072] hover:text-[#1E293B]'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Cards Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleActivities.map((card) => {
            const showFallback = !card.image || failedCards[card.id];
            return (
              <article
                key={card.id}
                className="bg-white rounded-3xl border-2 border-[#E5DCCB] overflow-hidden shadow-sm flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5"
              >
                <div>
                  <div className={`aspect-[4/3] w-full overflow-hidden ${card.accentBg} border-b border-[#E5DCCB]`}>
                    {card.id === 'pattern-train' ? (
                      <PatternTrainCardArt />
                    ) : card.id === 'trivia-quest' ? (
                      <TriviaQuestCardArt />
                    ) : !showFallback ? (
                      <img
                        src={card.image}
                        alt={card.title}
                        referrerPolicy="no-referrer"
                        onError={() => setFailedCards((prev) => ({ ...prev, [card.id]: true }))}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        {card.category === 'poems' ? (
                          <BookOpen className="w-14 h-14 text-[#D97706]" />
                        ) : card.category === 'arcade' ? (
                          <Gamepad2 className="w-14 h-14 text-[#0284C7]" />
                        ) : (
                          <Sparkles className="w-14 h-14 text-[#15803D]" />
                        )}
                      </div>
                    )}
                  </div>

                  <div className="p-5">
                    <div className="text-xs font-bold text-[#526072] mb-1">
                      {card.meta}
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#1E293B]">
                      {card.title}
                    </h3>
                    <p className="mt-1.5 text-sm font-medium text-[#526072] leading-relaxed">
                      {card.description}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 flex items-center justify-between gap-3">
                  <span className="text-xs font-bold text-[#526072] tabular-nums">
                    {card.statText}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenRoute(card.id)}
                    className={`px-4 py-2 rounded-xl text-white font-display text-sm font-semibold btn-tactile cursor-pointer whitespace-nowrap shrink-0 ${card.ctaClass}`}
                  >
                    {card.cta}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Sticker Album Banner */}
      <section className="rounded-3xl bg-[#FEF3C7] border-2 border-[#FDE68A] p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white border-2 border-[#FDE68A] flex items-center justify-center shrink-0">
            <Award className="w-8 h-8 text-[#D97706]" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-bold text-[#1E293B]">
              Your Sticker Shelf
            </h2>
            <p className="text-sm font-semibold text-[#526072] tabular-nums">
              {progress.unlockedStickers.length} of {STICKERS.length} stickers collected · Unlock badges across every age level!
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onOpenRoute('stickers')}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white border-2 border-[#D97706] text-[#92400E] font-display font-semibold btn-tactile cursor-pointer whitespace-nowrap shrink-0"
        >
          <StarIcon className="w-4 h-4" />
          Open Album
        </button>
      </section>
    </main>
  );
}
