const { verifyToken, isAdmin } = require("../middleware/authMiddleware");
const express = require("express");
const router = express.Router();
const prisma = require("../config/prisma");

const validId = (id) =>
  /^\d+$/.test(String(id)) &&
  Number.isInteger(Number(id)) &&
  Number(id) > 0 &&
  Number(id) <= 2147483647;

router.get("/", async (req, res) => {
  try {
    const categories = await prisma.category.findMany({
      include: { packages: true }
    });

    res.json(categories);
  } catch (error) {
    res.status(500).json({
      error: "Error retrieving categories!"
    });
  }
});

router.get("/:id", async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        error: "ID is invalid!"
      });
    }

    const category = await prisma.category.findUnique({
      where: { id: Number(req.params.id) },
      include: { packages: true }
    });

    if (!category) {
      return res.status(404).json({
        error: "Category not found!"
      });
    }

    res.json(category);
  } catch (error) {
    res.status(500).json({
      error: "Error retrieving the category!"
    });
  }
});

router.post("/", verifyToken, isAdmin, async (req, res) => {
  try {
    const { name, description } = req.body || {};

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        error: "The category name is required!"
      });
    }

    if (description != null && typeof description !== "string") {
      return res.status(400).json({
        error: "The description is invalid!"
      });
    }

    const newCategory = await prisma.category.create({
      data: {
        name: name.trim(),
        description
      }
    });

    res.status(201).json(newCategory);
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        error: "A category with this name already exists!"
      });
    }

    res.status(500).json({
      error: "Error creating the category!"
    });
  }
});

router.put("/:id", verifyToken, isAdmin, async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        error: "ID is invalid!"
      });
    }

    const { name, description } = req.body || {};

    if (
      name !== undefined &&
      (typeof name !== "string" || !name.trim())
    ) {
      return res.status(400).json({
        error: "The category name is invalid!"
      });
    }

    if (description != null && typeof description !== "string") {
      return res.status(400).json({
        error: "The description is invalid!"
      });
    }

    const updatedCategory = await prisma.category.update({
      where: { id: Number(req.params.id) },
      data: {
        name: name !== undefined ? name.trim() : undefined,
        description
      }
    });

    res.json({
      message: "The category was updated successfully!",
      data: updatedCategory
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        error: "Category not found!"
      });
    }

    if (error.code === "P2002") {
      return res.status(409).json({
        error: "A category with this name already exists!"
      });
    }

    res.status(500).json({
      error: "Error updating the category!"
    });
  }
});

router.delete("/:id", verifyToken, isAdmin, async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        error: "ID is invalid!"
      });
    }

    await prisma.category.delete({
      where: { id: Number(req.params.id) }
    });

    res.json({
      message: "The category was deleted successfully!"
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        error: "Category not found!"
      });
    }

    if (error.code === "P2003") {
      return res.status(409).json({
        error: "The category cannot be deleted because it has related packages!"
      });
    }

    res.status(500).json({
      error: "Error deleting the category!"
    });
  }
});

module.exports = router;