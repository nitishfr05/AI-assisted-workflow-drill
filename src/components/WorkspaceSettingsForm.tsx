import { useCallback, useEffect, useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import {
  DEFAULT_WORKSPACE_SETTINGS,
  fetchWorkspaceSettings,
  updateWorkspaceSettings,
} from '../services/settingsService';
import { workspaceSettingsSchema } from '../schemas/settingsSchema';
import type { WorkspaceSettings } from '../types/settings';
import { Button } from './ui/Button';
import { Input } from './ui/Input';

type LoadStatus = 'loading' | 'error' | 'ready';

type SubmitStatus =
  | { type: 'success'; message: string }
  | { type: 'error'; message: string }
  | null;

export function WorkspaceSettingsForm() {
  const [loadStatus, setLoadStatus] = useState<LoadStatus>('loading');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitStatus, setSubmitStatus] = useState<SubmitStatus>(null);

  const isMountedRef = useRef(true);
  const isFetchingRef = useRef(false);
  const lastSavedRef = useRef<WorkspaceSettings>({ ...DEFAULT_WORKSPACE_SETTINGS });

  const {
    register,
    handleSubmit,
    reset,
    trigger,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<WorkspaceSettings>({
    resolver: zodResolver(workspaceSettingsSchema),
    defaultValues: DEFAULT_WORKSPACE_SETTINGS,
    shouldFocusError: true,
  });

  const loadSettings = useCallback(async () => {
    if (isFetchingRef.current) {
      return;
    }

    isFetchingRef.current = true;
    setLoadStatus('loading');
    setLoadError(null);

    try {
      const settings = await fetchWorkspaceSettings();
      if (!isMountedRef.current) {
        return;
      }
      lastSavedRef.current = settings;
      reset(settings);
      setLoadStatus('ready');
    } catch (error) {
      if (!isMountedRef.current) {
        return;
      }
      const message =
        error instanceof Error ? error.message : 'Failed to load workspace settings.';
      setLoadError(message);
      setLoadStatus('error');
    } finally {
      isFetchingRef.current = false;
    }
  }, [reset]);

  useEffect(() => {
    isMountedRef.current = true;
    void loadSettings();

    return () => {
      isMountedRef.current = false;
    };
  }, [loadSettings]);

  // Clear stale "Saved" banner immediately once the user edits any field.
  useEffect(() => {
    if (isDirty && submitStatus?.type === 'success') {
      setSubmitStatus(null);
    }
  }, [isDirty, submitStatus]);

  // Warn before navigating away with unsaved changes.
  useEffect(() => {
    if (!isDirty) {
      return;
    }

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isDirty]);

  const onSubmit = async (data: WorkspaceSettings) => {
    setSubmitStatus(null);

    try {
      const saved = await updateWorkspaceSettings(data);
      if (!isMountedRef.current) {
        return;
      }
      lastSavedRef.current = saved;
      reset(saved);
      setSubmitStatus({
        type: 'success',
        message: 'Workspace settings saved.',
      });
    } catch (error) {
      if (!isMountedRef.current) {
        return;
      }
      const message =
        error instanceof Error ? error.message : 'Failed to save workspace settings.';
      setSubmitStatus({
        type: 'error',
        message,
      });
    }
  };

  const handleReset = () => {
    reset(lastSavedRef.current);
    setSubmitStatus(null);
  };

  if (loadStatus === 'loading') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="mt-6 rounded-lg border border-slate-800 bg-slate-900/80 p-6 text-sm text-slate-300"
      >
        Loading workspace settings...
      </div>
    );
  }

  if (loadStatus === 'error') {
    return (
      <div
        role="alert"
        className="mt-6 flex flex-col gap-4 rounded-lg border border-rose-500/40 bg-rose-950/30 p-6 text-sm text-rose-200 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <p className="font-medium text-rose-100">Unable to load workspace settings</p>
          <p className="mt-1 text-rose-300">{loadError}</p>
        </div>
        <Button type="button" variant="secondary" onClick={() => void loadSettings()}>
          Retry
        </Button>
      </div>
    );
  }

  const showSuccessBanner = submitStatus?.type === 'success' && !isDirty;
  const showErrorBanner = submitStatus?.type === 'error';

  const notificationsHintId = 'notificationsEnabled-hint';
  const notificationsErrorId = errors.notificationsEnabled
    ? 'notificationsEnabled-error'
    : undefined;
  const notificationsDescribedBy = [notificationsHintId, notificationsErrorId]
    .filter(Boolean)
    .join(' ');

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-6">
      {showSuccessBanner && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-lg border border-emerald-500/40 bg-emerald-950/30 px-4 py-3 text-sm text-emerald-200"
        >
          {submitStatus.message}
        </div>
      )}

      {showErrorBanner && (
        <div
          role="alert"
          className="rounded-lg border border-rose-500/40 bg-rose-950/30 px-4 py-3 text-sm text-rose-200"
        >
          {submitStatus.message}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <Input
          id="workspaceName"
          label="Workspace Name"
          hint="3 to 50 characters. Leading and trailing spaces are trimmed."
          error={errors.workspaceName?.message}
          {...register('workspaceName')}
        />

        <Input
          id="workspaceSlug"
          label="Workspace Slug"
          hint="3 to 40 lowercase letters, numbers, or single internal hyphens."
          error={errors.workspaceSlug?.message}
          {...register('workspaceSlug')}
        />
      </div>

      <Input
        id="billingEmail"
        type="email"
        label="Billing Email"
        hint="Invoices and billing notices are sent to this address."
        error={errors.billingEmail?.message}
        {...register('billingEmail')}
      />

      <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-4 space-y-4">
        <div className="flex items-start gap-3">
          <input
            id="notificationsEnabled"
            type="checkbox"
            aria-invalid={errors.notificationsEnabled ? 'true' : 'false'}
            aria-describedby={notificationsDescribedBy}
            className="mt-1 h-4 w-4 rounded border-slate-700 bg-slate-900 text-indigo-500 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-slate-900"
            {...register('notificationsEnabled', {
              onChange: () => {
                void trigger('webhookUrl');
              },
            })}
          />
          <div className="space-y-1">
            <label
              htmlFor="notificationsEnabled"
              className="block text-sm font-medium text-slate-200"
            >
              Enable Webhook Notifications
            </label>
            <p id={notificationsHintId} className="text-xs text-slate-400">
              Deliver workspace audit and billing events to your HTTPS endpoint.
            </p>
            {errors.notificationsEnabled && (
              <p
                id={notificationsErrorId}
                role="alert"
                className="text-xs font-medium text-rose-400"
              >
                {errors.notificationsEnabled.message}
              </p>
            )}
          </div>
        </div>

        <Input
          id="webhookUrl"
          type="url"
          label="Webhook URL"
          placeholder="https://hooks.example.com/events"
          hint="Required when notifications are enabled. Must use https:// without embedded credentials."
          error={errors.webhookUrl?.message}
          {...register('webhookUrl')}
        />
      </div>

      <Input
        id="retentionDays"
        type="number"
        inputMode="numeric"
        label="Audit Log Retention (Days)"
        hint="Whole number between 7 and 365 days."
        error={errors.retentionDays?.message}
        {...register('retentionDays', { valueAsNumber: true })}
      />

      <div className="flex flex-col gap-3 border-t border-slate-800 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <div aria-live="polite" className="min-h-5 text-xs font-medium text-amber-300">
          {isDirty ? 'Unsaved changes' : ''}
        </div>

        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="secondary"
            disabled={!isDirty || isSubmitting}
            onClick={handleReset}
          >
            Reset
          </Button>
          <Button type="submit" variant="primary" disabled={!isDirty || isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </div>
    </form>
  );
}
