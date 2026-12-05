export interface WorkspaceSettings {
  workspaceName: string;
  workspaceSlug: string;
  billingEmail: string;
  webhookUrl: string;
  retentionDays: number;
  notificationsEnabled: boolean;
}

export const RESERVED_WORKSPACE_SLUGS = ['admin', 'api', 'settings', 'billing', 'auth'] as const;
