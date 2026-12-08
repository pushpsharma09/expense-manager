
import { Goal } from '../models/index.js';

export const getGoals = async (req, res) => {
  const goals = await Goal.find({
    user: req.user._id
  }).sort({ createdAt: -1 });

  res.json(goals);
};

export const createGoal = async (req, res) => {
  const goal = await Goal.create({
    user: req.user._id,
    name: req.body.name,
    targetAmount: req.body.targetAmount,
    currentAmount: req.body.currentAmount ?? 0,
    targetDate: req.body.targetDate
  });

  res.status(201).json(goal);
};

export const updateGoal = async (req, res) => {
  const allowedFields = [
    'name',
    'targetAmount',
    'currentAmount',
    'targetDate'
  ];

  const update = {};

  for (const key of allowedFields) {
    if (req.body[key] !== undefined) {
      update[key] = req.body[key];
    }
  }

  if (Object.keys(update).length === 0) {
    return res.status(400).json({
      message: 'No valid fields provided for update'
    });
  }

  const goal = await Goal.findOneAndUpdate(
    {
      _id: req.params.id,
      user: req.user._id
    },
    { $set: update },
    {
      new: true,
      runValidators: true
    }
  );

  if (!goal) {
    return res.status(404).json({
      message: 'Goal not found'
    });
  }

  res.json(goal);
};

export const deleteGoal = async (req, res) => {
  const goal = await Goal.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id
  });

  if (!goal) {
    return res.status(404).json({
      message: 'Goal not found'
    });
  }

  res.json({
    message: 'Goal deleted'
  });
};
