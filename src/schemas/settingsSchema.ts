import { z } from 'zod';
import { RESERVED_WORKSPACE_SLUGS, type WorkspaceSettings } from '../types/settings';

const WORKSPACE_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function isValidHttpsWebhookUrl(value: string): { valid: boolean; reason?: string } {
  if (/^https:\/\/\//i.test(value)) {
    return { valid: false, reason: 'Webhook URL must include a valid hostname.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return { valid: false, reason: 'Enter a valid HTTPS webhook URL.' };
  }

  if (parsed.protocol !== 'https:') {
    return { valid: false, reason: 'Webhook URL must use the https:// protocol.' };
  }

  if (!parsed.hostname) {
    return { valid: false, reason: 'Webhook URL must include a valid hostname.' };
  }

  if (parsed.username !== '' || parsed.password !== '') {
    return { valid: false, reason: 'Webhook URL must not include embedded credentials.' };
  }

  return { valid: true };
}

export const workspaceSettingsSchema = z
  .object({
    workspaceName: z
      .string({ required_error: 'Workspace name is required.' })
      .trim()
      .min(3, 'Workspace name must be at least 3 characters.')
      .max(50, 'Workspace name must be at most 50 characters.'),
    workspaceSlug: z
      .string({ required_error: 'Workspace slug is required.' })
      .trim()
      .min(3, 'Workspace slug must be at least 3 characters.')
      .max(40, 'Workspace slug must be at most 40 characters.')
      .regex(
        WORKSPACE_SLUG_REGEX,
        'Workspace slug must use lowercase letters, numbers, and single internal hyphens.'
      )
      .refine(
        (slug) => !(RESERVED_WORKSPACE_SLUGS as readonly string[]).includes(slug),
        'This workspace slug is reserved.'
      ),
    billingEmail: z
      .string({ required_error: 'Billing email is required.' })
      .trim()
      .min(1, 'Billing email is required.')
      .email('Enter a valid billing email address.'),
    webhookUrl: z.string({ required_error: 'Webhook URL must be a string.' }).trim(),
    retentionDays: z
      .number({
        required_error: 'Retention days is required.',
        invalid_type_error: 'Retention days must be a whole number between 7 and 365.',
      })
      .int('Retention days must be a whole number.')
      .min(7, 'Retention days must be at least 7.')
      .max(365, 'Retention days must be at most 365.'),
    notificationsEnabled: z.boolean({
      required_error: 'Notifications setting is required.',
    }),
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

    if (data.webhookUrl.length > 0) {
      const check = isValidHttpsWebhookUrl(data.webhookUrl);
      if (!check.valid) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['webhookUrl'],
          message: check.reason ?? 'Enter a valid HTTPS webhook URL.',
        });
      }
    }
  });

export type WorkspaceSettingsFormValues = z.infer<typeof workspaceSettingsSchema>;

// Compile-time check that schema output matches WorkspaceSettings exactly.
type AssertExact<T, U> = [T] extends [U] ? ([U] extends [T] ? true : never) : never;
const _schemaMatchesWorkspaceSettings: AssertExact<WorkspaceSettingsFormValues, WorkspaceSettings> =
  true;
void _schemaMatchesWorkspaceSettings;
