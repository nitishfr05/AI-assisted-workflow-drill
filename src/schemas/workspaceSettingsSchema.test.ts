import { describe, expect, it } from 'vitest';
import { workspaceSettingsSchema } from './workspaceSettingsSchema';
import { DEFAULT_WORKSPACE_SETTINGS } from '../services/settingsService';
import { RESERVED_WORKSPACE_SLUGS } from '../types/settings';

describe('workspaceSettingsSchema', () => {
  it('accepts valid workspace settings and trims string fields', () => {
    const result = workspaceSettingsSchema.safeParse({
      ...DEFAULT_WORKSPACE_SETTINGS,
      workspaceName: '  Acme Cloud  ',
      workspaceSlug: ' acme-cloud ',
      billingEmail: ' finance@acme.dev ',
      webhookUrl: ' https://hooks.acme.dev/v2/events ',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        workspaceName: 'Acme Cloud',
        workspaceSlug: 'acme-cloud',
        billingEmail: 'finance@acme.dev',
        webhookUrl: 'https://hooks.acme.dev/v2/events',
        retentionDays: 30,
        notificationsEnabled: true,
      });
    }
  });

  it('rejects empty or too-short workspace name', () => {
    const emptyResult = workspaceSettingsSchema.safeParse({
      ...DEFAULT_WORKSPACE_SETTINGS,
      workspaceName: '   ',
    });
    expect(emptyResult.success).toBe(false);

    const shortResult = workspaceSettingsSchema.safeParse({
      ...DEFAULT_WORKSPACE_SETTINGS,
      workspaceName: 'A',
    });
    expect(shortResult.success).toBe(false);
  });

  it('rejects invalid workspace slug formats', () => {
    for (const invalidSlug of ['ab', 'Acme-Eng', 'acme_eng', '-acme', 'acme-', 'acme--eng']) {
      const result = workspaceSettingsSchema.safeParse({
        ...DEFAULT_WORKSPACE_SETTINGS,
        workspaceSlug: invalidSlug,
      });
      expect(result.success).toBe(false);
    }
  });

  it('rejects all reserved workspace slugs', () => {
    for (const reserved of RESERVED_WORKSPACE_SLUGS) {
      const result = workspaceSettingsSchema.safeParse({
        ...DEFAULT_WORKSPACE_SETTINGS,
        workspaceSlug: reserved,
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toMatch(/reserved/i);
      }
    }
  });

  it('rejects invalid billing email', () => {
    const result = workspaceSettingsSchema.safeParse({
      ...DEFAULT_WORKSPACE_SETTINGS,
      billingEmail: 'not-an-email',
    });
    expect(result.success).toBe(false);
  });

  it('requires webhook URL when notifications are enabled and enforces HTTPS', () => {
    const missingWhenEnabled = workspaceSettingsSchema.safeParse({
      ...DEFAULT_WORKSPACE_SETTINGS,
      notificationsEnabled: true,
      webhookUrl: '',
    });
    expect(missingWhenEnabled.success).toBe(false);

    const httpUrl = workspaceSettingsSchema.safeParse({
      ...DEFAULT_WORKSPACE_SETTINGS,
      webhookUrl: 'http://hooks.acme.dev/events',
    });
    expect(httpUrl.success).toBe(false);

    const emptyWhenDisabled = workspaceSettingsSchema.safeParse({
      ...DEFAULT_WORKSPACE_SETTINGS,
      notificationsEnabled: false,
      webhookUrl: '',
    });
    expect(emptyWhenDisabled.success).toBe(true);

    const invalidWhenDisabled = workspaceSettingsSchema.safeParse({
      ...DEFAULT_WORKSPACE_SETTINGS,
      notificationsEnabled: false,
      webhookUrl: 'not-a-url',
    });
    expect(invalidWhenDisabled.success).toBe(false);
  });

  it('rejects non-integer, NaN, or out-of-range retention days', () => {
    for (const retentionDays of [NaN, 0, -5, 366, 14.5]) {
      const result = workspaceSettingsSchema.safeParse({
        ...DEFAULT_WORKSPACE_SETTINGS,
        retentionDays,
      });
      expect(result.success).toBe(false);
    }
  });
});
