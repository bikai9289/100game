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
import menAnswersData from '@/data/answers-men.json';
import type { Answer } from '@/lib/gameEngine';
import { gameJsonLd } from '@/lib/game-schema';
import { homeHowToSteps, menFaqs } from '@/lib/name100-copy';
import { seo } from '@/lib/seo';
import { getImageUrl } from '@/lib/urls';
import { createFileRoute, Link } from '@tanstack/react-router';

const menAnswers = menAnswersData as Answer[];

const title = 'Name 100 Men Challenge - Free 12-Minute Game';
const description =
  'Can you name 100 famous men in 12 minutes? Play the free Name 100 Men Challenge - scientists, athletes, leaders and artists. How many can you get?';

const menTips = [
  {
    title: 'Actors and musicians',
    body: 'Start with film, television, and music names you can type instantly. Leave entertainment as soon as the first burst slows down.',
  },
  {
    title: 'Athletes',
    body: 'Move sport by sport: soccer, basketball, tennis, track, combat sports, and Olympic history. National teams unlock several names in a row.',
  },
  {
    title: 'Scientists and inventors',
    body: 'Group by field: physics, medicine, computing, space, and engineering. This lane is where most scores stall, and it is also where easy points hide.',
  },
  {
    title: 'Leaders and historical figures',
    body: 'Travel country by country for presidents, prime ministers, revolutionaries, writers, and rulers. Short historical names type quickly late in a round.',
  },
  {
    title: 'Business, art, and activism',
    body: 'Founders, directors, authors, painters, and campaigners sit just outside celebrity memory. Switch here when sports and film dry up.',
  },
];

export const Route = createFileRoute('/(pages)/men/')({
  head: () => ({
    ...seo('/men', {
      title,
      description,
      image: getImageUrl('/og-image-men.png'),
    }),
    scripts: [
      gameJsonLd({
        path: '/men',
        name: 'Name 100 Men Challenge',
        description,
        breadcrumb: 'Name 100 Men Challenge',
        faqs: menFaqs,
      }),
    ],
  }),
  component: MenPage,
});

function MenPage() {
  return (
    <div className="flex flex-col">
      <section className="border-b border-border/70 pb-12 pt-2">
        <Container className="px-[18px]">
          <h1 className="sr-only">
            Name 100 Men Challenge – Can You Name 100 Famous Men?
          </h1>
          <Name100Game
            answers={menAnswers}
            gameId="men"
            storageKey="name100:men:v1"
            storageCookie="name100_men_v1"
            ariaLabel="Name 100 Men game"
            placeholder="Start typing a man's name..."
            emptyTagsText="Correct men's challenge answers will appear here."
            missText="Not in the men's answer list yet. Try another famous man."
          />
        </Container>
      </section>

      <section className="border-b bg-background">
        <Container className="px-4 py-12 lg:py-16">
          <article className="mx-auto max-w-3xl space-y-4 text-base leading-7 text-muted-foreground">
            <h2 className="text-3xl font-bold tracking-normal text-foreground">
              About the Name 100 Men Challenge
            </h2>
            <p>
              Name 100 Men Challenge is the men&apos;s version of the same
              12-minute naming game. Celebrate the achievements of remarkable
              men across history — scientists, athletes, leaders, and artists —
              and see how many you can type before the timer ends. The page uses
              its own curated answer library and its own saved progress, so a
              run here never overwrites the women&apos;s game.
            </p>
            <p>
              You have one goal: enter 100 different accepted names before
              twelve minutes run out. You can use living people and historical
              figures. A person does not need to be an actor or athlete to
              count: writers, researchers, artists, public leaders, and
              campaigners are included too. The full list contains{' '}
              {menAnswers.length} people, so there are many routes to 100.
            </p>
            <p>
              Answers are checked locally against more than 500 famous men. The
              matcher accepts listed aliases and some one-letter spelling slips.
              A near-match must identify only one person, and short inputs need
              an exact match. A real famous person can still be absent from this
              list; a rejected guess is not a judgment about their achievements.
            </p>
          </article>
        </Container>
      </section>

      <section className="border-b bg-muted/30">
        <Container className="px-4 py-12 lg:py-16">
          <article className="mx-auto max-w-3xl space-y-4 text-base leading-7 text-muted-foreground">
            <h2 className="text-3xl font-bold tracking-normal text-foreground">
              What Is a Good Name 100 Men Score?
            </h2>
            <p>
              Use your first completed round as a personal baseline. A score
              measures how many listed names you recalled and typed in this
              round; it is not an intelligence test. We do not have a verified
              population average or percentile chart, so there is no basis for
              calling 30, 50, or 75 an above-average result.
            </p>
            <p>
              Finishing 100 in twelve minutes means averaging one accepted
              answer every 7.2 seconds. That includes time spent thinking,
              correcting spelling, and switching categories. Instead of chasing
              a supposed average, compare two rounds played under the same
              conditions: either both from memory or both after studying. Keep
              your own target, such as remembering five scientists you missed
              last time.
            </p>
            <h2 className="pt-4 text-3xl font-bold tracking-normal text-foreground">
              Why the Men&apos;s Round Still Stalls
            </h2>
            <p>
              If you keep revisiting the same actors or footballers, change the
              question you are asking yourself. Try a field of science, an
              author whose books you have read, or a country&apos;s historical
              leaders. These prompts give you a new place to look without
              needing to restart the game. You can enter names in any order;
              there is no required quota for each category.
            </p>
            <p>
              Spelling is the second trap. Names from history, classical music,
              and science are often longer and less familiar to type. The
              matcher can forgive one inserted, deleted, or substituted
              character when both normalized inputs have at least five
              characters and the match is unique. Swapping two letters is not
              necessarily one edit. If a guess fails, try the full name rather
              than repeating an uncertain surname while the clock continues.
            </p>
            <p>
              After the round, choose one group to review. Composers, explorers,
              philosophers, film directors, and Nobel laureates can provide new
              recall prompts. The{' '}
              <Link
                to="/men/answers"
                className="font-semibold text-primary hover:underline"
              >
                full famous men answer list
              </Link>{' '}
              shows how many accepted names each of those groups holds.
            </p>
            <p>
              A good habit is to play once, note the categories you never
              touched, and run the round again straight away. Then try the{' '}
              <Link
                to="/"
                className="font-semibold text-primary hover:underline"
              >
                Name 100 Women Challenge
              </Link>{' '}
              with the same approach and compare which version gave you the
              higher score.
            </p>
          </article>
        </Container>
      </section>

      <section className="border-b bg-background">
        <Container className="px-4 py-12 lg:py-16">
          <article className="mx-auto max-w-3xl space-y-4 text-base leading-7 text-muted-foreground">
            <h2 className="text-3xl font-bold tracking-normal text-foreground">
              Answer Examples and Scoring Rules
            </h2>
            <p>
              Spoilers ahead: Albert Einstein, Tom Hanks, Michael Jordan,
              William Shakespeare, and Steve Jobs are accepted examples from
              different categories. You earn one point for each unique person,
              regardless of their category. Entering the same person through a
              different spelling or alias still counts only once.
            </p>
            <p>
              Capitalization, accents, and punctuation are normalized. For
              example, ALBERT EINSTEIN matches Albert Einstein. A surname alone
              is not automatically accepted: it must be a listed, unambiguous
              input. Blank guesses and rejected names add no points and do not
              subtract from your score.
            </p>
            <p>
              The clock begins with your first accepted answer. Before that, you
              can read the instructions without using your twelve minutes. Once
              started, the clock keeps running when you switch tabs or refresh.
              Returning to the page restores the saved round when browser
              storage is available; refreshing does not grant more time.
            </p>
            <p>
              For a fair comparison with friends, agree on the same conditions:
              no answer list during play, the same time limit, and one person
              typing. If you are studying together, make it a practice round and
              use the list openly. When a real person is missing, use the
              missing-answer feedback form after checking spelling. Sending
              feedback does not add a point to the current round.
            </p>
            <p>
              Review the{' '}
              <Link
                to="/men/answers"
                className="font-semibold text-primary hover:underline"
              >
                accepted men&apos;s answers and aliases
              </Link>{' '}
              after playing, or read the{' '}
              <Link
                to="/men/rules"
                className="font-semibold text-primary hover:underline"
              >
                complete scoring rules
              </Link>{' '}
              before your next attempt.
            </p>
          </article>
        </Container>
      </section>

      <section className="border-b bg-muted/30">
        <Container className="px-4 py-12 lg:py-16">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-3xl font-bold tracking-normal">How to Play</h2>
            <p className="mt-3 text-muted-foreground">
              The format matches the women&apos;s game. Only the answer list
              changes.
            </p>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {homeHowToSteps.map((step, index) => (
                <Card key={step.title} className="rounded-[14px] p-5 ring-0">
                  <CardHeader className="px-0">
                    <p className="text-sm font-bold text-primary">
                      Step {index + 1}
                    </p>
                    <CardTitle className="mt-2 text-[1.0625rem] font-bold">
                      {step.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-0">
                    <CardDescription className="mt-1.5 text-sm leading-6">
                      {step.body.replace("woman's", "man's")}
                    </CardDescription>
                  </CardContent>
                </Card>
              ))}
            </div>
            <p className="mt-6 text-sm leading-6 text-muted-foreground">
              Read the{' '}
              <Link
                to="/men/rules"
                className="font-semibold text-primary hover:underline"
              >
                Name 100 Men rules
              </Link>{' '}
              for scoring details, then compare notes with the{' '}
              <Link
                to="/"
                className="font-semibold text-primary hover:underline"
              >
                Name 100 Women Challenge
              </Link>
              .
            </p>
          </div>
        </Container>
      </section>

      <section className="border-b bg-background">
        <Container className="px-4 py-12 lg:py-16">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-3xl font-bold tracking-normal">
              Tips and Strategies
            </h2>
            <p className="mt-3 text-base leading-7 text-muted-foreground">
              Think across categories instead of waiting for random names.
              Rotate through the groups below the moment your current list slows
              down.
            </p>
            <div className="mt-6 grid gap-5">
              {menTips.map((tip) => (
                <article key={tip.title}>
                  <h3 className="text-lg font-bold">{tip.title}</h3>
                  <p className="mt-2 text-base leading-7 text-muted-foreground">
                    {tip.body}
                  </p>
                </article>
              ))}
            </div>
            <p className="mt-6 text-base leading-7 text-muted-foreground">
              After a round, open the{' '}
              <Link
                to="/men/answers"
                className="font-semibold text-primary hover:underline"
              >
                100 famous men list
              </Link>{' '}
              and replay while missed names are still warm. The goal is not to
              memorize the page in order. It is to build faster category
              clusters for the next 12-minute run.
            </p>
          </div>
        </Container>
      </section>

      <section id="faqs" className="border-b bg-muted/30">
        <Container className="px-4 py-12 lg:py-16">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-3xl font-bold tracking-normal">FAQ</h2>
            <GameFaq
              faqs={menFaqs}
              renderAnswer={(item, index) =>
                index === 4 ? (
                  <p>
                    Both games use the same 12-minute format and local matching
                    rules, but they have separate answer libraries and saved
                    progress. Play the{' '}
                    <Link
                      to="/"
                      className="font-semibold text-primary hover:underline"
                    >
                      Name 100 Women Challenge
                    </Link>{' '}
                    on the home page, or stay here for famous men.
                  </p>
                ) : (
                  <p>{item.answer}</p>
                )
              }
            />
          </div>
        </Container>
      </section>

      <MoreChallenges currentPage="men" />
    </div>
  );
}
