const express = require('express');
const router = express.Router();
const taskController = require('../controllers/taskcontroller');

// Example routes — update these to match the function names exported in taskcontroller.js
router.get('/', taskController.getTasks);
router.post('/', taskController.createTask);

module.exports = router;
