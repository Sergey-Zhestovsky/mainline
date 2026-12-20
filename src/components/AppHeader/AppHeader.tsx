import { Link, useLocation } from '@tanstack/react-router';
import { useRef, useState } from 'react';

import { AboutDialog } from '@/components/AboutDialog/AboutDialog';
import { BackupMenu } from '@/components/BackupMenu/BackupMenu';
import { HelpDialog } from '@/components/HelpDialog/HelpDialog';
import { SettingsMenu } from '@/components/SettingsMenu/SettingsMenu';
import { ETheme } from '@/data/device-prefs/device-prefs.types';
import { useHeightVariable } from '@/hooks/useHeightVariable';
import { useSessionProgress } from '@/hooks/useSessionProgress';
import { useTheme } from '@/hooks/useTheme';
import { Button } from '@/ui/Button/Button';
import { IconButton } from '@/ui/IconButton/IconButton';
import { HelpIcon, InfoIcon, MoonIcon, RetryIcon, SunIcon } from '@/ui/icons/icons';
import { Logo } from '@/ui/Logo/Logo';

/** The dialog the header has open, if any. */
type TOpenDialog = 'help' | 'about' | null;

/**
 * Renders the bar on top of every page. It holds the app name, which leads Home, Resume session
 * while a session is saved, Settings, Help, About and the theme switch.
 */
export function AppHeader() {
  const { theme, toggleTheme } = useTheme();
  const progress = useSessionProgress();
  const isOnTraining = useLocation({ select: (location) => location.pathname === '/training' });
  const [openDialog, setOpenDialog] = useState<TOpenDialog>(null);

  // The header wraps on narrow screens, so its height is measured, not assumed.
  const headerRef = useRef<HTMLElement>(null);
  useHeightVariable(headerRef, '--header-height');

  // An unreadable session is about to be deleted, so it has nothing to resume.
  const canResume = typeof progress === 'object' && progress !== null && !isOnTraining;
  const isDark = theme === ETheme.Dark;

  const changeDialog = (dialog: Exclude<TOpenDialog, null>) => (open: boolean) => {
    setOpenDialog(open ? dialog : null);
  };

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4 border-b border-border bg-bg px-6 py-3.5 md:px-12"
    >
      <Link
        to="/"
        className="inline-flex min-h-11 items-center gap-3 rounded-sm text-text no-underline select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link"
      >
        <Logo />
        <span className="pt-0.5 font-serif text-h3">Mainline</span>
      </Link>

      <div className="flex flex-wrap items-center gap-2">
        {canResume && (
          <Button
            variant="secondary"
            icon={RetryIcon}
            nativeButton={false}
            render={<Link to="/training" />}
            className="mr-2"
          >
            Resume session
          </Button>
        )}

        <BackupMenu />
        <SettingsMenu />

        {/* Text buttons on wide screens; outlined icon buttons below 1024px. */}
        <Button
          variant="text"
          icon={HelpIcon}
          className="hidden lg:inline-flex"
          onClick={() => setOpenDialog('help')}
        >
          Help
        </Button>
        <Button
          variant="text"
          icon={InfoIcon}
          className="hidden lg:inline-flex"
          onClick={() => setOpenDialog('about')}
        >
          About
        </Button>
        <IconButton
          variant="outline"
          icon={HelpIcon}
          aria-label="Help"
          title="Help"
          className="lg:hidden"
          onClick={() => setOpenDialog('help')}
        />
        <IconButton
          variant="outline"
          icon={InfoIcon}
          aria-label="About"
          title="About"
          className="lg:hidden"
          onClick={() => setOpenDialog('about')}
        />

        <IconButton
          variant="outline"
          icon={isDark ? SunIcon : MoonIcon}
          aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          onClick={toggleTheme}
        />
      </div>

      <HelpDialog open={openDialog === 'help'} onOpenChange={changeDialog('help')} />
      <AboutDialog open={openDialog === 'about'} onOpenChange={changeDialog('about')} />
    </header>
  );
}
