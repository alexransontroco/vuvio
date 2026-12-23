import { describe, expect, it } from 'vitest';
import { liveThumbnailUrl } from '../liveCoverUrl.js';

describe('liveThumbnailUrl', () => {
  it('uses the thumbnail from this live recording when ready', () => {
    expect(liveThumbnailUrl({
      status: 'ended',
      recordingStatus: 'ready',
      replayUrl: 'https://stream.example/replay.m3u8',
      replayThumbnailUrl: 'https://stream.example/replay-thumbnail.jpg',
      image: '/assets/demo/bicycle.jpg',
    })).toBe('https://stream.example/replay-thumbnail.jpg');
  });

  it('does not use a demo or event image for an ended live without a replay thumbnail', () => {
    expect(liveThumbnailUrl({
      status: 'completed',
      recordingStatus: 'processing',
      image: '/assets/demo/bicycle.jpg',
      coverImageUrl: 'https://storage.example/event-cover.jpg',
    })).toBeNull();
  });

  it('keeps the selected cover for a scheduled event', () => {
    expect(liveThumbnailUrl({
      status: 'scheduled',
      coverImageUrl: 'https://storage.example/event-cover.jpg',
      image: '/assets/demo/bicycle.jpg',
    })).toBe('https://storage.example/event-cover.jpg');
  });
});
