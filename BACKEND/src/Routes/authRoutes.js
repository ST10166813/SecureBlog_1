const express = require("express");
const { register, login } = require("../Controllers/authController");
const router = express.Router();

router.post("/Register", register);
router.post("/Login", login);

module.exports = router;