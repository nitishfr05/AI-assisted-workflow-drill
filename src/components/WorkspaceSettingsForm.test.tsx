import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import * as settingsService from '../services/settingsService';
import { DEFAULT_WORKSPACE_SETTINGS } from '../services/settingsService';

describe('WorkspaceSettingsForm integration', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows a loading status on initial load and recovers from a failed load via Retry', async () => {
    const fetchSpy = vi
      .spyOn(settingsService, 'fetchWorkspaceSettings')
      .mockRejectedValueOnce(new Error('Network unavailable'))
      .mockResolvedValueOnce({ ...DEFAULT_WORKSPACE_SETTINGS });

    const user = userEvent.setup();
    render(<App />);

    const loadingStatus = screen.getByRole('status');
    expect(loadingStatus).toHaveAttribute('aria-live', 'polite');
    expect(loadingStatus).toHaveTextContent(/loading workspace settings/i);

    const loadAlert = await screen.findByRole('alert');
    expect(loadAlert).toHaveTextContent(/network unavailable/i);

    await user.click(screen.getByRole('button', { name: /retry/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/workspace name/i)).toHaveValue(
        DEFAULT_WORKSPACE_SETTINGS.workspaceName
      );
    });
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('exposes required accessibility attributes on controls and feedback regions', async () => {
    vi.spyOn(settingsService, 'fetchWorkspaceSettings').mockResolvedValue({
      ...DEFAULT_WORKSPACE_SETTINGS,
    });

    render(<App />);

    const nameInput = await screen.findByLabelText(/workspace name/i);
    const slugInput = screen.getByLabelText(/workspace slug/i);
    const emailInput = screen.getByLabelText(/billing email/i);
    const notificationsCheckbox = screen.getByLabelText(/enable webhook notifications/i);
    const webhookInput = screen.getByLabelText(/webhook url/i);
    const retentionInput = screen.getByLabelText(/audit log retention/i);

    for (const control of [
      nameInput,
      slugInput,
      emailInput,
      notificationsCheckbox,
      webhookInput,
      retentionInput,
    ]) {
      expect(control).toHaveAttribute('aria-invalid', 'false');
      expect(control.getAttribute('aria-describedby')).toBeTruthy();
    }
  });

  it('shows validation errors with role="alert" and focuses the first invalid field on submit', async () => {
    vi.spyOn(settingsService, 'fetchWorkspaceSettings').mockResolvedValue({
      ...DEFAULT_WORKSPACE_SETTINGS,
    });

    const user = userEvent.setup();
    render(<App />);

    const nameInput = await screen.findByLabelText(/workspace name/i);
    const slugInput = screen.getByLabelText(/workspace slug/i);
    const saveButton = screen.getByRole('button', { name: /save changes/i });

    await user.clear(nameInput);
    await user.clear(slugInput);
    await user.type(slugInput, 'admin');
    await user.click(saveButton);

    await waitFor(() => {
      expect(nameInput).toHaveAttribute('aria-invalid', 'true');
      expect(slugInput).toHaveAttribute('aria-invalid', 'true');
    });

    expect(nameInput).toHaveFocus();

    const alerts = screen.getAllByRole('alert');
    expect(alerts.some((el) => /at least 3 characters/i.test(el.textContent ?? ''))).toBe(true);
    expect(alerts.some((el) => /reserved/i.test(el.textContent ?? ''))).toBe(true);

    const nameDescribedBy = nameInput.getAttribute('aria-describedby') ?? '';
    expect(nameDescribedBy).toContain('workspaceName-hint');
    expect(nameDescribedBy).toContain('workspaceName-error');
  });

  it('re-validates webhookUrl immediately in both directions when notificationsEnabled toggles', async () => {
    vi.spyOn(settingsService, 'fetchWorkspaceSettings').mockResolvedValue({
      ...DEFAULT_WORKSPACE_SETTINGS,
      notificationsEnabled: false,
      webhookUrl: '',
    });

    const user = userEvent.setup();
    render(<App />);

    const notificationsCheckbox = await screen.findByLabelText(/enable webhook notifications/i);
    const webhookInput = screen.getByLabelText(/webhook url/i);

    expect(notificationsCheckbox).not.toBeChecked();
    expect(webhookInput).toHaveAttribute('aria-invalid', 'false');

    // Toggle ON with empty webhookUrl -> surfaces required error immediately
    await user.click(notificationsCheckbox);
    await waitFor(() => {
      expect(webhookInput).toHaveAttribute('aria-invalid', 'true');
    });
    expect(screen.getByRole('alert')).toHaveTextContent(
      /webhook url is required when notifications are enabled/i
    );

    // Toggle OFF -> clears required error immediately
    await user.click(notificationsCheckbox);
    await waitFor(() => {
      expect(webhookInput).toHaveAttribute('aria-invalid', 'false');
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('saves trimmed values, clears isDirty and beforeunload, and clears stale Saved banner on next edit', async () => {
    vi.spyOn(settingsService, 'fetchWorkspaceSettings').mockResolvedValue({
      ...DEFAULT_WORKSPACE_SETTINGS,
    });
    const updateSpy = vi.spyOn(settingsService, 'updateWorkspaceSettings');

    const user = userEvent.setup();
    render(<App />);

    const nameInput = await screen.findByLabelText(/workspace name/i);
    const saveButton = screen.getByRole('button', { name: /save changes/i });
    const resetButton = screen.getByRole('button', { name: /reset/i });

    expect(saveButton).toBeDisabled();
    expect(resetButton).toBeDisabled();

    await user.clear(nameInput);
    await user.type(nameInput, '  Acme Ops  ');

    expect(screen.getByText(/unsaved changes/i)).toBeInTheDocument();
    expect(saveButton).toBeEnabled();
    expect(resetButton).toBeEnabled();

    // Verify beforeunload prevents navigation while dirty
    const dirtyBeforeUnload = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(dirtyBeforeUnload);
    expect(dirtyBeforeUnload.defaultPrevented).toBe(true);

    await user.click(saveButton);

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/workspace settings saved/i);
    });

    expect(updateSpy).toHaveBeenCalledWith({
      ...DEFAULT_WORKSPACE_SETTINGS,
      workspaceName: 'Acme Ops',
    });
    expect(nameInput).toHaveValue('Acme Ops');
    expect(saveButton).toBeDisabled();
    expect(resetButton).toBeDisabled();
    expect(screen.queryByText(/unsaved changes/i)).not.toBeInTheDocument();

    // beforeunload is cleaned up after save
    const cleanBeforeUnload = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(cleanBeforeUnload);
    expect(cleanBeforeUnload.defaultPrevented).toBe(false);

    // Editing after save clears stale Saved banner so it never coexists with Unsaved changes
    await user.type(nameInput, ' Team');
    expect(screen.getByText(/unsaved changes/i)).toBeInTheDocument();
    expect(screen.queryByText(/workspace settings saved/i)).not.toBeInTheDocument();
  });

  it('shows an error banner and preserves user input when updateWorkspaceSettings rejects (fail-test)', async () => {
    vi.spyOn(settingsService, 'fetchWorkspaceSettings').mockResolvedValue({
      ...DEFAULT_WORKSPACE_SETTINGS,
    });

    const user = userEvent.setup();
    render(<App />);

    const nameInput = await screen.findByLabelText(/workspace name/i);
    const slugInput = screen.getByLabelText(/workspace slug/i);

    await user.clear(nameInput);
    await user.type(nameInput, 'Acme Failure Check');
    await user.clear(slugInput);
    await user.type(slugInput, 'fail-test');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/simulated network failure/i);

    expect(nameInput).toHaveValue('Acme Failure Check');
    expect(slugInput).toHaveValue('fail-test');
    expect(screen.getByText(/unsaved changes/i)).toBeInTheDocument();
  });

  it('restores loaded values and clears status banners when Reset is clicked', async () => {
    vi.spyOn(settingsService, 'fetchWorkspaceSettings').mockResolvedValue({
      ...DEFAULT_WORKSPACE_SETTINGS,
    });

    const user = userEvent.setup();
    render(<App />);

    const nameInput = await screen.findByLabelText(/workspace name/i);
    const slugInput = screen.getByLabelText(/workspace slug/i);
    const resetButton = screen.getByRole('button', { name: /reset/i });

    await user.clear(nameInput);
    await user.type(nameInput, 'Temporary Name');
    await user.clear(slugInput);
    await user.type(slugInput, 'fail-test');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await screen.findByRole('alert');

    await user.click(resetButton);

    expect(nameInput).toHaveValue(DEFAULT_WORKSPACE_SETTINGS.workspaceName);
    expect(slugInput).toHaveValue(DEFAULT_WORKSPACE_SETTINGS.workspaceSlug);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByText(/unsaved changes/i)).not.toBeInTheDocument();
    expect(resetButton).toBeDisabled();
  });

  it('cleans up beforeunload on unmount and safely ignores late fetch resolution after unmount', async () => {
    let resolveFetch!: (value: typeof DEFAULT_WORKSPACE_SETTINGS) => void;
    vi.spyOn(settingsService, 'fetchWorkspaceSettings').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve;
        })
    );

    const { unmount } = render(<App />);
    unmount();

    resolveFetch({ ...DEFAULT_WORKSPACE_SETTINGS });
    await Promise.resolve();

    vi.restoreAllMocks();

    vi.spyOn(settingsService, 'fetchWorkspaceSettings').mockResolvedValue({
      ...DEFAULT_WORKSPACE_SETTINGS,
    });
    const user = userEvent.setup();
    const view = render(<App />);

    const nameInput = await screen.findByLabelText(/workspace name/i);
    await user.type(nameInput, ' Updated');

    const dirtyBeforeUnload = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(dirtyBeforeUnload);
    expect(dirtyBeforeUnload.defaultPrevented).toBe(true);

    view.unmount();

    const afterUnmountBeforeUnload = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(afterUnmountBeforeUnload);
    expect(afterUnmountBeforeUnload.defaultPrevented).toBe(false);
  });
});
