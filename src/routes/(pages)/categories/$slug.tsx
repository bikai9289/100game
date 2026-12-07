import { MoreChallenges } from '@/components/blocks/more-challenges';
import { Name100Game } from '@/components/game/name100-game';
import Container from '@/components/layout/container';
import {
  categoryMeta,
  categoryOrder,
  getAnswersByCategory,
  type CategorySlug,
} from '@/lib/name100-data';
import { gameJsonLd } from '@/lib/game-schema';
import { seo } from '@/lib/seo';
import { createFileRoute, Link, notFound } from '@tanstack/react-router';

export const Route = createFileRoute('/(pages)/categories/$slug')({
  loader: ({ params }) => {
    if (!isCategorySlug(params.slug)) throw notFound();
    const meta = categoryMeta[params.slug];
    const answers = getAnswersByCategory(params.slug);

    return {
      slug: params.slug,
      meta,
      answers,
    };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const title = `Name 100 Women: ${loaderData.meta.title} Edition – Category Challenge`;
    const description = `Practice the Name 100 Women ${loaderData.meta.title.toLowerCase()} category challenge. You have 5 minutes to name 30 famous women from this category.`;

    return {
      ...seo(`/categories/${loaderData.slug}`, {
        title,
        description,
        noindex: true,
      }),
      scripts: [
        gameJsonLd({
          path: `/categories/${loaderData.slug}`,
          name: `Name 100 Women: ${loaderData.meta.title}`,
          description,
          breadcrumb: loaderData.meta.title,
        }),
      ],
    };
  },
  component: CategoryPage,
});

function CategoryPage() {
  const { slug, meta, answers } = Route.useLoaderData();

  return (
    <div className="flex flex-col">
      <section className="border-b">
        <Container className="px-4 py-10">
          <div className="mx-auto max-w-3xl text-center">
            <Link
              to="/categories"
              className="text-sm font-semibold text-primary hover:underline"
            >
              ← All categories
            </Link>
            <h1 className="mt-4 text-balance text-4xl font-bold tracking-normal sm:text-5xl">
              Name 100 Women: {meta.title}
            </h1>
            <p className="mt-4 text-lg text-muted-foreground">
              You have five minutes to name 30 famous women from the{' '}
              {meta.title.toLowerCase()} category.
            </p>
          </div>

          <div className="mt-8">
            <Name100Game
              answers={answers}
              gameId={`category:${slug}`}
              targetScore={30}
              durationSeconds={300}
              storageKey={`name100:category:${slug}`}
              storageCookie={`name100_category_${slug}`}
              ariaLabel={`Name 100 Women ${meta.title} category game`}
              placeholder={
                slug === 'scientists'
                  ? "Type a famous female scientist's name..."
                  : `Type a famous ${meta.shortTitle.toLowerCase()} name...`
              }
              emptyTagsText={`Correct ${meta.shortTitle.toLowerCase()} answers will appear here.`}
              missText={`Not in the ${meta.shortTitle.toLowerCase()} category list. Try another name.`}
              categoryContext={[slug]}
            />
          </div>
        </Container>
      </section>

      <section className="border-b bg-muted/30">
        <Container className="px-4 py-12">
          <article className="mx-auto max-w-3xl space-y-5 text-base leading-7 text-muted-foreground">
            <h2 className="text-3xl font-bold tracking-normal text-foreground">
              How to Play the {meta.title} Edition
            </h2>
            <p>
              This category edition narrows the Name 100 Women challenge to one
              focused field. Instead of scanning every famous woman you know,
              you only need names connected to {meta.title.toLowerCase()}. The
              shorter five-minute timer keeps the round sharp, and the target of
              30 answers gives you a clear practice goal before returning to the
              full 12-minute game.
            </p>
            <p>{meta.practiceTips}</p>
            <h2 className="pt-4 text-3xl font-bold tracking-normal text-foreground">
              Accepted {meta.title} Answers
            </h2>
            <p>
              This round currently accepts {answers.length} unique people. The
              target is 30 names in five minutes. Entries can belong to more
              than one practice category, but the same person earns only one
              point in a round. The examples below come from this
              category&apos;s actual answer list.
            </p>
            <p>{meta.listIntro}</p>
            <details>
              <summary className="cursor-pointer font-semibold text-primary">
                Show six accepted examples (spoilers)
              </summary>
              <ul className="mt-3 list-disc space-y-2 pl-5">
                {answers.slice(0, 6).map((answer) => (
                  <li key={answer.id}>
                    <strong className="text-foreground">{answer.name}</strong>
                    {answer.hint ? ` — ${answer.hint}` : ''}
                    {answer.aliases.length > 0
                      ? `; accepted aliases: ${answer.aliases.join(', ')}`
                      : ''}
                  </li>
                ))}
              </ul>
            </details>
            <p>
              To review more names, open the{' '}
              <Link
                to="/answers"
                hash={slug}
                className="font-semibold text-primary hover:underline"
              >
                {meta.title.toLowerCase()} section of the answer list
              </Link>
              . The list groups each person under a primary category, so a
              person eligible in several practice modes may appear in another
              section. A name outside this round&apos;s list will not score,
              even if it is accepted in the full game.
            </p>
            <p>
              Use full names when possible. Capitalization and accents do not
              matter, and listed aliases work. Some single-character typos can
              match a unique entry, but short inputs require exact spelling.
              Repeating a person or one of their aliases adds no extra point.
            </p>
            <p>
              A good practice routine is simple: play this category once, review
              the examples and answer list, then try again without looking.
              Compare your own attempts rather than an unverified average.
              Return to the{' '}
              <Link
                to="/"
                className="font-semibold text-primary hover:underline"
              >
                full Name 100 Women Challenge
              </Link>{' '}
              when you want to combine this category with the other fields.
            </p>
          </article>
        </Container>
      </section>

      <MoreChallenges currentPage="categories" />
    </div>
  );
}

function isCategorySlug(slug: string): slug is CategorySlug {
  return (categoryOrder as readonly string[]).includes(slug);
}
