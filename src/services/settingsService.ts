import type { WorkspaceSettings } from '../types/settings';

const STORAGE_KEY = 'acme_workspace_settings_v1';

export const DEFAULT_WORKSPACE_SETTINGS: WorkspaceSettings = {
  workspaceName: 'Acme Engineering',
  workspaceSlug: 'acme-eng',
  billingEmail: 'billing@acme.dev',
  webhookUrl: 'https://hooks.acme.dev/events',
  retentionDays: 30,
  notificationsEnabled: true,
};

export async function fetchWorkspaceSettings(): Promise<WorkspaceSettings> {
  await new Promise((resolve) => setTimeout(resolve, 120));
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return { ...DEFAULT_WORKSPACE_SETTINGS };
  }
  try {
    return { ...DEFAULT_WORKSPACE_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_WORKSPACE_SETTINGS };
  }
}

export async function updateWorkspaceSettings(
  next: WorkspaceSettings
): Promise<WorkspaceSettings> {
  await new Promise((resolve) => setTimeout(resolve, 180));
  if (next.workspaceSlug === 'fail-test') {
    throw new Error('Server rejected workspace update (simulated network failure).');
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return { ...next };
}
