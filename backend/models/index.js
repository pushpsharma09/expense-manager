
import mongoose from 'mongoose';

// ==================== USER ====================

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 80
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true,
    select: false
  }
}, { timestamps: true });


// ==================== TRANSACTION ====================

const transactionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0.01
  },
  type: {
    type: String,
    enum: ['Income', 'Expense'],
    required: true
  },
  category: {
    type: String,
    required: true,
    trim: true,
    maxlength: 60
  },
  account: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Account',
    required: true
  },
  note: {
    type: String,
    trim: true,
    maxlength: 250,
    default: ''
  },
  date: {
    type: Date,
    required: true,
    default: Date.now
  },
  attachmentUrl: {
    type: String,
    trim: true,
    default: ''
  },
  recurring: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

transactionSchema.index({ user: 1, date: -1 });


// ==================== ACCOUNT ====================

const accountSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 60
  },
  type: {
    type: String,
    enum: ['Cash', 'Bank Account', 'Credit Card', 'Wallet', 'Savings'],
    default: 'Cash'
  }
}, { timestamps: true });


// ==================== BUDGET ====================

const budgetSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0.01
  },
  month: {
    type: String,
    required: true,
    match: /^\d{4}-(0[1-9]|1[0-2])$/
  },
  category: {
    type: String,
    default: 'Overall',
    trim: true,
    maxlength: 60
  }
}, { timestamps: true });

// One budget per user, month and category.
budgetSchema.index(
  { user: 1, month: 1, category: 1 },
  { unique: true }
);


// ==================== SAVINGS GOAL ====================

const goalSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 80
  },
  targetAmount: {
    type: Number,
    required: true,
    min: 0.01
  },
  currentAmount: {
    type: Number,
    default: 0,
    min: 0
  },
  targetDate: {
    type: Date
  }
}, { timestamps: true });


// ==================== RECURRING TRANSACTION ====================

const recurringSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0.01
  },
  type: {
    type: String,
    enum: ['Income', 'Expense'],
    required: true
  },
  category: {
    type: String,
    required: true,
    trim: true,
    maxlength: 60
  },
  account: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Account',
    required: true
  },
  note: {
    type: String,
    trim: true,
    maxlength: 250,
    default: ''
  },
  frequency: {
    type: String,
    enum: ['Daily', 'Weekly', 'Monthly', 'Yearly'],
    required: true
  },
  nextDate: {
    type: Date,
    required: true
  },
  active: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

recurringSchema.index({
  user: 1,
  active: 1,
  nextDate: 1
});


// ==================== EXPORT MODELS ====================

export const User = mongoose.model('User', userSchema);
export const Transaction = mongoose.model('Transaction', transactionSchema);
export const Account = mongoose.model('Account', accountSchema);
export const Budget = mongoose.model('Budget', budgetSchema);
export const Goal = mongoose.model('Goal', goalSchema);
export const Recurring = mongoose.model('Recurring', recurringSchema);
