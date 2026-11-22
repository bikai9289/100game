import { MoreChallenges } from '@/components/blocks/more-challenges';
import { Name100Game } from '@/components/game/name100-game';
import Container from '@/components/layout/container';
import { Badge } from '@/components/ui/badge';
import {
  categoryMeta,
  getDailyAnswers,
  getDailyCategories,
} from '@/lib/name100-data';
import { gameJsonLd } from '@/lib/game-schema';
import { seo } from '@/lib/seo';
import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useState } from 'react';

const title =
  'Name 100 Women Daily Challenge – Same Game for Everyone, Today Only';
const description =
  "Play today's Name 100 Women Daily Challenge. A new seeded challenge every day — everyone gets the same categories. Compare your score with friends.";

const faqs = [
  {
    question: 'How does the daily challenge choose categories?',
    answer:
      'The daily challenge uses the current UTC date as a fixed seed, then selects three categories for everyone. The UTC label and countdown show exactly when the shared challenge changes.',
  },
  {
    question: 'Does the daily score reset?',
    answer:
      'Yes. Your daily challenge progress is saved separately for each UTC date in your browser, so the next UTC day starts with a fresh category mix and score.',
  },
  {
    question: 'Why is the daily target 30 instead of 100?',
    answer:
      'The daily version is shorter and category-limited, so the target is 30 names. It is meant to be quick, repeatable, and easy to compare with friends.',
  },
];

export const Route = createFileRoute('/(pages)/challenge')({
  head: () => ({
    ...seo('/challenge', { title, description }),
    scripts: [
      gameJsonLd({
        path: '/challenge',
        name: 'Name 100 Women Daily Challenge',
        description,
        breadcrumb: 'Daily Challenge',
        faqs,
      }),
    ],
  }),
  component: ChallengePage,
});

function ChallengePage() {
  const today = new Date().toISOString().slice(0, 10);
  const categories = getDailyCategories(today);
  const answers = getDailyAnswers(today);

  return (
    <div className="flex flex-col">
      <section className="border-b border-border/70 pb-12 pt-4">
        <Container className="px-[18px]">
          <div className="mx-auto mb-2 flex max-w-[1180px] flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/80 bg-card/70 px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-primary">
                UTC Daily Challenge: {today}
              </h1>
              <span className="text-muted-foreground/40">·</span>
              {categories.map((slug) => (
                <Badge
                  key={slug}
                  variant="secondary"
                  className="rounded-full border border-border bg-background/80 font-mono text-[0.68rem] uppercase tracking-[0.12em] text-foreground"
                >
                  {categoryMeta[slug].shortTitle}
                </Badge>
              ))}
            </div>
            <div className="[&>p]:mt-0 [&>p]:font-mono [&>p]:text-xs [&>p]:text-muted-foreground">
              <DailyResetCountdown />
            </div>
          </div>
          <Name100Game
            answers={answers}
            gameId={`daily:${today}`}
            targetScore={30}
            durationSeconds={300}
            storageKey={`name100:daily:${today}`}
            storageCookie={`name100_daily_${today.replaceAll('-', '_')}`}
            ariaLabel="Name 100 Women daily challenge"
            placeholder="Type a famous woman's name..."
            emptyTagsText="Correct daily answers will appear here."
            missText="Not in today's category-limited answer list. Try another name."
            categoryContext={categories}
          />
        </Container>
      </section>

      <section className="border-b bg-muted/30">
        <Container className="px-4 py-12">
          <article className="mx-auto max-w-3xl space-y-5 text-base leading-7 text-muted-foreground">
            <h2 className="text-3xl font-bold tracking-normal text-foreground">
              What Is the Daily Challenge?
            </h2>
            <p>
              The Daily Challenge is a shorter, repeatable version of Name 100
              Women. Instead of drawing from the full answer list, it uses the
              UTC date to select three categories. That means every player in
              the same UTC day sees the same category combination and can
              compare scores fairly. The target is 30 correct answers, which
              makes the mode fast enough for a morning break, a lunch challenge,
              or a group chat competition.
            </p>
            <p>
              A fixed daily seed is useful because it creates a shared puzzle.
              You can send the page to friends and know they are not getting an
              easier or harder set of categories. One day may lean toward
              athletes, musicians, and scientists; another may force you to
              think about political leaders, historical figures, and business
              founders. The changing mix keeps the game fresh without needing a
              backend or account system.
            </p>
            <p>
              Your score is stored locally for the UTC date, so refreshing the
              page does not erase a good run. The next UTC date creates a new
              challenge. If you want to improve quickly, play the daily mode
              first, then jump into category practice for any areas that slowed
              you down.
            </p>
          </article>
        </Container>
      </section>

      <section className="border-b">
        <Container className="px-4 py-12">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-3xl font-bold tracking-normal">FAQ</h2>
            <div className="mt-6 space-y-5">
              {faqs.map((item) => (
                <div key={item.question} className="rounded-lg border p-5">
                  <h3 className="font-semibold">{item.question}</h3>
                  <p className="mt-2 text-muted-foreground">{item.answer}</p>
                </div>
              ))}
            </div>
          </div>
        </Container>
      </section>

      <MoreChallenges currentPage="challenge" />
    </div>
  );
}

function DailyResetCountdown() {
  const [remaining, setRemaining] = useState(() => getSecondsUntilTomorrow());

  useEffect(() => {
    const interval = window.setInterval(() => {
      setRemaining(getSecondsUntilTomorrow());
    }, 60_000);

    return () => window.clearInterval(interval);
  }, []);

  const hours = Math.floor(remaining / 3600);
  const minutes = Math.floor((remaining % 3600) / 60);

  return (
    <p className="mt-4 text-sm text-muted-foreground">
      New UTC challenge in {hours}h {minutes}m. Same categories worldwide.
    </p>
  );
}

function getSecondsUntilTomorrow() {
  const now = new Date();
  const tomorrowUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1
  );

  return Math.max(0, Math.floor((tomorrowUtc - now.getTime()) / 1000));
}
