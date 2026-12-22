// @vitest-environment jsdom
import React from 'react';
import { fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key) => key }) }));

import LiveCoverImage from '../LiveCoverImage.jsx';

describe('LiveCoverImage', () => {
  afterEach(() => vi.restoreAllMocks());

  it('shows a styled accessible fallback and reports the failed source without its download token', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const source = '/__firebase_storage/v0/b/demo-vuvio-local.appspot.com/o/live-covers%2Fuid%2Fcover.png?alt=media&token=secret-token';
    const { container, getByRole } = render(<LiveCoverImage src={source} alt="Recipe cover" />);

    fireEvent.error(container.querySelector('img'));

    const fallback = getByRole('img', { name: 'common.imageLoadFailed' });
    expect(fallback.dataset.coverError).toBe('load-failed');
    expect(fallback.dataset.coverSource).not.toContain('secret-token');
    expect(error).toHaveBeenCalledWith('[live-cover] Image request failed', {
      source: expect.stringContaining('/__firebase_storage/v0/b/demo-vuvio-local.appspot.com/'),
    });
  });
});
