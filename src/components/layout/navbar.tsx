import { m } from '@/locale/paraglide/messages';
import { getNavbarLinks } from '@/config/navbar-config';
import { useScroll } from '@/hooks/use-scroll';
import { isLinkActive } from '@/lib/urls';
import { cn } from '@/lib/utils';
import Container from '@/components/layout/container';
import { NavbarMobile } from '@/components/layout/navbar-mobile';
import { Link, useLocation } from '@tanstack/react-router';

interface NavbarProps {
  scroll?: boolean;
}

export function Navbar({ scroll = true }: NavbarProps) {
  const pathname = useLocation().pathname;
  const scrolled = useScroll(40);
  const menuLinks = getNavbarLinks();
  const showBarBg = scroll && scrolled;

  return (
    <header
      className={cn(
        'sticky inset-x-0 top-0 z-40 border-border/70 bg-background/85 backdrop-blur-md transition-all duration-300',
        showBarBg && 'border-b bg-background/95'
      )}
    >
      <div className="relative z-10">
        <Container className="px-[18px]">
          <nav
            aria-label={m.common_main_navigation()}
            className="hidden h-16 items-center justify-between gap-6 sm:flex"
          >
            <Link
              to="/"
              aria-label={m.common_home()}
              className="flex shrink-0 items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-[0.22em] text-foreground transition-opacity hover:opacity-85"
            >
              <span>NAME</span>
              <span className="text-primary">•</span>
              <span>100</span>
              <span className="text-primary">•</span>
              <span>WOMEN</span>
            </Link>

            <div className="flex items-center gap-6">
              {menuLinks?.map((item) => {
                const href = item.href ?? '#';
                const active =
                  isLinkActive(href, pathname) ||
                  (href !== '/' && pathname.startsWith(`${href}/`));
                return (
                  <Link
                    key={item.title}
                    to={href}
                    target={item.external ? '_blank' : undefined}
                    rel={item.external ? 'noopener noreferrer' : undefined}
                    className={cn(
                      'relative py-1 font-mono text-[0.75rem] font-medium uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:text-foreground',
                      active &&
                        'text-foreground after:absolute after:inset-x-0 after:-bottom-0.5 after:h-[1.5px] after:bg-primary'
                    )}
                  >
                    {item.title}
                  </Link>
                );
              })}
            </div>
          </nav>

          <NavbarMobile className="sm:hidden" />
        </Container>
      </div>
    </header>
  );
}
