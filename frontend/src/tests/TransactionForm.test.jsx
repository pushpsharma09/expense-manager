
import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import TransactionForm from '../components/TransactionForm';
import api from '../api';

vi.mock('../api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn()
  }
}));

describe('TransactionForm Component', () => {
  const account = {
    _id: 'account123',
    name: 'Cash'
  };

  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockResolvedValue({
      data: [account]
    });
  });

  test('should render transaction form fields', async () => {
    render(
      <TransactionForm
        onSaved={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    expect(
      screen.getByRole('heading', { name: 'Add transaction' })
    ).toBeInTheDocument();

    expect(screen.getByLabelText('Amount')).toBeInTheDocument();
    expect(screen.getByLabelText('Type')).toBeInTheDocument();
    expect(screen.getByLabelText('Category')).toBeInTheDocument();

    expect(await screen.findByRole('option', { name: 'Cash' }))
      .toBeInTheDocument();
  });

  test('should submit a new transaction successfully', async () => {
    const onSaved = vi.fn();

    api.post.mockResolvedValue({
      data: { message: 'Transaction created' }
    });

    render(
      <TransactionForm
        onSaved={onSaved}
        onCancel={vi.fn()}
      />
    );

    fireEvent.change(screen.getByLabelText('Amount'), {
      target: { value: '500' }
    });

    await screen.findByRole('option', { name: 'Cash' });

    fireEvent.click(
      screen.getByRole('button', { name: 'Save transaction' })
    );

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        '/transactions',
        expect.objectContaining({
          amount: '500',
          type: 'Expense',
          category: 'Food',
          account: 'account123'
        })
      );

      expect(onSaved).toHaveBeenCalled();
    });
  });

  test('should call onCancel when cancel button is clicked', async () => {
  const onCancel = vi.fn();

  render(
    <TransactionForm
      onSaved={vi.fn()}
      onCancel={onCancel}
    />
  );

  await screen.findByRole('option', { name: 'Cash' });

  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

  expect(onCancel).toHaveBeenCalled();
});
});
