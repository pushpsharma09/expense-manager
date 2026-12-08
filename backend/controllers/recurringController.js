
import { Recurring, Account } from '../models/index.js';

export const getRecurring = async (req, res) => {
  const items = await Recurring.find({
    user: req.user._id
  })
    .populate('account', 'name type')
    .sort({ nextDate: 1, _id: 1 });

  res.json(items);
};

export const createRecurring = async (req, res) => {
  const {
    amount,
    type,
    category,
    account: accountId,
    note,
    frequency,
    nextDate
  } = req.body;

  // Verify that the account belongs to the logged-in user
  const account = await Account.findOne({
    _id: accountId,
    user: req.user._id
  });

  if (!account) {
    return res.status(400).json({
      message: 'Invalid account'
    });
  }

  const item = await Recurring.create({
    user: req.user._id,
    amount,
    type,
    category,
    account: accountId,
    note: note || '',
    frequency,
    nextDate,
    active: true
  });

  res.status(201).json(item);
};

export const deleteRecurring = async (req, res) => {
  const item = await Recurring.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id
  });

  if (!item) {
    return res.status(404).json({
      message: 'Recurring item not found'
    });
  }

  res.json({
    message: 'Recurring item deleted'
  });
};
