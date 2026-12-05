const cloudinary = require("../config/cloudinary");
const mongoose = require("mongoose");
const fs = require("fs/promises");
const Task = require("../models/Task");
const { getIO } = require("../socket");

const getTasks = async (req, res, next) => {
  try {
    const tasks = await Task.find().sort({ createdAt: -1 })

    res.status(200).json({
      success: true,
      count: tasks.length,
      data: tasks,
    })
  } catch (error) {
    next(error)
  }
}

const getTaskById = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid task ID',
      })
    }

    const task = await Task.findById(req.params.id)

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      })
    }

    res.status(200).json({ success: true, data: task })
  } catch (error) {
    next(error)
  }
}

const createTask = async (req, res, next) => {
  try {
    const {
      title,
      description,
      priority,
      status,
      dueDate,
      assignedTo,
    } = req.body

    if (typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'A valid task title is required',
      })
    }

    const task = await Task.create({
      title,
      description,
      priority,
      status,
      dueDate,
      assignedTo,
    })

    getIO().to("workspace").emit("activity:update", {
  message: `Task "${task.title}" was created by ${req.user.name}`,
  timestamp: new Date().toISOString(),
});

    res.status(201).json({
      success: true,
      data: task,
    })
  } catch (error) {
    next(error)
  }
}

const updateTask = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid task ID',
      })
    }

    const allowedFields = [
      'title',
      'description',
      'priority',
      'status',
      'dueDate',
      'assignedTo',
    ]

    const updates = {}

    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updates[field] = req.body[field]
      }
    }

    if (
      Object.prototype.hasOwnProperty.call(updates, 'title') &&
      (typeof updates.title !== 'string' || !updates.title.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: 'Task title cannot be empty',
      })
    }

    const task = await Task.findByIdAndUpdate(
      req.params.id,
      updates,
      {
        new: true,
        runValidators: true,
      }
    )

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      })
    }

    getIO().to("workspace").emit("activity:update", {
      message: `Task "${task.title}" was updated by ${req.user.name}`,
      timestamp: new Date().toISOString(),
});

res.status(200).json({ success: true, data: task });
  } catch (error) {
    next(error)
  }
}

const deleteTask = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid task ID',
      })
    }

    const task = await Task.findByIdAndDelete(req.params.id)

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      })
    }

    getIO().to("workspace").emit("activity:update", {
      message: `Task "${task.title}" was deleted by ${req.user.name}`,
      timestamp: new Date().toISOString(),
});

res.status(200).json({
  success: true,
  message: 'Task deleted successfully',
});
  } catch (error) {
    next(error)
  }
}


const uploadTaskAttachments = async (req, res, next) => {
  const uploadedFiles = [];
  const localFiles = req.files || [];

  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID",
      });
    }

    if (localFiles.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please select at least one image",
      });
    }

    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    for (const file of localFiles) {
      const result = await cloudinary.uploader.upload(file.path, {
        folder: "pulseworks/task-attachments",
        resource_type: "image",
      });

      uploadedFiles.push({
        url: result.secure_url,
        publicId: result.public_id,
      });
    }

    task.attachments.push(...uploadedFiles);
    await task.save();

    res.status(200).json({
      success: true,
      message: "Task attachments uploaded successfully",
      data: task.attachments,
    });
  } catch (error) {
    // Remove Cloudinary files if the operation fails
    for (const file of uploadedFiles) {
      try {
        await cloudinary.uploader.destroy(file.publicId, {
          resource_type: "image",
        });
      } catch (cleanupError) {
        console.error("Cloudinary cleanup failed:", cleanupError.message);
      }
    }

    next(error);
  } finally {
    // Remove local temporary files only if upload/save fails.
    // Successful uploads remain in the uploads directory.
    if (uploadedFiles.length !== localFiles.length) {
      await Promise.all(
        localFiles.map(async (file) => {
          try {
            await fs.unlink(file.path);
          } catch (cleanupError) {
            if (cleanupError.code !== "ENOENT") {
              console.error("Local file cleanup failed:", cleanupError.message);
            }
          }
        })
      );
    }
  }
};




module.exports = {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  uploadTaskAttachments,
};