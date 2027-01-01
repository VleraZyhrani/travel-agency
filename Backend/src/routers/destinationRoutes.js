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
      error: "Error retrieving destinations!"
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
        error: "Name and country are required!"
      });
    }

    if (
      (description != null && typeof description !== "string") ||
      (imageUrl != null && typeof imageUrl !== "string")
    ) {
      return res.status(400).json({
        error: "The destination details are invalid!"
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
      error: "Error creating the destination!"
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
        error: "ID is invalid!"
      });
    }

    if (
      (name !== undefined &&
        (typeof name !== "string" || !name.trim())) ||
      (country !== undefined &&
        (typeof country !== "string" || !country.trim()))
    ) {
      return res.status(400).json({
        error: "Name or country is invalid!"
      });
    }

    if (
      (description != null && typeof description !== "string") ||
      (imageUrl != null && typeof imageUrl !== "string")
    ) {
      return res.status(400).json({
        error: "The details are invalid!"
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
      message: "The destination was updated successfully!",
      data: updatedDestination
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        error: "Destination not found!"
      });
    }

    res.status(500).json({
      error: "Error updating the destination!"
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
        error: "ID is invalid!"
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
        error: "The destination cannot be deleted because it has related packages!"
      });
    }

    res.json({
      message: "The destination was deleted successfully!"
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        error: "Destination not found!"
      });
    }

    if (error.code === "P2003") {
      return res.status(409).json({
        error: "The destination has related records!"
      });
    }

    if (error.code === "P2034") {
      return res.status(409).json({
        error: "A deletion conflict occurred. Please try again!"
      });
    }

    res.status(500).json({
      error: "Error deleting the destination!"
    });
  }
});

module.exports = router;