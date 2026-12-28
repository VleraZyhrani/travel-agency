const { verifyToken, isAdmin } = require("../middleware/authMiddleware");
const express = require("express");
const router = express.Router();
const prisma = require("../config/prisma");

router.get("/", async (req, res) => {
  try {
    const destinations = await prisma.destination.findMany({
      include: { packages: true }
    });

    res.json(destinations);
  } catch (error) {
    res.status(500).json({
      error: "Gabim gjatë marrjes së destinacioneve!"
    });
  }
});

router.post("/", verifyToken, isAdmin, async (req, res) => {
  try {
    const { name, country, description, imageUrl } = req.body || {};

    if (
      typeof name !== "string" || !name.trim() ||
      typeof country !== "string" || !country.trim()
    ) {
      return res.status(400).json({
        error: "Emri dhe shteti janë të detyrueshëm!"
      });
    }

    if (
      (description != null && typeof description !== "string") ||
      (imageUrl != null && typeof imageUrl !== "string")
    ) {
      return res.status(400).json({
        error: "Të dhënat e destinacionit nuk janë valide!"
      });
    }

    const newDestination = await prisma.destination.create({
      data: {
        name: name.trim(),
        country: country.trim(),
        description,
        imageUrl
      }
    });

    res.status(201).json(newDestination);
  } catch (error) {
    res.status(500).json({
      error: "Gabim gjatë krijimit të destinacionit!"
    });
  }
});

router.put("/:id", verifyToken, isAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { name, country, description, imageUrl } = req.body || {};

    if (
      !/^\d+$/.test(req.params.id) ||
      !Number.isInteger(id) ||
      id <= 0 ||
      id > 2147483647
    ) {
      return res.status(400).json({
        error: "ID nuk është valide!"
      });
    }

    if (
      (name !== undefined &&
        (typeof name !== "string" || !name.trim())) ||
      (country !== undefined &&
        (typeof country !== "string" || !country.trim()))
    ) {
      return res.status(400).json({
        error: "Emri ose shteti nuk është valid!"
      });
    }

    if (
      (description != null && typeof description !== "string") ||
      (imageUrl != null && typeof imageUrl !== "string")
    ) {
      return res.status(400).json({
        error: "Të dhënat nuk janë valide!"
      });
    }

    const updatedDestination = await prisma.destination.update({
      where: { id },
      data: {
        name: name !== undefined ? name.trim() : undefined,
        country: country !== undefined ? country.trim() : undefined,
        description,
        imageUrl
      }
    });

    res.json({
      message: "Destinacioni u përditësua me sukses!",
      data: updatedDestination
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        error: "Destinacioni nuk u gjet!"
      });
    }

    res.status(500).json({
      error: "Gabim gjatë përditësimit të destinacionit!"
    });
  }
});

router.delete("/:id", verifyToken, isAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (
      !/^\d+$/.test(req.params.id) ||
      !Number.isInteger(id) ||
      id <= 0 ||
      id > 2147483647
    ) {
      return res.status(400).json({
        error: "ID nuk është valide!"
      });
    }

    const deleted = await prisma.$transaction(async (tx) => {
      const packages = await tx.package.count({
        where: {
          destinationId: id
        }
      });

      if (packages > 0) {
        return false;
      }

      await tx.destination.delete({
        where: { id }
      });

      return true;
    }, {
      isolationLevel: "Serializable"
    });

    if (!deleted) {
      return res.status(409).json({
        error: "Destinacioni nuk mund të fshihet sepse ka paketa të lidhura!"
      });
    }

    res.json({
      message: "Destinacioni u fshi me sukses!"
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        error: "Destinacioni nuk u gjet!"
      });
    }

    if (error.code === "P2003") {
      return res.status(409).json({
        error: "Destinacioni ka të dhëna të lidhura!"
      });
    }

    if (error.code === "P2034") {
      return res.status(409).json({
        error: "Konflikt gjatë fshirjes. Provojeni përsëri!"
      });
    }

    res.status(500).json({
      error: "Gabim gjatë fshirjes së destinacionit!"
    });
  }
});

module.exports = router;