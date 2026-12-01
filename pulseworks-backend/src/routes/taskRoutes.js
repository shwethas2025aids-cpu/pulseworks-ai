const upload = require("../middleware/upload");
const express = require('express')

const {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  uploadTaskAttachments,
} = require('../controllers/taskController')

const router = express.Router()

router.post(
  "/:id/attachments",
  upload.array("attachments", 5),
  uploadTaskAttachments
);

router.route('/')
  .get(getTasks)
  .post(createTask)

router.route('/:id')
  .get(getTaskById)
  .put(updateTask)
  .delete(deleteTask)

module.exports = router
