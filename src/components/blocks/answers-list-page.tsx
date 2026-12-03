import { MoreChallenges } from '@/components/blocks/more-challenges';
import Container from '@/components/layout/container';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { normalizeInput, type Answer } from '@/lib/gameEngine';
import {
  categoryMeta,
  categoryOrder,
  type CategorySlug,
} from '@/lib/name100-data';
import { IconSearch } from '@tabler/icons-react';
import { Link } from '@tanstack/react-router';
import { useMemo, useState } from 'react';

export function AnswersListPage({
  answers,
  variant,
}: {
  answers: Answer[];
  variant: 'women' | 'men';
}) {
  const [query, setQuery] = useState('');
  const isWomen = variant === 'women';
  const playTo = isWomen ? '/' : '/men';
  const playLabel = isWomen
    ? 'Name 100 Women Challenge'
    : 'Name 100 Men Challenge';

  const normalizedQuery = normalizeInput(query);

  const groupedAnswers = useMemo(
    () =>
      categoryOrder.map((slug) => {
        const title = getCategoryHeading(slug, isWomen);
        const shortTitle = getCategoryShortHeading(slug, isWomen);
        const items = answers
          .filter((answer) => answer.category === slug)
          .filter((answer) => {
            if (!normalizedQuery) return true;
            return (
              normalizeInput(answer.name).includes(normalizedQuery) ||
              answer.aliases.some((a) =>
                normalizeInput(a).includes(normalizedQuery)
              ) ||
              normalizeInput(title).includes(normalizedQuery)
            );
          })
          .sort((a, b) => a.name.localeCompare(b.name));
        return {
          slug,
          title,
          shortTitle,
          meta: categoryMeta[slug],
          answers: items,
        };
      }),
    [answers, isWomen, normalizedQuery]
  );

  const totalShown = groupedAnswers.reduce(
    (sum, group) => sum + group.answers.length,
    0
  );

  return (
    <div className="flex flex-col">
      <section className="border-b border-border/70">
        <Container className="px-4 py-12">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="destructive">Spoiler warning</Badge>
            <h1 className="mt-4 text-balance font-serif text-4xl font-normal tracking-tight sm:text-5xl">
              {isWomen ? '100 Famous Women List' : '100 Famous Men List'}
            </h1>
            <p className="mt-4 text-base leading-7 text-muted-foreground sm:text-lg">
              Browse all {answers.length} accepted people in the {playLabel},
              grouped into {categoryOrder.length} categories. The challenge asks
              for 100 names; this reference list gives you more than 100 to
              choose from. Play from memory first, then review names you missed.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to={playTo}
                className="inline-flex rounded-full bg-primary px-6 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-primary-foreground transition hover:brightness-110"
              >
                Play now
              </Link>
            </div>

            <div className="relative mx-auto mt-7 max-w-md">
              <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={`Search ${answers.length} accepted names or aliases...`}
                aria-label="Search accepted answers"
                className="h-11 rounded-full border-border bg-card pl-10 pr-4 text-sm"
              />
            </div>
            {normalizedQuery ? (
              <p className="mt-2 font-mono text-xs text-muted-foreground">
                Showing {totalShown} matching{' '}
                {totalShown === 1 ? 'entry' : 'entries'}
              </p>
            ) : null}
          </div>

          <nav
            aria-label="Answer categories"
            className="mx-auto mt-7 flex max-w-4xl flex-wrap justify-center gap-2"
          >
            {groupedAnswers.map((group) => (
              <a
                key={group.slug}
                href={`#${group.slug}`}
                className="rounded-full border border-border bg-card/70 px-3.5 py-1 font-mono text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground transition hover:border-primary hover:text-primary"
              >
                {group.shortTitle} ({group.answers.length})
              </a>
            ))}
          </nav>
        </Container>
      </section>

      <section className="border-b border-border/70 bg-card/20">
        <Container className="px-4 py-12">
          <div className="mx-auto max-w-[1180px] space-y-12">
            {groupedAnswers
              .filter((group) => !normalizedQuery || group.answers.length > 0)
              .map((group) => (
                <CategoryAnswers
                  key={group.slug}
                  slug={group.slug}
                  title={group.title}
                  intro={
                    isWomen ? group.meta.listIntro : menListIntros[group.slug]
                  }
                  answers={group.answers}
                />
              ))}
            {normalizedQuery && totalShown === 0 ? (
              <p className="py-12 text-center text-muted-foreground">
                No names matched &ldquo;{query}&rdquo;. Try another spelling.
              </p>
            ) : null}
          </div>
        </Container>
      </section>

      <section className="border-b border-border/70">
        <Container className="px-4 py-12">
          <article className="mx-auto max-w-3xl space-y-5 text-base leading-7 text-muted-foreground">
            <h2 className="font-serif text-3xl font-normal tracking-tight text-foreground">
              How to Use the Answer List
            </h2>
            <p>
              The answer list is best used after you have played at least one
              round. Read through one category at a time, notice which names you
              forgot, then{' '}
              <Link
                to={playTo}
                className="font-semibold text-primary hover:underline"
              >
                play the {playLabel}
              </Link>{' '}
              again while those memory paths are still warm. The goal is not to
              memorize the page in order; it is to build stronger category
              clusters so you can move faster under the 12-minute timer.
            </p>
            <p>
              Aliases show common inputs that the game accepts. Some people are
              widely recognized by a last name, stage name, or shorter variant.
              First and last names are still the safest strategy, but aliases
              make the game feel fair when a person is globally known by a
              simpler form. You can also{' '}
              {isWomen ? (
                <Link
                  to="/categories"
                  className="font-semibold text-primary hover:underline"
                >
                  practice by category
                </Link>
              ) : (
                <Link
                  to="/men/rules"
                  className="font-semibold text-primary hover:underline"
                >
                  read the men&apos;s rules
                </Link>
              )}{' '}
              before starting another full round.
            </p>
            <h2 className="font-serif text-3xl font-normal tracking-tight text-foreground">
              What This List Includes
            </h2>
            <p>
              Each person appears once under a primary category. In the
              women&apos;s practice modes, some people also qualify for other
              categories; those overlapping assignments do not create extra
              points in the main game. The category totals above describe this
              reference list, not a quota you must meet during a round.
            </p>
            <p>
              Search ignores capitalization, accents, and punctuation, so you
              can look up a name without typing its accents. An alias is an
              alternative input for the same person, not another answer. Search
              results help you find entries; the game&apos;s spelling matcher
              separately decides whether a submitted guess is accepted.
            </p>
            <p>
              This is the answer library for this site, not an exhaustive list
              of notable people or a ranking of their achievements. A missing
              person can be suggested through the game&apos;s feedback form.
              Read the{' '}
              <Link
                to={isWomen ? '/rules' : '/men/rules'}
                className="font-semibold text-primary hover:underline"
              >
                answer and scoring rules
              </Link>{' '}
              for duplicate handling, spelling tolerance, and the timer.
            </p>
          </article>
        </Container>
      </section>

      <MoreChallenges currentPage={isWomen ? 'answers' : 'men-answers'} />
    </div>
  );
}

function CategoryAnswers({
  slug,
  title,
  intro,
  answers,
}: {
  slug: string;
  title: string;
  intro: string;
  answers: Answer[];
}) {
  return (
    <section id={slug} className="scroll-mt-20">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-serif text-2xl font-normal tracking-tight text-foreground sm:text-3xl">
          {title}
        </h2>
        <span className="font-mono text-xs uppercase tracking-[0.14em] text-primary">
          {answers.length} accepted answers
        </span>
      </div>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
        {intro}
      </p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {answers.map((answer) => {
          const aliases = answer.aliases.filter(
            (alias) => alias !== answer.name
          );
          return (
            <article
              key={answer.id}
              className="rounded-xl border border-border bg-card/85 p-4 transition hover:border-primary/40"
            >
              <h3 className="font-serif text-base font-medium text-foreground">
                {answer.name}
              </h3>
              {aliases.length > 0 ? (
                <p className="mt-1 font-mono text-[0.7rem] text-primary/90">
                  Aliases: {aliases.join(', ')}
                </p>
              ) : null}
              {answer.hint ? (
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  {answer.hint}
                </p>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}

function getCategoryHeading(slug: CategorySlug, isWomen: boolean) {
  if (!isWomen && slug === 'actresses') return 'Actors';
  return categoryMeta[slug].title;
}

function getCategoryShortHeading(slug: CategorySlug, isWomen: boolean) {
  if (!isWomen && slug === 'actresses') return 'Actors';
  return categoryMeta[slug].shortTitle;
}

const menListIntros: Record<CategorySlug, string> = {
  actresses:
    'Review actors by film, television series, or era. Tom Hanks and Denzel Washington are accepted examples. Use full names rather than a character name or an unlisted surname.',
  musicians:
    'Move between pop, rock, hip-hop, jazz, and classical music. This group includes singers, instrumentalists, and composers. Michael Jackson and Bob Dylan are examples; band names are not substitutes for individual people.',
  athletes:
    'Use a different sport when your current list slows down: basketball, football, tennis, swimming, and athletics provide separate prompts. Michael Jordan and LeBron James are accepted entries.',
  scientists:
    'Think by field: physics, mathematics, biology, engineering, and computing. Albert Einstein, Isaac Newton, and Charles Darwin are examples. Remember the person rather than the name of a discovery.',
  politicians:
    'Work country by country and include historical leaders as well as modern public figures. Barack Obama and George Washington are examples. This category is an answer grouping, not a list of current officeholders.',
  historical:
    'Use eras and cultural movements to recall writers, artists, rulers, and other historical figures. William Shakespeare and Leonardo da Vinci are examples. Some artists appear here rather than under Writers & More.',
  business:
    'Think of founders and entrepreneurs associated with products or companies you know. Steve Jobs and Bill Gates are accepted examples. Enter the person, not the company or brand name.',
  activists:
    'Review civil rights, education, reform, and public advocacy. Frederick Douglass and W. E. B. Du Bois are examples. Use the displayed name or listed alias when initials or punctuation make spelling uncertain.',
  other:
    'Explore writers, broadcasters, creators, and cultural figures outside the other primary groups. Stephen King and Stan Lee are examples. Some writers are grouped under Historical Figures, so check both sections.',
};
