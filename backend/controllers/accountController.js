
import mongoose from 'mongoose';
import { Account, Transaction } from '../models/index.js';

// GET all accounts with income, expenses and balance.
export const getAccounts = async (req, res) => {
  const userId = req.user._id;

  const [accounts, totals] = await Promise.all([
    Account.find({ user: userId }).lean(),

    Transaction.aggregate([
      {
        $match: {
          user: new mongoose.Types.ObjectId(String(userId))
        }
      },
      {
        $group: {
          _id: {
            account: '$account',
            type: '$type'
          },
          total: { $sum: '$amount' }
        }
      }
    ])
  ]);

  // Store account totals for efficient lookup.
  const accountTotals = new Map();

  for (const item of totals) {
    const accountId = String(item._id.account);

    if (!accountTotals.has(accountId)) {
      accountTotals.set(accountId, {
        income: 0,
        expenses: 0
      });
    }

    const account = accountTotals.get(accountId);

    if (item._id.type === 'Income') {
      account.income = item.total;
    } else if (item._id.type === 'Expense') {
      account.expenses = item.total;
    }
  }

  const result = accounts.map((account) => {
    const totals = accountTotals.get(String(account._id)) || {
      income: 0,
      expenses: 0
    };

    return {
      ...account,
      income: totals.income,
      expenses: totals.expenses,
      balance: totals.income - totals.expenses
    };
  });

  res.json(result);
};

// CREATE a new account.
export const createAccount = async (req, res) => {
  const { name, type } = req.body;

  const existingAccount = await Account.findOne({
    user: req.user._id,
    name: name.trim()
  });

  if (existingAccount) {
    return res.status(409).json({
      message: 'An account with this name already exists'
    });
  }

  const account = await Account.create({
    user: req.user._id,
    name: name.trim(),
    type
  });

  res.status(201).json(account);
};

// UPDATE an existing account.
export const updateAccount = async (req, res) => {
  const allowed = ['name', 'type'];
  const update = {};

  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      update[key] = req.body[key];
    }
  }

  if (Object.keys(update).length === 0) {
    return res.status(400).json({
      message: 'No valid fields provided for update'
    });
  }

  if (update.name !== undefined) {
    update.name = update.name.trim();

    const duplicate = await Account.findOne({
      user: req.user._id,
      name: update.name,
      _id: { $ne: req.params.id }
    });

    if (duplicate) {
      return res.status(409).json({
        message: 'An account with this name already exists'
      });
    }
  }

  const account = await Account.findOneAndUpdate(
    {
      _id: req.params.id,
      user: req.user._id
    },
    update,
    {
      new: true,
      runValidators: true
    }
  );

  if (!account) {
    return res.status(404).json({
      message: 'Account not found'
    });
  }

  res.json(account);
};

// DELETE an account.
export const deleteAccount = async (req, res) => {
  const account = await Account.findOne({
    _id: req.params.id,
    user: req.user._id
  });

  if (!account) {
    return res.status(404).json({
      message: 'Account not found'
    });
  }

  const used = await Transaction.exists({
    account: account._id,
    user: req.user._id
  });

  if (used) {
    return res.status(400).json({
      message: 'Account has transactions and cannot be deleted'
    });
  }

  await Account.deleteOne({
    _id: account._id,
    user: req.user._id
  });

  res.json({
    message: 'Account deleted'
  });
};
