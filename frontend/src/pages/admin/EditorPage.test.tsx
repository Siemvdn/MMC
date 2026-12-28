import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ToastProvider } from '../../components/ui/ToastProvider';
import { fetchContent, saveContent } from '../../services/adminApi';
import type { AdminContentResponse } from '../../types/adminContent';
import { EditorPage } from './EditorPage';

vi.mock('../../services/adminApi', () => ({
  fetchContent: vi.fn(),
  saveContent: vi.fn(),
  restoreContent: vi.fn(),
}));
vi.mock('./PreviewPane', () => ({ PreviewPane: () => null }));
vi.mock('../../hooks/useWideScreen', () => ({ useWideScreen: () => true }));

function response(heading: string): AdminContentResponse {
  return {
    page: 'home',
    content: {
      meta: { title: 'Home', description: '' },
      sections: [
        {
          type: 'prose',
          background: 'light',
          heading,
          text: 'Een tekst.',
          image: null,
          imageAlt: '',
          imagePosition: 'right',
          actions: [],
        },
      ],
    },
    hasPreviousVersion: false,
    limits: {},
    choices: {},
  } as unknown as AdminContentResponse;
}

function renderEditor(): void {
  render(
    <ToastProvider>
      <EditorPage
        username="beheerder"
        csrfToken="token"
        onSessionChange={vi.fn()}
        onLogout={vi.fn()}
      />
    </ToastProvider>,
  );
}

beforeEach(() => {
  vi.mocked(fetchContent).mockResolvedValue(response('Eerste kop'));
  vi.mocked(saveContent).mockReset();
});

describe('de knop Opslaan', () => {
  it('is te gebruiken voordat er iets gewijzigd is', async () => {
    renderEditor();

    const button = await screen.findByRole<HTMLButtonElement>('button', { name: 'Opslaan' });

    expect(button.disabled).toBe(false);
    expect(screen.queryByText('Nog niet opgeslagen wijzigingen')).toBeNull();
  });

  it('zegt of er nog iets op te slaan is', async () => {
    vi.mocked(saveContent).mockResolvedValue(response('Tweede kop'));
    renderEditor();

    fireEvent.change(await screen.findByDisplayValue('Eerste kop'), {
      target: { value: 'Tweede kop' },
    });
    expect(screen.getByText('Nog niet opgeslagen wijzigingen')).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Opslaan' }));

    expect(await screen.findByText(/^Opgeslagen om/)).not.toBeNull();
    expect(screen.queryByText('Nog niet opgeslagen wijzigingen')).toBeNull();
  });
});
