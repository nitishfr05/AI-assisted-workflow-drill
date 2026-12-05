import { z } from 'zod';
import { RESERVED_WORKSPACE_SLUGS, type WorkspaceSettings } from '../types/settings';

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function isValidHttpsUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const workspaceSettingsSchema = z
  .object({
    workspaceName: z
      .string()
      .trim()
      .min(1, 'Workspace name is required.')
      .min(2, 'Workspace name must be at least 2 characters.')
      .max(80, 'Workspace name must be 80 characters or fewer.'),
    workspaceSlug: z
      .string()
      .trim()
      .min(1, 'Workspace slug is required.')
      .min(3, 'Workspace slug must be at least 3 characters.')
      .max(48, 'Workspace slug must be 48 characters or fewer.')
      .regex(
        SLUG_REGEX,
        'Slug may only contain lowercase letters, numbers, and single hyphens between words.'
      )
      .refine(
        (slug) => !(RESERVED_WORKSPACE_SLUGS as readonly string[]).includes(slug),
        'This workspace slug is reserved and cannot be used.'
      ),
    billingEmail: z
      .string()
      .trim()
      .min(1, 'Billing email is required.')
      .email('Enter a valid billing email address.'),
    webhookUrl: z.string().trim(),
    retentionDays: z
      .number({ invalid_type_error: 'Retention days must be a valid number.' })
      .int('Retention days must be a whole number.')
      .min(1, 'Retention period must be at least 1 day.')
      .max(365, 'Retention period cannot exceed 365 days.'),
    notificationsEnabled: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (data.notificationsEnabled && data.webhookUrl.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['webhookUrl'],
        message: 'Webhook URL is required when notifications are enabled.',
      });
      return;
    }

    if (data.webhookUrl.length > 0 && !isValidHttpsUrl(data.webhookUrl)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['webhookUrl'],
        message: 'Webhook URL must be a valid HTTPS URL (e.g. https://hooks.acme.dev/events).',
      });
    }
  });

export type WorkspaceSettingsFormValues = z.infer<typeof workspaceSettingsSchema>;

// Compile-time check ensuring schema output matches WorkspaceSettings
const _typeCheck: WorkspaceSettingsFormValues extends WorkspaceSettings
  ? WorkspaceSettings extends WorkspaceSettingsFormValues
    ? true
    : never
  : never = true;
void _typeCheck;
