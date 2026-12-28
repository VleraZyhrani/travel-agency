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
      message: "Gabim gjatë marrjes së përdoruesve!"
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
        message: "Të dhënat e përdoruesit nuk janë valide!"
      });
    }

    if (!["ADMIN", "CLIENT"].includes(role)) {
      return res.status(400).json({
        message: "Roli nuk është valid!"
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
        message: "Ky email është tashmë i regjistruar!"
      });
    }

    res.status(500).json({
      message: "Gabim gjatë krijimit të përdoruesit!"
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
        message: "ID nuk është valide!"
      });
    }

    if (req.user.id !== id && req.user.role !== "ADMIN") {
      return res.status(403).json({
        message: "Nuk keni autorizim për këtë veprim!"
      });
    }

    if (req.user.role !== "ADMIN" && role !== undefined) {
      return res.status(403).json({
        message: "Nuk mund ta ndryshoni rolin!"
      });
    }

    if (
      role !== undefined &&
      !["ADMIN", "CLIENT"].includes(role)
    ) {
      return res.status(400).json({
        message: "Roli nuk është valid!"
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
        message: "Të dhënat nuk janë valide!"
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
      message: "Përdoruesi u përditësua!",
      data: updatedUser
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        message: "Përdoruesi nuk u gjet!"
      });
    }

    if (error.code === "P2002") {
      return res.status(409).json({
        message: "Ky email është tashmë në përdorim!"
      });
    }

    res.status(500).json({
      message: "Gabim gjatë përditësimit të përdoruesit!"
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
        message: "ID nuk është valide!"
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
        message: "Përdoruesi nuk mund të fshihet sepse ka rezervime!"
      });
    }

    res.json({
      message: "Përdoruesi u fshi me sukses!"
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        message: "Përdoruesi nuk u gjet!"
      });
    }

    if (error.code === "P2003") {
      return res.status(409).json({
        message: "Përdoruesi ka të dhëna të lidhura!"
      });
    }

    if (error.code === "P2034") {
      return res.status(409).json({
        message: "Konflikt gjatë fshirjes. Provojeni përsëri!"
      });
    }

    res.status(500).json({
      message: "Gabim gjatë fshirjes së përdoruesit!"
    });
  }
});

module.exports = router;