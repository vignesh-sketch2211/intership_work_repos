const express = require('express');
const router = express.Router();
const taskController = require('../controllers/taskcontroller');
const { protect } = require('../middleware/authermiddleware');

router.use(protect);

// Reference-aligned endpoints
router.post('/create', taskController.createTask);
router.get('/getTask', taskController.getTasks);
router.get('/getTask/:id', taskController.getTaskById);
router.put('/update/:id', taskController.updateTask);
router.delete('/delete/:id', taskController.deleteTask);

// RESTful aliases
router.get('/', taskController.getTasks);
router.post('/', taskController.createTask);
router.get('/:id', taskController.getTaskById);
router.put('/:id', taskController.updateTask);
router.delete('/:id', taskController.deleteTask);

module.exports = router;
