import { ErrorMessage } from '@collector/web-kit';
import { usePreferences, useUpdatePreferences } from '@/hooks/usePreferences';

export function EmailPreferenceToggle() {
  const preferences = usePreferences();
  const update = useUpdatePreferences();
  const enabled = preferences.data?.emailEnabled ?? true;

  return (
    <div className="card row">
      <span className="grow">Recevoir les changements de prix par email</span>
      <button
        className={enabled ? 'primary' : ''}
        disabled={preferences.isPending || update.isPending}
        onClick={() => update.mutate({ emailEnabled: !enabled })}
        aria-pressed={enabled}
      >
        {enabled ? 'Activé' : 'Désactivé'}
      </button>
      <ErrorMessage error={preferences.error ?? update.error} />
    </div>
  );
}
