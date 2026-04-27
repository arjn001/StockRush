import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, test, expect } from 'vitest';
import NotFoundPage from '../../../client/src/pages/NotFoundPage';
import ConfirmOrderModal from '../../../client/src/components/ConfirmOrderModal';

// Test 1: NotFoundPage renders 404 message
describe('NotFoundPage', () => {
  test('renders Page Not Found message', () => {
    render(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>
    );
    expect(screen.getByText('Page Not Found')).toBeInTheDocument();
  });
});

// Test 2: NotFoundPage has a back to dashboard link
describe('NotFoundPage navigation', () => {
  test('renders Back to Dashboard link', () => {
    render(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>
    );
    expect(screen.getByText('Back to Dashboard')).toBeInTheDocument();
  });
});

// Test 3: ConfirmOrderModal does not render when closed
describe('ConfirmOrderModal', () => {
  test('does not render when isOpen is false', () => {
    render(
      <ConfirmOrderModal
        isOpen={false}
        side="buy"
        symbol="AAPL"
        dollars="100"
        quantity={0.37}
        currentPrice={270}
        loading={false}
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    );
    expect(screen.queryByText('Confirm Order')).not.toBeInTheDocument();
  });
});