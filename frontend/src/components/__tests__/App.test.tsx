import { render, screen, waitFor } from '@testing-library/react';

import App from '../../App';

const mockInitialize = vi.fn();

vi.mock('../../store/authStore', () => ({
  useAuthStore: vi.fn((selector: (state: { initialize: () => void }) => unknown) =>
    selector({ initialize: mockInitialize }),
  ),
}));

vi.mock('../../routes', () => ({
  default: () => <div>Router Content</div>,
}));

describe('App', () => {
  beforeEach(() => {
    mockInitialize.mockClear();
  });

  it('boots application shell and triggers auth initialization', async () => {
    render(<App />);

    await waitFor(() => expect(mockInitialize).toHaveBeenCalledTimes(1));
    expect(screen.getByText('Router Content')).toBeInTheDocument();
  });
});

