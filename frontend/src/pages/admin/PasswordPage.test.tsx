import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ToastProvider } from '../../components/ui/ToastProvider';
import { changePassword } from '../../services/adminApi';
import { ApiError } from '../../services/apiClient';
import { PasswordPage } from './PasswordPage';

vi.mock('../../services/adminApi', () => ({ changePassword: vi.fn() }));

const NEW_SESSION = { loggedIn: true, username: 'beheerder', csrfToken: 'nieuw-token' };

function renderPage() {
  const onChanged = vi.fn();
  render(
    <ToastProvider>
      <PasswordPage username="beheerder" csrfToken="token" onChanged={onChanged} />
    </ToastProvider>,
  );

  return onChanged;
}

function fill(current: string, next: string, repeated: string): void {
  fireEvent.change(screen.getByLabelText('Huidig wachtwoord'), { target: { value: current } });
  fireEvent.change(screen.getByLabelText(/^Nieuw wachtwoord \(/), { target: { value: next } });
  fireEvent.change(screen.getByLabelText('Nieuw wachtwoord nog een keer'), {
    target: { value: repeated },
  });
}

function submit(): void {
  fireEvent.click(screen.getByRole('button', { name: 'Wachtwoord wijzigen' }));
}

beforeEach(() => {
  vi.mocked(changePassword).mockReset();
});

describe('PasswordPage', () => {
  it('wijzigt het wachtwoord, geeft de nieuwe sessie door en maakt de vakken leeg', async () => {
    vi.mocked(changePassword).mockResolvedValue(NEW_SESSION);
    const onChanged = renderPage();

    fill('oud-wachtwoord', 'een nieuw wachtwoord', 'een nieuw wachtwoord');
    submit();

    await waitFor(() => {
      expect(onChanged).toHaveBeenCalledWith(NEW_SESSION);
    });
    expect(changePassword).toHaveBeenCalledWith('oud-wachtwoord', 'een nieuw wachtwoord', 'token');
    expect(screen.getByText('Uw wachtwoord is gewijzigd.')).not.toBeNull();
    expect(screen.getByLabelText<HTMLInputElement>('Huidig wachtwoord').value).toBe('');
  });

  it('verstuurt niets als de twee nieuwe wachtwoorden verschillen', () => {
    renderPage();

    fill('oud-wachtwoord', 'een nieuw wachtwoord', 'een nieuw wachtwoort');
    submit();

    expect(screen.getByText(/niet hetzelfde als het nieuwe wachtwoord/)).not.toBeNull();
    expect(changePassword).not.toHaveBeenCalled();
  });

  it('verstuurt niets als het nieuwe wachtwoord te kort is', () => {
    renderPage();

    fill('oud-wachtwoord', 'te kort', 'te kort');
    submit();

    expect(screen.getByText(/Nog te kort/)).not.toBeNull();
    expect(changePassword).not.toHaveBeenCalled();
  });

  it('toont de melding van de server en houdt de invoer vast', async () => {
    vi.mocked(changePassword).mockRejectedValue(
      new ApiError('Het huidige wachtwoord klopt niet. Nog 4 pogingen.', 'VALIDATION_ERROR', 400),
    );
    const onChanged = renderPage();

    fill('fout', 'een nieuw wachtwoord', 'een nieuw wachtwoord');
    submit();

    expect(await screen.findByText(/Nog 4 pogingen/)).not.toBeNull();
    expect(onChanged).not.toHaveBeenCalled();
    expect(screen.getByLabelText<HTMLInputElement>(/^Nieuw wachtwoord \(/).value).toBe(
      'een nieuw wachtwoord',
    );
  });

  it('verbergt de wachtwoorden tot je ze zelf laat zien', () => {
    renderPage();
    const field = screen.getByLabelText<HTMLInputElement>('Huidig wachtwoord');

    expect(field.type).toBe('password');
    fireEvent.click(screen.getByLabelText('Laat zien wat ik typ'));
    expect(field.type).toBe('text');
  });
});
