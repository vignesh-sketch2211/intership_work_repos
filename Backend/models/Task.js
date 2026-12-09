const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true
    },
    desc: {
        type: String
    },
    description: {
        type: String
    },
    status: {
        type: String,
        default: 'pending'
    },
    priority: {
        type: String
    }
}, { timestamps: true });

module.exports = mongoose.model('Task', taskSchema);
