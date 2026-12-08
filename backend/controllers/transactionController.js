
import { Transaction, Account } from '../models/index.js';

// Check whether an account belongs to the logged-in user.
const ownAccount = (accountId, userId) =>
  Account.findOne({ _id: accountId, user: userId });

// Escape special regex characters to prevent regex injection.
const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Validate transaction query parameters.
const validateTransactionQuery = (query) => {
  if (query.type && !['Income', 'Expense'].includes(query.type)) {
    return 'Invalid transaction type';
  }

  if (
    query.category !== undefined &&
    (typeof query.category !== 'string' || query.category.length > 60)
  ) {
    return 'Invalid category';
  }

  if (
    query.account !== undefined &&
    !/^[a-f\d]{24}$/i.test(query.account)
  ) {
    return 'Invalid account ID';
  }

  if (query.from && Number.isNaN(Date.parse(query.from))) {
    return 'Invalid from date';
  }

  if (query.to && Number.isNaN(Date.parse(query.to))) {
    return 'Invalid to date';
  }

  if (
    query.from &&
    query.to &&
    new Date(query.from) > new Date(query.to)
  ) {
    return 'From date cannot be later than to date';
  }

  const min = query.minAmount;
  const max = query.maxAmount;

  if (
    min !== undefined &&
    (!Number.isFinite(Number(min)) || Number(min) < 0)
  ) {
    return 'Invalid minimum amount';
  }

  if (
    max !== undefined &&
    (!Number.isFinite(Number(max)) || Number(max) < 0)
  ) {
    return 'Invalid maximum amount';
  }

  if (
    min !== undefined &&
    max !== undefined &&
    Number(min) > Number(max)
  ) {
    return 'Minimum amount cannot exceed maximum amount';
  }

  return null;
};

// Build a secure MongoDB filter.
const buildTransactionFilter = (userId, query) => {
  const filter = { user: userId };

  if (['Income', 'Expense'].includes(query.type)) {
    filter.type = query.type;
  }

  if (typeof query.category === 'string' && query.category.length <= 60) {
    filter.category = query.category;
  }

  if (
    typeof query.account === 'string' &&
    /^[a-f\d]{24}$/i.test(query.account)
  ) {
    filter.account = query.account;
  }

  if (query.from || query.to) {
    filter.date = {};

    if (query.from) {
      filter.date.$gte = new Date(query.from);
    }

    if (query.to) {
      filter.date.$lte = new Date(query.to);
    }
  }

  if (query.minAmount !== undefined || query.maxAmount !== undefined) {
    filter.amount = {};

    if (query.minAmount !== undefined) {
      filter.amount.$gte = Number(query.minAmount);
    }

    if (query.maxAmount !== undefined) {
      filter.amount.$lte = Number(query.maxAmount);
    }
  }

  if (typeof query.search === 'string' && query.search.trim().length) {
    const term = escapeRegex(query.search.trim().slice(0, 80));

    filter.$or = [
      { note: { $regex: term, $options: 'i' } },
      { category: { $regex: term, $options: 'i' } }
    ];

    if (
      Number.isFinite(Number(term)) &&
      term.trim().length > 0
    ) {
      filter.$or.push({ amount: Number(term) });
    }
  }

  return filter;
};

// GET all transactions with pagination and filters.
export const getTransactions = async (req, res) => {
  const error = validateTransactionQuery(req.query);

  if (error) {
    return res.status(400).json({ message: error });
  }

  const page = Math.max(
    1,
    Math.min(10000, parseInt(req.query.page, 10) || 1)
  );

  const limit = Math.max(
    1,
    Math.min(50, parseInt(req.query.limit, 10) || 10)
  );

  const filter = buildTransactionFilter(req.user._id, req.query);

  const [items, total] = await Promise.all([
    Transaction.find(filter)
      .populate('account', 'name type')
      .sort({ date: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),

    Transaction.countDocuments(filter)
  ]);

  res.json({
    items,
    page,
    limit,
    total,
    pages: Math.ceil(total / limit)
  });
};

// CREATE a new transaction.
export const createTransaction = async (req, res) => {
  const account = await ownAccount(req.body.account, req.user._id);

  if (!account) {
    return res.status(400).json({ message: 'Invalid account' });
  }

  const item = await Transaction.create({
    user: req.user._id,
    amount: Number(req.body.amount),
    type: req.body.type,
    category: req.body.category,
    account: req.body.account,
    note: req.body.note || '',
    date: req.body.date || new Date(),
    recurring: req.body.recurring === true
  });

  res.status(201).json(item);
};

// EXPORT filtered transactions as CSV.
export const exportTransactionsCsv = async (req, res) => {
  const error = validateTransactionQuery(req.query);

  if (error) {
    return res.status(400).json({ message: error });
  }

  const filter = buildTransactionFilter(req.user._id, req.query);

  const rows = await Transaction.find(filter)
    .populate('account', 'name')
    .sort({ date: -1, _id: -1 })
    .limit(10000);

  // Escape CSV values and prevent spreadsheet formula injection.
  const escapeCsv = (value) => {
    let text = String(value ?? '');

    if (/^[\u0000-\u0020]*[=+\-@]/.test(text)) {
      text = `'${text}`;
    }

    return `"${text.replace(/"/g, '""')}"`;
  };

  const csv = [
    'Date,Type,Category,Account,Amount,Note',

    ...rows.map((t) =>
      [
        new Date(t.date).toISOString().slice(0, 10),
        t.type,
        t.category,
        t.account?.name || '',
        t.amount,
        t.note
      ]
        .map(escapeCsv)
        .join(',')
    )
  ].join('\n');

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    'attachment; filename="transactions.csv"'
  );

  // UTF-8 BOM helps spreadsheet applications recognize UTF-8.
  res.send('\uFEFF' + csv);
};

// GET a single transaction.
export const getTransactionById = async (req, res) => {
  const item = await Transaction.findOne({
    _id: req.params.id,
    user: req.user._id
  }).populate('account', 'name type');

  if (!item) {
    return res.status(404).json({ message: 'Transaction not found' });
  }

  res.json(item);
};

// UPDATE an existing transaction.
export const updateTransaction = async (req, res) => {
  const allowed = [
    'amount',
    'type',
    'category',
    'account',
    'note',
    'date',
    'recurring'
  ];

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

  if (update.account) {
    const account = await ownAccount(update.account, req.user._id);

    if (!account) {
      return res.status(400).json({ message: 'Invalid account' });
    }
  }

  if (update.amount !== undefined) {
    update.amount = Number(update.amount);
  }

  const item = await Transaction.findOneAndUpdate(
    {
      _id: req.params.id,
      user: req.user._id
    },
    update,
    {
      new: true,
      runValidators: true
    }
  ).populate('account', 'name type');

  if (!item) {
    return res.status(404).json({ message: 'Transaction not found' });
  }

  res.json(item);
};

// DELETE a transaction.
export const deleteTransaction = async (req, res) => {
  const item = await Transaction.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id
  });

  if (!item) {
    return res.status(404).json({ message: 'Transaction not found' });
  }

  res.json({ message: 'Transaction deleted' });
};
