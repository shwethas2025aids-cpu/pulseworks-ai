const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/auth");
const uploadDocument = require("../middleware/documentUpload");

const {
  uploadDocument: upload,
  askQuestion,
} = require("../controllers/documentQAController");

router.use(protect);

router.post("/upload", uploadDocument.single("file"), upload);
router.post("/ask", askQuestion);

module.exports = router;