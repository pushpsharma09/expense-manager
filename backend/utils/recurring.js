
import { Recurring, Transaction } from '../models/index.js';

export const processDue = async (userId) => {
  const today = new Date();

  const recurringItems = await Recurring.find({
    user: userId,
    active: true,
    nextDate: { $lte: today }
  });

  for (const item of recurringItems) {
    await Transaction.create({
      user: item.user,
      account: item.account,
      type: item.type,
      amount: item.amount,
      category: item.category,
      note: item.note,
      date: item.nextDate,
      recurring: true
    });

    const nextDate = new Date(item.nextDate);

    switch (item.frequency) {
      case 'Daily':
        nextDate.setDate(nextDate.getDate() + 1);
        break;

      case 'Weekly':
        nextDate.setDate(nextDate.getDate() + 7);
        break;

      case 'Monthly':
        nextDate.setMonth(nextDate.getMonth() + 1);
        break;

      case 'Yearly':
        nextDate.setFullYear(nextDate.getFullYear() + 1);
        break;
    }

    item.nextDate = nextDate;
    await item.save();
  }
};
