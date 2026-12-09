const Task = require('../models/Task');

const createTask = async (req, res) => {
    try {
        const { title, desc, description, status, priority } = req.body;
        const task = await Task.create({
            title,
            desc: desc || description,
            description: description || desc,
            status,
            priority
        });
        res.status(201).json({ msg: "task created", task });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const getTasks = async (req, res) => {
    try {
        const tasks = await Task.find().sort({ createdAt: -1 });
        res.status(200).json({ tasks });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const getTask = async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);
        if (!task) return res.status(404).json({ error: 'Task not found' });
        res.status(200).json({ task });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const updateTask = async (req, res) => {
    try {
        const { title, desc, description, status, priority } = req.body;
        const task = await Task.findByIdAndUpdate(req.params.id, {
            title,
            desc: desc || description,
            description: description || desc,
            status,
            priority
        }, { new: true, runValidators: true });
        if (!task) return res.status(404).json({ error: 'Task not found' });
        res.status(200).json({ task });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const deleteTask = async (req, res) => {
    try {
        const task = await Task.findByIdAndDelete(req.params.id);
        if (!task) return res.status(404).json({ error: 'Task not found' });
        res.status(200).json({ msg: 'task deleted' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

module.exports = { createTask, getTasks, getTask, updateTask, deleteTask };
