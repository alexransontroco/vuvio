// @vitest-environment jsdom
import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { scheduleStream, updateScheduledStream, uploadLiveCover, deleteUploadedCover } = vi.hoisted(() => ({
  scheduleStream: vi.fn(),
  updateScheduledStream: vi.fn(),
  uploadLiveCover: vi.fn(),
  deleteUploadedCover: vi.fn(),
}));

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key) => key }) }));
vi.mock('../../services/streamApi.ts', () => ({ scheduleStream, updateScheduledStream }));
vi.mock('../../services/liveCoverUpload.js', () => ({
  LIVE_COVER_TYPES: ['image/jpeg', 'image/png', 'image/webp'],
  LIVE_COVER_MAX_SIZE: 5 * 1024 * 1024,
  uploadLiveCover,
  deleteUploadedCover,
}));

import ScheduleLiveSheet from '../ScheduleLiveSheet.jsx';

function fillRequiredFields(container) {
  fireEvent.change(container.querySelector('input[type="text"]'), { target: { value: 'Recipe event' } });
  const future = new Date(Date.now() + 60 * 60_000);
  fireEvent.change(container.querySelector('input[type="datetime-local"]'), {
    target: { value: new Date(future.getTime() - future.getTimezoneOffset() * 60_000).toISOString().slice(0, 16) },
  });
}

describe('ScheduleLiveSheet submit flow', () => {
  beforeEach(() => {
    scheduleStream.mockReset().mockResolvedValue({ stream: { id: 'local-event-1' } });
    updateScheduledStream.mockReset().mockResolvedValue({ stream: { id: 'local-event-1' } });
    uploadLiveCover.mockReset();
    deleteUploadedCover.mockReset();
  });

  it('schedules without a cover and returns the Firestore stream id', async () => {
    const onScheduled = vi.fn();
    const onClose = vi.fn();
    const { container } = render(<ScheduleLiveSheet onScheduled={onScheduled} onClose={onClose} />);
    fillRequiredFields(container);
    fireEvent.click(container.querySelector('.schedule-sheet__submit'));

    await waitFor(() => expect(scheduleStream).toHaveBeenCalledOnce());
    expect(scheduleStream.mock.calls[0][0]).toMatchObject({ title: 'Recipe event', thumbnailUrl: null });
    expect(uploadLiveCover).not.toHaveBeenCalled();
    expect(onScheduled).toHaveBeenCalledWith({ streamId: 'local-event-1' });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('uploads a selected cover before scheduling', async () => {
    uploadLiveCover.mockResolvedValue({ objectRef: { path: 'live-covers/test' }, url: 'http://127.0.0.1:9199/cover.png' });
    const { container } = render(<ScheduleLiveSheet onScheduled={vi.fn()} onClose={vi.fn()} />);
    fillRequiredFields(container);
    const file = new File(['cover'], 'cover.png', { type: 'image/png' });
    fireEvent.change(container.querySelectorAll('input[type="file"]')[1], { target: { files: [file] } });
    fireEvent.click(container.querySelector('.schedule-sheet__submit'));

    await waitFor(() => expect(scheduleStream).toHaveBeenCalledOnce());
    expect(uploadLiveCover).toHaveBeenCalledWith(file, expect.any(Function), null);
    expect(scheduleStream.mock.calls[0][0].thumbnailUrl).toBe('http://127.0.0.1:9199/cover.png');
  });

  it('shows a readable connection error and keeps the sheet open', async () => {
    scheduleStream.mockRejectedValue(new TypeError('Failed to fetch'));
    const onClose = vi.fn();
    const { container } = render(<ScheduleLiveSheet onScheduled={vi.fn()} onClose={onClose} />);
    fillRequiredFields(container);
    fireEvent.click(container.querySelector('.schedule-sheet__submit'));

    await waitFor(() => expect(container.querySelector('[role="alert"]')?.textContent).toBe('scheduleLive.errors.connectionFailed'));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('keeps the existing event and edits when a replacement cover upload fails', async () => {
    uploadLiveCover.mockRejectedValue(new Error('Firebase Storage: unknown error'));
    const onClose = vi.fn();
    const existingLive = {
      id: 'warren-event-1',
      title: 'Warren event',
      category: 'Cycling',
      environment: 'urban',
      visibility: 'public',
      scheduledStartAt: new Date(Date.now() + 60 * 60_000).toISOString(),
      thumbnailUrl: 'https://storage.local/current-cover.png',
    };
    const { container } = render(<ScheduleLiveSheet existingLive={existingLive} onScheduled={vi.fn()} onClose={onClose} />);
    const title = container.querySelector('input[type="text"]');
    fireEvent.change(title, { target: { value: 'Warren event edited' } });
    const file = new File(['replacement'], 'replacement.png', { type: 'image/png' });
    fireEvent.change(container.querySelectorAll('input[type="file"]')[1], { target: { files: [file] } });
    fireEvent.click(container.querySelector('.schedule-sheet__submit'));

    await waitFor(() => expect(container.querySelector('[role="alert"]')?.textContent).toBe('scheduleLive.errors.coverUploadFailed'));
    expect(title.value).toBe('Warren event edited');
    expect(container.querySelector('.schedule-sheet__cover-picker-preview')?.getAttribute('src')).toBe(existingLive.thumbnailUrl);
    expect(updateScheduledStream).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('does not send an edit request when the existing event has no id', async () => {
    const { container } = render(<ScheduleLiveSheet existingLive={{ title: 'Missing id' }} onScheduled={vi.fn()} onClose={vi.fn()} />);
    fillRequiredFields(container);
    fireEvent.click(container.querySelector('.schedule-sheet__submit'));

    await waitFor(() => expect(container.querySelector('[role="alert"]')?.textContent).toBe('scheduleLive.errors.eventUnavailable'));
    expect(updateScheduledStream).not.toHaveBeenCalled();
    expect(scheduleStream).not.toHaveBeenCalled();
  });

  it('updates the existing event id and keeps its cover when rescheduling without a replacement', async () => {
    const existingLive = {
      id: 'existing-event-42',
      title: 'Existing event',
      category: 'Cycling',
      environment: 'urban',
      visibility: 'public',
      scheduledStartAt: new Date(Date.now() + 60 * 60_000).toISOString(),
      thumbnailUrl: 'https://storage.local/existing-cover.png',
    };
    const onScheduled = vi.fn();
    const onClose = vi.fn();
    updateScheduledStream.mockResolvedValue({ stream: { id: existingLive.id } });
    const { container } = render(<ScheduleLiveSheet existingLive={existingLive} onScheduled={onScheduled} onClose={onClose} />);
    fireEvent.change(container.querySelector('input[type="text"]'), { target: { value: 'Rescheduled event' } });
    const future = new Date(Date.now() + 2 * 60 * 60_000);
    fireEvent.change(container.querySelector('input[type="datetime-local"]'), {
      target: { value: new Date(future.getTime() - future.getTimezoneOffset() * 60_000).toISOString().slice(0, 16) },
    });
    fireEvent.click(container.querySelector('.schedule-sheet__submit'));

    await waitFor(() => expect(updateScheduledStream).toHaveBeenCalledOnce());
    expect(updateScheduledStream.mock.calls[0][0]).toBe(existingLive.id);
    expect(updateScheduledStream.mock.calls[0][1]).toMatchObject({ title: 'Rescheduled event', thumbnailUrl: existingLive.thumbnailUrl });
    expect(onScheduled).toHaveBeenCalledWith({ streamId: existingLive.id });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('switches from edit to create mode without reusing the previous event', async () => {
    const previousLive = {
      id: 'existing-event-42',
      title: 'Existing event',
      category: 'Cycling',
      environment: 'urban',
      visibility: 'public',
      scheduledStartAt: new Date(Date.now() + 60 * 60_000).toISOString(),
      thumbnailUrl: 'https://storage.local/existing-cover.png',
    };
    const onClose = vi.fn();
    const onScheduled = vi.fn();
    const sheet = render(<ScheduleLiveSheet mode="edit" existingLive={previousLive} onScheduled={onScheduled} onClose={onClose} />);

    expect(sheet.container.querySelector('input[type="text"]').value).toBe(previousLive.title);
    fireEvent.click(sheet.container.querySelector('[aria-label="common.close"]'));
    expect(onClose).toHaveBeenCalledOnce();

    sheet.rerender(<ScheduleLiveSheet mode="create" existingLive={previousLive} onScheduled={onScheduled} onClose={onClose} />);
    await waitFor(() => expect(sheet.container.querySelector('input[type="text"]').value).toBe(''));
    expect(sheet.container.querySelector('[role="dialog"]').getAttribute('aria-label')).toBe('scheduleLive.title');
    fillRequiredFields(sheet.container);
    fireEvent.click(sheet.container.querySelector('.schedule-sheet__submit'));

    await waitFor(() => expect(scheduleStream).toHaveBeenCalledOnce());
    expect(updateScheduledStream).not.toHaveBeenCalled();
    expect(scheduleStream.mock.calls[0][0].title).toBe('Recipe event');
    expect(onScheduled).toHaveBeenCalledWith({ streamId: 'local-event-1' });
  });
});
