const express = require('express');
const mongoose = require('mongoose');
const Message = require('../models/Message');
const { protect } = require('../middleware/authermiddleware');

const router = express.Router();

router.use(protect);

router.get('/:userId', async (req, res, next) => {
  try {
    const { userId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID',
      });
    }

    const messages = await Message.find({
      $or: [
        { sender: req.user.id, receiver: userId },
        { sender: userId, receiver: req.user.id },
      ],
    })
      .sort({ createdAt: 1 })
      .limit(100);

    res.status(200).json({
      success: true,
      messages,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
