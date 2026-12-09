
const express = require("express");
const router = express.Router();

const upload = require("../middleware/uploadMiddleware");

router.post("/upload", upload.single("file"), (req, res) => {
    res.status(200).json({
        msg: "File uploaded successfully",
        file: req.file
    });
});

module.exports = router;
