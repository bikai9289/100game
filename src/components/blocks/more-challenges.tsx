import Container from '@/components/layout/container';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  IconArrowRight,
  IconCalendarStats,
  IconClock,
  IconListDetails,
  IconTargetArrow,
  IconUser,
} from '@tabler/icons-react';
import { Link } from '@tanstack/react-router';
import type { ComponentType } from 'react';

type ChallengePage =
  | 'home'
  | 'challenge'
  | 'categories'
  | 'timer'
  | 'men'
  | 'answers'
  | 'men-answers'
  | 'rules';

const challengeLinks: {
  key: ChallengePage;
  title: string;
  href: string;
  description: string;
  badge: string;
  image?: string;
  imageAlt?: string;
  icon: ComponentType<{ className?: string }>;
  iconBg: string;
}[] = [
  {
    key: 'home',
    title: 'Name 100 Women Challenge',
    href: '/',
    description:
      'Play the classic 12-minute challenge from the beginning across 500+ curated icons.',
    badge: 'Classic Mode',
    image: '/images/hero-banner.jpg',
    imageAlt: 'Name 100 Women classic trivia challenge artwork',
    icon: IconTargetArrow,
    iconBg: 'bg-violet-500/10 text-violet-600',
  },
  {
    key: 'challenge',
    title: 'Daily Challenge Mode',
    href: '/challenge',
    description:
      'Play the same seeded 30-name challenge as everyone else today and compare scores.',
    badge: 'Refreshes Daily',
    image: '/images/card-daily-challenge.jpg',
    imageAlt: 'Daily Challenge hourglass and calendar illustration',
    icon: IconCalendarStats,
    iconBg: 'bg-amber-500/10 text-amber-600',
  },
  {
    key: 'men',
    title: 'Try Name 100 Men',
    href: '/men',
    description:
      "Switch to the men's version with a separate curated library of famous men.",
    badge: 'Popular Mode',
    image: '/images/card-men-challenge.jpg',
    imageAlt: 'Name 100 Men editorial illustration',
    icon: IconUser,
    iconBg: 'bg-sky-500/10 text-sky-600',
  },
  {
    key: 'categories',
    title: 'Practice by Category',
    href: '/categories',
    description:
      'Train actresses, musicians, athletes, scientists, leaders, and history one lane at a time.',
    badge: '9 Categories',
    image: '/images/card-categories.jpg',
    imageAlt: 'Category practice deck illustration',
    icon: IconTargetArrow,
    iconBg: 'bg-pink-500/10 text-pink-600',
  },
  {
    key: 'timer',
    title: 'Practice with the Timer Tool',
    href: '/timer',
    description:
      'Set a custom 3, 5, or 12 minute countdown for fast warm-up rounds.',
    badge: 'Speed Drill',
    icon: IconClock,
    iconBg: 'bg-emerald-500/10 text-emerald-600',
  },
  {
    key: 'answers',
    title: '100 Famous Women List',
    href: '/answers',
    description:
      'Browse the full list of accepted famous women answers and aliases.',
    badge: 'Study Guide',
    icon: IconListDetails,
    iconBg: 'bg-fuchsia-500/10 text-fuchsia-600',
  },
  {
    key: 'men-answers',
    title: '100 Famous Men List',
    href: '/men/answers',
    description: 'Study the accepted famous men answers after your round.',
    badge: 'Study Guide',
    icon: IconListDetails,
    iconBg: 'bg-cyan-500/10 text-cyan-600',
  },
];

export function MoreChallenges({
  currentPage,
}: {
  currentPage: ChallengePage;
}) {
  const links = challengeLinks.filter((item) => item.key !== currentPage);
  const featured = links.filter((item) => Boolean(item.image));
  const secondary = links.filter((item) => !item.image);

  return (
    <section className="border-t border-border bg-background py-14">
      <Container className="px-[18px]">
        <div className="mx-auto max-w-[1180px]">
          <h2 className="text-[1.75rem] font-extrabold tracking-tight">
            More Challenges &amp; Modes
          </h2>
          <p className="mt-1.5 text-muted-foreground">
            Keep your streak going with daily seeds, category drills, and the
            Name 100 Men edition.
          </p>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((item) => (
              <Link key={item.href} to={item.href} className="group block">
                <Card className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card p-0 shadow-xs ring-0 transition duration-200 hover:-translate-y-1 hover:border-primary/50 hover:shadow-lg">
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-muted">
                    <img
                      src={item.image}
                      alt={item.imageAlt ?? item.title}
                      width={1280}
                      height={720}
                      loading="lazy"
                      className="size-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[0.6875rem] font-bold text-white backdrop-blur-sm">
                      {item.badge}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <CardTitle className="text-base font-extrabold text-foreground group-hover:text-primary">
                        {item.title}
                      </CardTitle>
                      <CardDescription className="mt-1.5 text-sm leading-6">
                        {item.description}
                      </CardDescription>
                    </div>
                    <div className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-primary">
                      Play mode
                      <IconArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>

          {secondary.length > 0 ? (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {secondary.map((item) => {
                const Icon = item.icon;
                return (
                  <Link key={item.href} to={item.href} className="group block">
                    <Card className="h-full rounded-2xl border border-border bg-card p-5 shadow-xs ring-0 transition duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
                      <CardHeader className="flex flex-row items-center justify-between gap-2 px-0">
                        <span
                          className={`inline-flex size-10 items-center justify-center rounded-xl ${item.iconBg}`}
                        >
                          <Icon className="size-5" />
                        </span>
                        <span className="rounded-full bg-muted px-2.5 py-0.5 text-[0.6875rem] font-bold text-muted-foreground">
                          {item.badge}
                        </span>
                      </CardHeader>
                      <CardContent className="px-0 pt-3">
                        <CardTitle className="text-[0.95rem] font-bold text-foreground group-hover:text-primary">
                          {item.title}
                        </CardTitle>
                        <CardDescription className="mt-1 text-sm leading-6">
                          {item.description}
                        </CardDescription>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          ) : null}
        </div>
      </Container>
    </section>
  );
}
