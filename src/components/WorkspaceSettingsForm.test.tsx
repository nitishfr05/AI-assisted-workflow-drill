import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import * as settingsService from '../services/settingsService';
import { DEFAULT_WORKSPACE_SETTINGS } from '../services/settingsService';

describe('WorkspaceSettingsForm', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('loads and displays persisted workspace settings', async () => {
    render(<App />);

    expect(screen.getByText(/loading workspace settings/i)).toBeInTheDocument();

    const nameInput = await screen.findByLabelText(/workspace name/i);
    expect(nameInput).toHaveValue(DEFAULT_WORKSPACE_SETTINGS.workspaceName);
    expect(screen.getByLabelText(/workspace slug/i)).toHaveValue(
      DEFAULT_WORKSPACE_SETTINGS.workspaceSlug
    );
    expect(screen.getByLabelText(/billing email/i)).toHaveValue(
      DEFAULT_WORKSPACE_SETTINGS.billingEmail
    );
    expect(screen.getByLabelText(/webhook url/i)).toHaveValue(
      DEFAULT_WORKSPACE_SETTINGS.webhookUrl
    );
    expect(screen.getByLabelText(/audit retention/i)).toHaveValue(
      DEFAULT_WORKSPACE_SETTINGS.retentionDays
    );
    expect(screen.getByLabelText(/enable webhook notifications/i)).toBeChecked();
  });

  it('displays validation errors for invalid inputs and blocks submission', async () => {
    const user = userEvent.setup();
    const updateSpy = vi.spyOn(settingsService, 'updateWorkspaceSettings');

    render(<App />);
    const slugInput = await screen.findByLabelText(/workspace slug/i);
    const emailInput = screen.getByLabelText(/billing email/i);
    const retentionInput = screen.getByLabelText(/audit retention/i);

    await user.clear(slugInput);
    await user.type(slugInput, 'admin');

    await user.clear(emailInput);
    await user.type(emailInput, 'bad-email');

    await user.clear(retentionInput);
    await user.type(retentionInput, '500');

    await user.click(screen.getByRole('button', { name: /save settings/i }));

    expect(await screen.findByText(/slug is reserved/i)).toBeInTheDocument();
    expect(screen.getByText(/valid billing email/i)).toBeInTheDocument();
    expect(screen.getByText(/cannot exceed 365 days/i)).toBeInTheDocument();
    expect(updateSpy).not.toHaveBeenCalled();
  });

  it('clears webhook URL required error when notifications are disabled', async () => {
    const user = userEvent.setup();
    render(<App />);

    const webhookInput = await screen.findByLabelText(/webhook url/i);
    const notificationsCheckbox = screen.getByLabelText(/enable webhook notifications/i);

    await user.clear(webhookInput);
    await user.click(screen.getByRole('button', { name: /save settings/i }));

    expect(
      await screen.findByText(/webhook url is required when notifications are enabled/i)
    ).toBeInTheDocument();

    await user.click(notificationsCheckbox);

    await waitFor(() => {
      expect(
        screen.queryByText(/webhook url is required when notifications are enabled/i)
      ).not.toBeInTheDocument();
    });
  });

  it('saves valid changes and persists them to localStorage', async () => {
    const user = userEvent.setup();
    render(<App />);

    const nameInput = await screen.findByLabelText(/workspace name/i);
    const retentionInput = screen.getByLabelText(/audit retention/i);

    await user.clear(nameInput);
    await user.type(nameInput, 'Acme Platform');

    await user.clear(retentionInput);
    await user.type(retentionInput, '90');

    await user.click(screen.getByRole('button', { name: /save settings/i }));

    expect(
      await screen.findByText(/workspace settings saved successfully/i)
    ).toBeInTheDocument();

    expect(screen.getByRole('button', { name: /save settings/i })).toBeDisabled();

    const stored = JSON.parse(localStorage.getItem('acme_workspace_settings_v1') ?? '{}');
    expect(stored.workspaceName).toBe('Acme Platform');
    expect(stored.retentionDays).toBe(90);
  });

  it('displays server error message when update fails', async () => {
    const user = userEvent.setup();
    render(<App />);

    const slugInput = await screen.findByLabelText(/workspace slug/i);
    await user.clear(slugInput);
    await user.type(slugInput, 'fail-test');

    await user.click(screen.getByRole('button', { name: /save settings/i }));

    expect(
      await screen.findByText(/server rejected workspace update/i)
    ).toBeInTheDocument();
    expect(slugInput).toHaveValue('fail-test');
  });

  it('resets modified fields back to loaded values', async () => {
    const user = userEvent.setup();
    render(<App />);

    const nameInput = await screen.findByLabelText(/workspace name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Temporary Name');
    expect(nameInput).toHaveValue('Temporary Name');

    await user.click(screen.getByRole('button', { name: /reset/i }));
    expect(nameInput).toHaveValue(DEFAULT_WORKSPACE_SETTINGS.workspaceName);
    expect(screen.getByRole('button', { name: /reset/i })).toBeDisabled();
  });

  it('shows retry UI when initial fetch fails and recovers on retry', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi
      .spyOn(settingsService, 'fetchWorkspaceSettings')
      .mockRejectedValueOnce(new Error('Network offline'))
      .mockResolvedValueOnce(DEFAULT_WORKSPACE_SETTINGS);

    render(<App />);

    expect(await screen.findByText(/network offline/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /retry/i }));

    expect(await screen.findByLabelText(/workspace name/i)).toHaveValue(
      DEFAULT_WORKSPACE_SETTINGS.workspaceName
    );
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});
