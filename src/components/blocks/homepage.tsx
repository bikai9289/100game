import { GameFaq } from '@/components/blocks/game-faq';
import { MoreChallenges } from '@/components/blocks/more-challenges';
import { Name100Game } from '@/components/game/name100-game';
import Container from '@/components/layout/container';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import womenAnswersData from '@/data/answers-women.json';
import type { Answer } from '@/lib/gameEngine';
import { homeFaqs, homeHowToSteps } from '@/lib/name100-copy';
import {
  categoryMeta,
  categoryOrder,
  type CategorySlug,
} from '@/lib/name100-data';
import { IconArrowRight, IconListDetails } from '@tabler/icons-react';
import { Link } from '@tanstack/react-router';

const oftenNamedWomen = [
  'Taylor Swift',
  'Marie Curie',
  'Beyoncé',
  'Serena Williams',
  'Michelle Obama',
  'Frida Kahlo',
  'Oprah Winfrey',
  'Ada Lovelace',
  'Meryl Streep',
  'Malala Yousafzai',
  'Cleopatra',
  'Rosa Parks',
  'Rihanna',
  'Simone Biles',
  'Jane Austen',
  'Ruth Bader Ginsburg',
];

const categoryAccentStyles: Record<
  CategorySlug,
  { bar: string; badge: string; text: string }
> = {
  actresses: {
    bar: 'bg-[#e11d78]',
    badge: 'bg-[#e11d78]/15 text-[#fb7185]',
    text: 'text-[#fb7185]',
  },
  musicians: {
    bar: 'bg-[#8b5cf6]',
    badge: 'bg-[#8b5cf6]/15 text-[#c4b5fd]',
    text: 'text-[#c4b5fd]',
  },
  athletes: {
    bar: 'bg-[#10b981]',
    badge: 'bg-[#10b981]/15 text-[#6ee7b7]',
    text: 'text-[#6ee7b7]',
  },
  scientists: {
    bar: 'bg-[#0ea5e9]',
    badge: 'bg-[#0ea5e9]/15 text-[#7dd3fc]',
    text: 'text-[#7dd3fc]',
  },
  politicians: {
    bar: 'bg-[#f59e0b]',
    badge: 'bg-[#f59e0b]/15 text-[#fcd34d]',
    text: 'text-[#fcd34d]',
  },
  historical: {
    bar: 'bg-[#d946ef]',
    badge: 'bg-[#d946ef]/15 text-[#f0abfc]',
    text: 'text-[#f0abfc]',
  },
  business: {
    bar: 'bg-[#06b6d4]',
    badge: 'bg-[#06b6d4]/15 text-[#67e8f9]',
    text: 'text-[#67e8f9]',
  },
  activists: {
    bar: 'bg-[#84cc16]',
    badge: 'bg-[#84cc16]/15 text-[#bef264]',
    text: 'text-[#bef264]',
  },
  other: {
    bar: 'bg-[#e0683b]',
    badge: 'bg-[#e0683b]/15 text-[#f5b093]',
    text: 'text-[#f5b093]',
  },
};

export function HomePage() {
  return (
    <div className="flex flex-col">
      <section className="pb-12 pt-2">
        <Container className="px-[18px]">
          <h1 className="sr-only">
            Name 100 Women Challenge – Can You Name 100 Famous Women?
          </h1>
          <Name100Game
            answers={womenAnswersData as Answer[]}
            placeholder="Start typing a woman's name..."
          />
          <div className="mx-auto mt-5 flex max-w-[1180px] flex-wrap items-center justify-center gap-x-3 gap-y-2 text-sm text-muted-foreground">
            <span>Stuck on a category?</span>
            <Link
              to="/answers"
              className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-card px-4 py-1.5 font-semibold text-primary transition hover:border-primary hover:bg-primary/10"
            >
              <IconListDetails className="size-4" />
              100 famous women list
              <IconArrowRight className="size-3.5" />
            </Link>
          </div>
        </Container>
      </section>

      <section className="border-t border-border/70 py-16">
        <Container className="px-[18px]">
          <div className="mx-auto grid max-w-[1180px] items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
            <article className="space-y-4 text-base leading-7 text-muted-foreground">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-primary">
                About the Challenge
              </p>
              <h2 className="font-serif text-3xl font-normal tracking-tight text-foreground sm:text-4xl">
                Name 100 women — can you?
              </h2>
              <p>
                Name 100 Women is a free 12-minute typing game and trivia quiz:
                name as many famous women as you can before the clock runs out.
                The format spread because it is simple to explain, easy to
                share, and harder than it sounds. Most people name a dozen
                actresses or musicians immediately, then stall when they try to
                reach scientists, athletes, leaders, and historical figures.
              </p>
              <p>
                This site checks your guesses instantly in your browser against
                a curated library of more than 500 famous women across 9
                categories—complete with live portrait cards, unambiguous stage
                names, and one-letter typo tolerance.
              </p>
              <p>
                The Name 100 Women Challenge started as a simple social prompt:
                set a timer and see whether you can list one hundred women
                without looking anything up. It caught on because the result is
                a single number anyone can compare, and because almost everyone
                is surprised by how early they slow down. Recognizing a famous
                face is easy; pulling a full name out of memory under time
                pressure is a different skill.
              </p>
              <p>
                You do not need an account to play. Type a name, press Enter,
                and the 12-minute clock starts on your first correct answer.
                When the round ends you can share your score, compare it with
                the community, and replay straight away with a fresh board.
              </p>
              <p>
                Looking for accepted names? Browse the{' '}
                <Link
                  to="/answers"
                  className="font-semibold text-primary hover:underline"
                >
                  100 famous women list
                </Link>{' '}
                by category, with spelling variants and aliases. Play from
                memory first, then use the list to review missed names.
              </p>
            </article>

            <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xl">
              <div className="aspect-[16/10] w-full overflow-hidden bg-muted">
                <img
                  src="/images/hero-banner.jpg"
                  alt="Editorial illustration celebrating iconic women across cinema, music, science, sports, and history"
                  width={1280}
                  height={720}
                  loading="lazy"
                  className="size-full object-cover"
                />
              </div>
              <div className="grid grid-cols-3 divide-x divide-border border-t border-border bg-card text-center">
                <div className="px-3 py-4">
                  <div className="font-serif text-2xl text-primary">500+</div>
                  <div className="mt-0.5 font-mono text-[0.65rem] uppercase tracking-[0.14em] text-muted-foreground">
                    Curated Women
                  </div>
                </div>
                <div className="px-3 py-4">
                  <div className="font-serif text-2xl text-foreground">9</div>
                  <div className="mt-0.5 font-mono text-[0.65rem] uppercase tracking-[0.14em] text-muted-foreground">
                    Categories
                  </div>
                </div>
                <div className="px-3 py-4">
                  <div className="font-serif text-2xl text-foreground">12m</div>
                  <div className="mt-0.5 font-mono text-[0.65rem] uppercase tracking-[0.14em] text-muted-foreground">
                    Clock Limit
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <section className="border-t border-border/70 bg-card/30 py-14">
        <Container className="px-[18px]">
          <div className="mx-auto max-w-[1180px]">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-primary">
                  Popular Picks
                </p>
                <h2 className="mt-1.5 font-serif text-2xl font-normal tracking-tight text-foreground sm:text-3xl">
                  Women people often name first
                </h2>
              </div>
              <Link
                to="/answers"
                className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-primary hover:underline"
              >
                Browse full 500+ list
                <IconArrowRight className="size-3.5" />
              </Link>
            </div>

            <div className="mt-6 flex flex-wrap gap-2.5">
              {oftenNamedWomen.map((name) => (
                <Link
                  key={name}
                  to="/answers"
                  className="rounded-full border border-border bg-card px-4 py-2 font-serif text-sm text-foreground transition hover:border-primary/60 hover:text-primary"
                >
                  {name}
                </Link>
              ))}
            </div>
          </div>
        </Container>
      </section>

      <section className="border-t border-border/70 py-16">
        <Container className="px-[18px]">
          <div className="mx-auto max-w-[1180px]">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-primary">
                  How It Works
                </p>
                <h2 className="mt-1.5 font-serif text-3xl font-normal tracking-tight text-foreground">
                  How to play
                </h2>
              </div>
              <Link
                to="/rules"
                className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-primary hover:underline"
              >
                Read full scoring rules
                <IconArrowRight className="size-3.5" />
              </Link>
            </div>
            <div className="mt-7 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {homeHowToSteps.map((step, index) => (
                <Card
                  key={step.title}
                  className="rounded-2xl border border-border bg-card/80 p-5 shadow-none ring-0 transition duration-200 hover:border-primary/45"
                >
                  <CardHeader className="px-0">
                    <span className="font-mono text-xs font-semibold tracking-[0.18em] text-primary">
                      0{index + 1}
                    </span>
                    <CardTitle className="mt-2 font-serif text-lg font-medium text-foreground">
                      {step.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-0">
                    <CardDescription className="mt-1.5 text-sm leading-6 text-muted-foreground">
                      {step.body}
                    </CardDescription>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </Container>
      </section>

      <section className="border-t border-border/70 py-16">
        <Container className="px-[18px]">
          <div className="mx-auto grid max-w-[1180px] gap-10 lg:grid-cols-2">
            <article className="space-y-4 text-base leading-7 text-muted-foreground">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-primary">
                Score Guide
              </p>
              <h2 className="font-serif text-3xl font-normal tracking-tight text-foreground">
                What is a good Name 100 Women Challenge score?
              </h2>
              <p>
                There is no official ranking, but most rounds follow the same
                shape. The first twenty or thirty names arrive quickly, usually
                pop stars, actresses, and a few first ladies or royals. That
                burst is what everyone has in common, so it does not separate
                players much.
              </p>
              <p>
                The middle of the round is where scores split. Reaching fifty
                means you moved past entertainment into at least two or three
                other lanes, such as sport, science, or politics. Getting past
                seventy-five usually takes deliberate category switching: tennis
                players, Olympic gymnasts, Nobel Prize winners, heads of
                government, novelists, and founders. A full 100 inside twelve
                minutes is rare and means you kept a steady pace of roughly one
                name every seven seconds.
              </p>
              <p>
                Treat your first run as a baseline, not a verdict. Most people
                add ten or more names on a second attempt simply by knowing
                which categories they skipped.
              </p>
            </article>

            <article className="space-y-4 text-base leading-7 text-muted-foreground">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-primary">
                Why It Is Hard
              </p>
              <h2 className="font-serif text-3xl font-normal tracking-tight text-foreground">
                Why naming 100 famous women is harder than it sounds
              </h2>
              <p>
                The challenge tests recall, not recognition. You may know
                hundreds of women when you see a photo or read a headline, but
                the timer only rewards names you can produce from memory and
                spell well enough to match. Under pressure, memory tends to loop
                back to the same few clusters instead of exploring new ones.
              </p>
              <p>
                Coverage also plays a part. Women in science, business, and
                history often get less everyday attention than men in the same
                fields, so those names come to mind more slowly even when you
                know them. That is part of why the game is worth playing: a
                round shows you exactly which areas you rarely think about.
              </p>
              <p>
                The fix is practice by category. After a round, open the{' '}
                <Link
                  to="/answers"
                  className="font-semibold text-primary hover:underline"
                >
                  100 famous women list
                </Link>
                , skim the lanes where you stalled, and replay while those names
                are still fresh.
              </p>
            </article>
          </div>
        </Container>
      </section>

      <section className="border-y border-border/70 bg-card/30 py-16">
        <Container className="px-[18px]">
          <div className="mx-auto max-w-[1180px]">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-primary">
                  Strategy Lanes
                </p>
                <h2 className="mt-1.5 font-serif text-3xl font-normal tracking-tight text-foreground">
                  Tips &amp; categories to reach 100
                </h2>
                <p className="mt-2 text-base leading-7 text-muted-foreground">
                  High scores come from rotating categories instead of stalling
                  in one lane. Pick a category below to practice focused lists.
                </p>
              </div>
              <Link
                to="/answers"
                className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-foreground transition hover:border-primary hover:text-primary"
              >
                <IconListDetails className="size-4 text-primary" />
                Full Famous Women List
              </Link>
            </div>

            <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {categoryOrder.map((slug) => {
                const meta = categoryMeta[slug];
                const accent = categoryAccentStyles[slug];
                return (
                  <Link
                    key={slug}
                    to="/categories/$slug"
                    params={{ slug }}
                    className="group block"
                  >
                    <Card className="relative h-full overflow-hidden rounded-2xl border border-border bg-card/85 p-5 shadow-none ring-0 transition duration-200 hover:-translate-y-0.5 hover:border-primary/45">
                      <div
                        className={`absolute inset-x-0 top-0 h-1 ${accent.bar}`}
                      />
                      <CardHeader className="px-0 pt-1">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 font-mono text-[0.68rem] font-semibold uppercase tracking-[0.12em] ${accent.badge}`}
                          >
                            {meta.shortTitle}
                          </span>
                          <IconArrowRight
                            className={`size-4 transition-transform group-hover:translate-x-1 ${accent.text}`}
                          />
                        </div>
                        <CardTitle className="mt-3 font-serif text-lg font-medium text-foreground">
                          {meta.title}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="px-0">
                        <CardDescription className="mt-1 text-sm leading-6 text-muted-foreground">
                          {meta.practiceTips}
                        </CardDescription>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </div>
        </Container>
      </section>

      <MoreChallenges currentPage="home" />

      <section id="faqs" className="border-t border-border/70 bg-card/30 py-16">
        <Container className="px-[18px]">
          <div className="mx-auto max-w-[1180px]">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-primary">
              Questions
            </p>
            <h2 className="mt-1.5 font-serif text-3xl font-normal tracking-tight text-foreground">
              Frequently asked questions
            </h2>
            <GameFaq
              faqs={homeFaqs}
              renderAnswer={(item, index) =>
                index === 4 ? (
                  <p>
                    Yes. You can{' '}
                    <Link
                      to="/categories"
                      className="font-semibold text-primary hover:underline"
                    >
                      practice Name 100 Women by category
                    </Link>
                    , play the{' '}
                    <Link
                      to="/challenge"
                      className="font-semibold text-primary hover:underline"
                    >
                      daily challenge
                    </Link>
                    , use the{' '}
                    <Link
                      to="/timer"
                      className="font-semibold text-primary hover:underline"
                    >
                      timer tool
                    </Link>
                    , or switch to the{' '}
                    <Link
                      to="/men"
                      className="font-semibold text-primary hover:underline"
                    >
                      Name 100 Men Challenge
                    </Link>
                    . Each mode has its own rules, answer list, and saved
                    progress.
                  </p>
                ) : (
                  <p>{item.answer}</p>
                )
              }
            />
          </div>
        </Container>
      </section>
    </div>
  );
}
