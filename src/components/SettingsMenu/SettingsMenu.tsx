import { useId, useState, type ReactNode } from 'react';

import { ERepositoryErrorCode, RepositoryError } from '@/data/errors';
import { EAnimationSpeed, type TSettingsPatch } from '@/data/settings/settings.types';
import { useSettings } from '@/hooks/useSettings';
import { Button } from '@/ui/Button/Button';
import { SlidersIcon } from '@/ui/icons/icons';
import { Popover } from '@/ui/Popover/Popover';
import { SegmentedControl } from '@/ui/SegmentedControl/SegmentedControl';
import { Slider } from '@/ui/Slider/Slider';
import { Switch } from '@/ui/Switch/Switch';
import { useToast } from '@/ui/Toast/useToast';

const ANIMATION_OPTIONS = [
  { value: EAnimationSpeed.Off, label: 'Off' },
  { value: EAnimationSpeed.Normal, label: 'Normal' },
  { value: EAnimationSpeed.Fast, label: 'Fast' },
];

/** Formats a delay in ms as seconds, such as "0.5 s". */
const formatDelay = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

/** Explains why a setting could not be saved, for the toast. */
const describeSaveError = (error: unknown) => {
  if (error instanceof RepositoryError && error.code === ERepositoryErrorCode.StorageFull) {
    return 'Site storage is full.';
  }

  return 'Something went wrong. Try again.';
};

interface ISettingRowProps {
  /** The id the control points to with `aria-labelledby`. */
  labelId: string;
  /** The setting's name. */
  label: string;
  /** One line on what it does. */
  help: string;
  /** The control that changes it. */
  children: ReactNode;
}

/** Lays out one setting: its name and help on the left, its control on the right. */
function SettingRow({ labelId, label, help, children }: ISettingRowProps) {
  return (
    <div className="flex items-center justify-between gap-5 border-t border-border py-4 first:border-t-0">
      <div className="flex min-w-0 flex-auto flex-col gap-0.5">
        <p id={labelId} className="text-title-sm">
          {label}
        </p>
        <p className="text-help text-muted">{help}</p>
      </div>
      {children}
    </div>
  );
}

/**
 * Renders the header's Settings button and its dropdown. Every change is saved at once and
 * applies everywhere, even during training.
 */
export function SettingsMenu() {
  const { settings, setSettings } = useSettings();
  const toast = useToast();
  const ids = useId();

  // The slider shows its own value while dragged and saves it on release, so a drag doesn't write
  // to storage on every step. When the saved value changes, from this save or from another tab,
  // the slider takes it.
  const [delayMs, setDelayMs] = useState(settings.replyDelayMs);
  const [syncedDelayMs, setSyncedDelayMs] = useState(settings.replyDelayMs);

  if (settings.replyDelayMs !== syncedDelayMs) {
    setSyncedDelayMs(settings.replyDelayMs);
    setDelayMs(settings.replyDelayMs);
  }

  // A failed save keeps the saved value, so each control shows it again.
  const saveSettings = async (patch: TSettingsPatch) => {
    try {
      await setSettings(patch);
    } catch (error) {
      setDelayMs(settings.replyDelayMs);
      toast.show({
        tone: 'error',
        title: 'The setting could not be saved',
        description: describeSaveError(error),
      });
    }
  };

  return (
    <Popover
      aria-label="Settings"
      className="w-110 px-6 pt-2 pb-3"
      trigger={
        <Button variant="text" icon={SlidersIcon}>
          Settings
        </Button>
      }
    >
      <div className="flex items-baseline justify-between gap-3 pt-3 pb-1">
        <p className="text-title">Settings</p>
        <p className="text-help text-muted">Changes apply at once</p>
      </div>

      <div className="flex flex-col">
        <SettingRow
          labelId={`${ids}-sound`}
          label="Sounds"
          help="Session start, move, correct, wrong and drill-done sounds."
        >
          <Switch
            aria-labelledby={`${ids}-sound`}
            checked={settings.sound}
            onCheckedChange={(sound) => void saveSettings({ sound })}
          />
        </SettingRow>

        <SettingRow
          labelId={`${ids}-delay`}
          label="Reply delay"
          help="How long the app waits before it plays its move."
        >
          <Slider
            aria-labelledby={`${ids}-delay`}
            min={0}
            max={2000}
            step={100}
            value={delayMs}
            onValueChange={(ms) => setDelayMs(ms)}
            onValueCommitted={(ms) => void saveSettings({ replyDelayMs: ms })}
            formatValue={formatDelay}
          />
        </SettingRow>

        <SettingRow
          labelId={`${ids}-animation`}
          label="Animation speed"
          help="How fast pieces slide to their square."
        >
          <SegmentedControl
            aria-labelledby={`${ids}-animation`}
            options={ANIMATION_OPTIONS}
            value={settings.animation}
            onValueChange={(animation) => void saveSettings({ animation })}
          />
        </SettingRow>

        <SettingRow
          labelId={`${ids}-hints`}
          label="Move hints"
          help="Dots on legal squares, rings on captures."
        >
          <Switch
            aria-labelledby={`${ids}-hints`}
            checked={settings.moveHints}
            onCheckedChange={(moveHints) => void saveSettings({ moveHints })}
          />
        </SettingRow>

        <SettingRow
          labelId={`${ids}-comments`}
          label="Comments in drills"
          help="The author’s comments on the app’s moves. Learn always shows them."
        >
          <Switch
            aria-labelledby={`${ids}-comments`}
            checked={settings.comments}
            onCheckedChange={(comments) => void saveSettings({ comments })}
          />
        </SettingRow>
      </div>
    </Popover>
  );
}
