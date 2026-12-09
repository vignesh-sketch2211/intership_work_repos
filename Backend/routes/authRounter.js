const express = require('express');
const router = express.Router();
const {register} = require('../controllers/authController');

router.post('/register', register);
router.post('/login', (req, res) => {
    res.status(200).json({ msg: 'Login route working' });
});
module.exports = router;