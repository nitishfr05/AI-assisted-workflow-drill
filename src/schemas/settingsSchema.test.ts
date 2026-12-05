import { describe, expect, it } from 'vitest';
import { RESERVED_WORKSPACE_SLUGS, type WorkspaceSettings } from '../types/settings';
import { workspaceSettingsSchema } from './settingsSchema';

const validSettings: WorkspaceSettings = {
  workspaceName: 'Acme Engineering',
  workspaceSlug: 'acme-eng',
  billingEmail: 'billing@acme.dev',
  webhookUrl: 'https://hooks.acme.dev/events',
  retentionDays: 30,
  notificationsEnabled: true,
};

describe('workspaceSettingsSchema', () => {
  it('accepts valid workspace settings and trims string fields', () => {
    const result = workspaceSettingsSchema.safeParse({
      workspaceName: '  Acme Ops  ',
      workspaceSlug: '  acme-ops  ',
      billingEmail: '  ops@acme.dev  ',
      webhookUrl: '  https://hooks.acme.dev/v1/events  ',
      retentionDays: 30,
      notificationsEnabled: true,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        workspaceName: 'Acme Ops',
        workspaceSlug: 'acme-ops',
        billingEmail: 'ops@acme.dev',
        webhookUrl: 'https://hooks.acme.dev/v1/events',
        retentionDays: 30,
        notificationsEnabled: true,
      });
    }
  });

  describe('workspaceName', () => {
    it('accepts boundary lengths of 3 and 50 characters', () => {
      expect(
        workspaceSettingsSchema.safeParse({ ...validSettings, workspaceName: 'Ops' }).success
      ).toBe(true);
      expect(
        workspaceSettingsSchema.safeParse({
          ...validSettings,
          workspaceName: 'A'.repeat(50),
        }).success
      ).toBe(true);
    });

    it('rejects whitespace-only, under 3 chars, and over 50 chars', () => {
      expect(
        workspaceSettingsSchema.safeParse({ ...validSettings, workspaceName: '   ' }).success
      ).toBe(false);
      expect(
        workspaceSettingsSchema.safeParse({ ...validSettings, workspaceName: 'ab' }).success
      ).toBe(false);
      expect(
        workspaceSettingsSchema.safeParse({
          ...validSettings,
          workspaceName: 'A'.repeat(51),
        }).success
      ).toBe(false);
    });
  });

  describe('workspaceSlug', () => {
    it('accepts boundary lengths of 3 and 40 characters', () => {
      expect(
        workspaceSettingsSchema.safeParse({ ...validSettings, workspaceSlug: 'abc' }).success
      ).toBe(true);
      expect(
        workspaceSettingsSchema.safeParse({
          ...validSettings,
          workspaceSlug: 'a'.repeat(40),
        }).success
      ).toBe(true);
    });

    it('rejects invalid formats, lengths, and reserved slugs', () => {
      const invalidSlugs = [
        'ab',
        'a'.repeat(41),
        'acme--ops',
        '-acme',
        'acme-',
        'Acme',
        'acme_ops',
        ...RESERVED_WORKSPACE_SLUGS,
      ];

      for (const workspaceSlug of invalidSlugs) {
        const result = workspaceSettingsSchema.safeParse({ ...validSettings, workspaceSlug });
        expect(result.success).toBe(false);
      }
    });
  });

  describe('billingEmail', () => {
    it('rejects invalid email addresses', () => {
      expect(
        workspaceSettingsSchema.safeParse({ ...validSettings, billingEmail: '' }).success
      ).toBe(false);
      expect(
        workspaceSettingsSchema.safeParse({ ...validSettings, billingEmail: 'not-an-email' })
          .success
      ).toBe(false);
    });
  });

  describe('webhookUrl and notificationsEnabled', () => {
    it('requires webhookUrl when notificationsEnabled is true', () => {
      expect(
        workspaceSettingsSchema.safeParse({
          ...validSettings,
          notificationsEnabled: true,
          webhookUrl: '',
        }).success
      ).toBe(false);

      expect(
        workspaceSettingsSchema.safeParse({
          ...validSettings,
          notificationsEnabled: true,
          webhookUrl: '   ',
        }).success
      ).toBe(false);
    });

    it('allows empty webhookUrl when notificationsEnabled is false', () => {
      const result = workspaceSettingsSchema.safeParse({
        ...validSettings,
        notificationsEnabled: false,
        webhookUrl: '   ',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.webhookUrl).toBe('');
      }
    });

    it('rejects non-https protocols, malformed URLs, missing hostnames, and embedded credentials regardless of toggle', () => {
      const badUrls = [
        'http://hooks.acme.dev/events',
        'javascript:alert(1)',
        'not-a-url',
        'https:///path',
        'https://user:pass@hooks.acme.dev/events',
        'https://user@hooks.acme.dev/events',
        'https://:pass@hooks.acme.dev/events',
      ];

      for (const webhookUrl of badUrls) {
        expect(
          workspaceSettingsSchema.safeParse({
            ...validSettings,
            notificationsEnabled: true,
            webhookUrl,
          }).success
        ).toBe(false);

        expect(
          workspaceSettingsSchema.safeParse({
            ...validSettings,
            notificationsEnabled: false,
            webhookUrl,
          }).success
        ).toBe(false);
      }
    });
  });

  describe('retentionDays', () => {
    it('accepts whole numbers between 7 and 365 inclusive', () => {
      expect(
        workspaceSettingsSchema.safeParse({ ...validSettings, retentionDays: 7 }).success
      ).toBe(true);
      expect(
        workspaceSettingsSchema.safeParse({ ...validSettings, retentionDays: 365 }).success
      ).toBe(true);
    });

    it('rejects out-of-range numbers, decimals, NaN, and non-numbers', () => {
      for (const retentionDays of [6, 366, 14.5, Number.NaN, '', undefined]) {
        expect(
          workspaceSettingsSchema.safeParse({ ...validSettings, retentionDays }).success
        ).toBe(false);
      }
    });
  });
});
