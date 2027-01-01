const { verifyToken, isAdmin } = require("../middleware/authMiddleware");
const express = require("express");
const bcrypt = require("bcryptjs");
const router = express.Router();
const prisma = require("../config/prisma");

const safeFields = {
  id: true,
  fullName: true,
  email: true,
  role: true,
  createdAt: true
};

router.get("/", verifyToken, isAdmin, async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: safeFields
    });

    res.json(users);
  } catch (error) {
    res.status(500).json({
      message: "Error retrieving users!"
    });
  }
});

router.post("/", verifyToken, isAdmin, async (req, res) => {
  try {
    const { fullName, email, password, role = "CLIENT" } = req.body || {};

    if (
      typeof fullName !== "string" || !fullName.trim() ||
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof password !== "string" ||
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        message: "The user details are invalid!"
      });
    }

    if (!["ADMIN", "CLIENT"].includes(role)) {
      return res.status(400).json({
        message: "The role is invalid!"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await prisma.user.create({
      data: {
        fullName: fullName.trim(),
        email: email.trim(),
        passwordHash: hashedPassword,
        role
      },
      select: safeFields
    });

    res.status(201).json(newUser);
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        message: "This email address is already registered!"
      });
    }

    res.status(500).json({
      message: "Error creating the user!"
    });
  }
});

router.put("/:id", verifyToken, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { fullName, email, role } = req.body || {};

    if (
      !Number.isInteger(id) ||
      id <= 0 ||
      id > 2147483647
    ) {
      return res.status(400).json({
        message: "ID is invalid!"
      });
    }

    if (req.user.id !== id && req.user.role !== "ADMIN") {
      return res.status(403).json({
        message: "You are not authorized for this action!"
      });
    }

    if (req.user.role !== "ADMIN" && role !== undefined) {
      return res.status(403).json({
        message: "You cannot change the role!"
      });
    }

    if (
      role !== undefined &&
      !["ADMIN", "CLIENT"].includes(role)
    ) {
      return res.status(400).json({
        message: "The role is invalid!"
      });
    }

    if (
      (fullName !== undefined &&
        (typeof fullName !== "string" || !fullName.trim())) ||
      (email !== undefined &&
        (typeof email !== "string" ||
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())))
    ) {
      return res.status(400).json({
        message: "The details are invalid!"
      });
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: {
        fullName: fullName?.trim(),
        email: email?.trim(),
        ...(req.user.role === "ADMIN" ? { role } : {})
      },
      select: safeFields
    });

    res.json({
      message: "The user was updated!",
      data: updatedUser
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        message: "User not found!"
      });
    }

    if (error.code === "P2002") {
      return res.status(409).json({
        message: "This email address is already in use!"
      });
    }

    res.status(500).json({
      message: "Error updating the user!"
    });
  }
});

router.delete("/:id", verifyToken, isAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (
      !Number.isInteger(id) ||
      id <= 0 ||
      id > 2147483647
    ) {
      return res.status(400).json({
        message: "ID is invalid!"
      });
    }

    const deleted = await prisma.$transaction(async (tx) => {
      const bookings = await tx.booking.count({
        where: {
          userId: id
        }
      });

      if (bookings > 0) {
        return false;
      }

      await tx.user.delete({
        where: { id }
      });

      return true;
    }, {
      isolationLevel: "Serializable"
    });

    if (!deleted) {
      return res.status(409).json({
        message: "The user cannot be deleted because they have bookings!"
      });
    }

    res.json({
      message: "The user was deleted successfully!"
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        message: "User not found!"
      });
    }

    if (error.code === "P2003") {
      return res.status(409).json({
        message: "The user has related records!"
      });
    }

    if (error.code === "P2034") {
      return res.status(409).json({
        message: "A deletion conflict occurred. Please try again!"
      });
    }

    res.status(500).json({
      message: "Error deleting the user!"
    });
  }
});

module.exports = router;