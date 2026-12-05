import { useCallback, useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, CheckCircle2, Loader2, RotateCcw, Save } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { workspaceSettingsSchema } from '../schemas/workspaceSettingsSchema';
import {
  DEFAULT_WORKSPACE_SETTINGS,
  fetchWorkspaceSettings,
  updateWorkspaceSettings,
} from '../services/settingsService';
import type { WorkspaceSettings } from '../types/settings';
import { Button } from './ui/Button';
import { Input } from './ui/Input';

type SubmitStatus =
  | { type: 'success'; message: string }
  | { type: 'error'; message: string }
  | null;

export function WorkspaceSettingsForm() {
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitStatus, setSubmitStatus] = useState<SubmitStatus>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    trigger,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<WorkspaceSettings>({
    resolver: zodResolver(workspaceSettingsSchema),
    defaultValues: DEFAULT_WORKSPACE_SETTINGS,
    mode: 'onBlur',
  });

  const notificationsEnabled = watch('notificationsEnabled');

  const loadSettings = useCallback(
    async (isCancelled: () => boolean) => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const settings = await fetchWorkspaceSettings();
        if (!isCancelled()) {
          reset(settings);
        }
      } catch (err) {
        if (!isCancelled()) {
          setLoadError(
            err instanceof Error ? err.message : 'Unable to load workspace settings.'
          );
        }
      } finally {
        if (!isCancelled()) {
          setIsLoading(false);
        }
      }
    },
    [reset]
  );

  useEffect(() => {
    let cancelled = false;
    void loadSettings(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [loadSettings]);

  const onSubmit = async (data: WorkspaceSettings) => {
    setSubmitStatus(null);
    try {
      const saved = await updateWorkspaceSettings(data);
      reset(saved);
      setSubmitStatus({
        type: 'success',
        message: 'Workspace settings saved successfully.',
      });
    } catch (err) {
      setSubmitStatus({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'An unexpected error occurred while saving settings.',
      });
    }
  };

  const handleReset = () => {
    reset();
    setSubmitStatus(null);
  };

  if (isLoading) {
    return (
      <div
        className="mt-6 flex items-center justify-center gap-2.5 rounded-lg border border-slate-800 bg-slate-900/40 p-10 text-sm text-slate-400"
        role="status"
        aria-busy="true"
      >
        <Loader2 className="h-4 w-4 animate-spin text-indigo-400" aria-hidden="true" />
        <span>Loading workspace settings...</span>
      </div>
    );
  }

  if (loadError) {
    return (
      <div
        role="alert"
        className="mt-6 flex flex-col items-start justify-between gap-4 rounded-lg border border-rose-500/40 bg-rose-950/30 p-4 text-sm text-rose-200 sm:flex-row sm:items-center"
      >
        <div className="flex items-center gap-2.5">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
          <span>{loadError}</span>
        </div>
        <Button
          variant="secondary"
          onClick={() => {
            void loadSettings(() => false);
          }}
        >
          Retry
        </Button>
      </div>
    );
  }

  const notificationsRegistration = register('notificationsEnabled', {
    onChange: () => {
      if (errors.webhookUrl) {
        void trigger('webhookUrl');
      }
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-6">
      {submitStatus && (
        <div
          role={submitStatus.type === 'error' ? 'alert' : 'status'}
          className={`flex items-start gap-2.5 rounded-lg border px-4 py-3 text-sm ${
            submitStatus.type === 'error'
              ? 'border-rose-500/40 bg-rose-950/30 text-rose-200'
              : 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
          }`}
        >
          {submitStatus.type === 'error' ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
          ) : (
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
              aria-hidden="true"
            />
          )}
          <span>{submitStatus.message}</span>
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <Input
          label="Workspace Name"
          type="text"
          placeholder="Acme Engineering"
          hint="2–80 characters displayed across your console."
          error={errors.workspaceName?.message}
          {...register('workspaceName')}
        />

        <Input
          label="Workspace Slug"
          type="text"
          placeholder="acme-eng"
          hint="Lowercase letters, numbers, and hyphens (3–48 chars). Reserved slugs like admin or api are disallowed."
          error={errors.workspaceSlug?.message}
          {...register('workspaceSlug')}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Input
          label="Billing Email"
          type="email"
          placeholder="billing@acme.dev"
          hint="Invoices and billing notifications are sent here."
          error={errors.billingEmail?.message}
          {...register('billingEmail')}
        />

        <Input
          label="Audit Retention (Days)"
          type="number"
          min={1}
          max={365}
          step={1}
          hint="Whole number between 1 and 365 days."
          error={errors.retentionDays?.message}
          {...register('retentionDays', { valueAsNumber: true })}
        />
      </div>

      <Input
        label="Webhook URL"
        type="url"
        placeholder="https://hooks.acme.dev/events"
        hint={
          notificationsEnabled
            ? 'Required HTTPS endpoint for workspace event delivery.'
            : 'Optional while notifications are disabled; must be a valid HTTPS URL if provided.'
        }
        error={errors.webhookUrl?.message}
        {...register('webhookUrl')}
      />

      <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-4">
        <div className="flex items-start gap-3">
          <input
            id="notificationsEnabled"
            type="checkbox"
            className="mt-1 h-4 w-4 rounded border-slate-600 bg-slate-900 text-indigo-500 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-slate-900"
            {...notificationsRegistration}
          />
          <div>
            <label
              htmlFor="notificationsEnabled"
              className="block text-sm font-medium text-slate-200"
            >
              Enable Webhook Notifications
            </label>
            <p className="mt-0.5 text-xs text-slate-400">
              Deliver real-time workspace audit and billing events to your configured webhook URL.
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col-reverse items-stretch justify-between gap-3 border-t border-slate-800 pt-5 sm:flex-row sm:items-center">
        <span className="text-xs text-slate-400">
          {isDirty ? 'You have unsaved changes.' : 'All changes saved.'}
        </span>
        <div className="flex items-center justify-end gap-3">
          <Button
            type="button"
            variant="secondary"
            onClick={handleReset}
            disabled={!isDirty || isSubmitting}
          >
            <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Reset
          </Button>
          <Button type="submit" disabled={!isDirty || isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" />
                Saving...
              </>
            ) : (
              <>
                <Save className="mr-1.5 h-4 w-4" aria-hidden="true" />
                Save Settings
              </>
            )}
          </Button>
        </div>
      </div>
    </form>
  );
}
