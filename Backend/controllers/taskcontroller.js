const mongoose = require('mongoose');
const Task = require('../models/Task');

const ALLOWED_STATUSES = ['pending', 'in-progress', 'completed'];
const ALLOWED_PRIORITIES = ['low', 'medium', 'high'];

const buildTaskPayload = (body = {}, { isUpdate = false } = {}) => {
  const payload = {};

  if (body.title !== undefined) {
    if (typeof body.title !== 'string' || !body.title.trim()) {
      const err = new Error('Task title is required');
      err.statusCode = 400;
      throw err;
    }
    payload.title = body.title.trim();
  } else if (!isUpdate) {
    const err = new Error('Task title is required');
    err.statusCode = 400;
    throw err;
  }

  const rawDescription = body.description !== undefined ? body.description : body.desc;
  if (rawDescription !== undefined) {
    if (typeof rawDescription !== 'string') {
      const err = new Error('Description must be a string');
      err.statusCode = 400;
      throw err;
    }
    payload.description = rawDescription.trim();
  }

  if (body.status !== undefined) {
    if (!ALLOWED_STATUSES.includes(body.status)) {
      const err = new Error(`Invalid status. Must be one of: ${ALLOWED_STATUSES.join(', ')}`);
      err.statusCode = 400;
      throw err;
    }
    payload.status = body.status;
  }

  if (body.priority !== undefined) {
    if (!ALLOWED_PRIORITIES.includes(body.priority)) {
      const err = new Error(`Invalid priority. Must be one of: ${ALLOWED_PRIORITIES.join(', ')}`);
      err.statusCode = 400;
      throw err;
    }
    payload.priority = body.priority;
  }

  if (body.attachment && typeof body.attachment === 'object') {
    payload.attachment = {
      url: typeof body.attachment.url === 'string' ? body.attachment.url : '',
      publicId: typeof body.attachment.publicId === 'string' ? body.attachment.publicId : '',
      originalName: typeof body.attachment.originalName === 'string' ? body.attachment.originalName : '',
    };
  }

  return payload;
};

const createTask = async (req, res, next) => {
  try {
    const payload = buildTaskPayload(req.body, { isUpdate: false });
    const task = await Task.create({
      ...payload,
      user: req.user.id,
    });

    res.status(201).json({
      success: true,
      msg: 'Task created successfully',
      data: task,
      task,
    });
  } catch (error) {
    next(error);
  }
};

const getTasks = async (req, res, next) => {
  try {
    const tasks = await Task.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      data: tasks,
      tasks,
    });
  } catch (error) {
    next(error);
  }
};

const getTaskById = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        msg: 'Invalid task ID',
        message: 'Invalid task ID',
      });
    }

    const task = await Task.findOne({ _id: req.params.id, user: req.user.id });
    if (!task) {
      return res.status(404).json({
        success: false,
        msg: 'Task not found',
        message: 'Task not found',
      });
    }

    res.status(200).json({
      success: true,
      data: task,
      task,
    });
  } catch (error) {
    next(error);
  }
};

const updateTask = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        msg: 'Invalid task ID',
        message: 'Invalid task ID',
      });
    }

    const updates = buildTaskPayload(req.body, { isUpdate: true });
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        msg: 'No valid fields provided for update',
        message: 'No valid fields provided for update',
      });
    }

    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      updates,
      { new: true, runValidators: true }
    );

    if (!task) {
      return res.status(404).json({
        success: false,
        msg: 'Task not found',
        message: 'Task not found',
      });
    }

    res.status(200).json({
      success: true,
      msg: 'Task updated successfully',
      data: task,
      task,
    });
  } catch (error) {
    next(error);
  }
};

const deleteTask = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        msg: 'Invalid task ID',
        message: 'Invalid task ID',
      });
    }

    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!task) {
      return res.status(404).json({
        success: false,
        msg: 'Task not found',
        message: 'Task not found',
      });
    }

    res.status(200).json({
      success: true,
      msg: 'Task deleted successfully',
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createTask,
  getTasks,
  getTask: getTaskById,
  getTaskById,
  updateTask,
  deleteTask,
};
