// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const messaging = vi.hoisted(() => ({
  cacheProfile: vi.fn(),
  getConversations: vi.fn(() => []),
  getMessageLive: vi.fn(() => null),
  getOrCreateConversation: vi.fn(async () => ({ id: 'existing-conv-1' })),
  getOtherParticipant: vi.fn(),
  getUnreadConversationCount: vi.fn(() => 0),
  searchConversations: vi.fn(() => []),
  searchUsers: vi.fn(async () => [{ id: 'creator-42', name: 'Camille', username: 'camille', avatar: '/avatar.png', profession: 'Guide' }]),
  subscribeToMessaging: vi.fn(() => () => {}),
}));

vi.mock('../../services/messagingService.js', () => messaging);
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key) => key }) }));

import MessagesPage from '../MessagesPage.jsx';

function RouteProbe() {
  return <output data-testid="route">{useLocation().pathname}</output>;
}

describe('MessagesPage recipient search', () => {
  beforeEach(() => {
    cleanup();
    Object.values(messaging).forEach((value) => value.mockClear?.());
    messaging.getOrCreateConversation.mockResolvedValue({ id: 'existing-conv-1' });
    messaging.searchUsers.mockResolvedValue([{ id: 'creator-42', name: 'Camille', username: 'camille', avatar: '/avatar.png', profession: 'Guide' }]);
  });
  afterEach(() => cleanup());

  it('links the avatar and name to the public profile and reuses the existing conversation', async () => {
    render(<MemoryRouter><MessagesPage /><RouteProbe /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'messages.newConversation' }));
    fireEvent.change(screen.getByPlaceholderText('messages.searchByNameOrUsername'), { target: { value: 'cam' } });

    const profileLink = await screen.findByRole('link', { name: /Camille/ }, { timeout: 1500 });
    expect(profileLink.getAttribute('href')).toBe('/profile/creator-42');
    expect(profileLink.querySelector('img')?.getAttribute('src')).toBe('/avatar.png');

    fireEvent.click(screen.getByRole('button', { name: 'common.sendMessage' }));
    await waitFor(() => expect(messaging.getOrCreateConversation).toHaveBeenCalledWith('creator-42'));
    await waitFor(() => expect(screen.getByTestId('route').textContent).toBe('/messages/existing-conv-1'));
  }, 15000);

  it('ignores a stale slower search response while typing quickly', async () => {
    messaging.searchUsers
      .mockImplementationOnce(() => new Promise((resolve) => setTimeout(() => resolve([{ id: 'old', name: 'Old Result', username: 'old' }]), 180)))
      .mockResolvedValueOnce([{ id: 'new', name: 'New Result', username: 'new', avatar: '/new.png' }]);

    render(<MemoryRouter><MessagesPage /><RouteProbe /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'messages.newConversation' }));
    const input = screen.getByPlaceholderText('messages.searchByNameOrUsername');
    fireEvent.change(input, { target: { value: 'old' } });
    await waitFor(() => expect(messaging.searchUsers).toHaveBeenCalledWith('old'));
    fireEvent.change(input, { target: { value: 'new' } });

    expect(await screen.findByRole('link', { name: /New Result/ })).toBeTruthy();
    await new Promise((resolve) => setTimeout(resolve, 220));
    expect(screen.queryByRole('link', { name: /Old Result/ })).toBeNull();
  });
});
