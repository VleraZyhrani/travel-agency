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
      error: "Gabim gjatë marrjes së kategorive!"
    });
  }
});

router.get("/:id", async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        error: "ID nuk është valide!"
      });
    }

    const category = await prisma.category.findUnique({
      where: { id: Number(req.params.id) },
      include: { packages: true }
    });

    if (!category) {
      return res.status(404).json({
        error: "Kategoria nuk u gjet!"
      });
    }

    res.json(category);
  } catch (error) {
    res.status(500).json({
      error: "Gabim gjatë marrjes së kategorisë!"
    });
  }
});

router.post("/", verifyToken, isAdmin, async (req, res) => {
  try {
    const { name, description } = req.body || {};

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        error: "Emri i kategorisë është i detyrueshëm!"
      });
    }

    if (description != null && typeof description !== "string") {
      return res.status(400).json({
        error: "Përshkrimi nuk është valid!"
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
        error: "Kategoria me këtë emër ekziston tashmë!"
      });
    }

    res.status(500).json({
      error: "Gabim gjatë krijimit të kategorisë!"
    });
  }
});

router.put("/:id", verifyToken, isAdmin, async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        error: "ID nuk është valide!"
      });
    }

    const { name, description } = req.body || {};

    if (
      name !== undefined &&
      (typeof name !== "string" || !name.trim())
    ) {
      return res.status(400).json({
        error: "Emri i kategorisë nuk është valid!"
      });
    }

    if (description != null && typeof description !== "string") {
      return res.status(400).json({
        error: "Përshkrimi nuk është valid!"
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
      message: "Kategoria u përditësua me sukses!",
      data: updatedCategory
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        error: "Kategoria nuk u gjet!"
      });
    }

    if (error.code === "P2002") {
      return res.status(409).json({
        error: "Kategoria me këtë emër ekziston tashmë!"
      });
    }

    res.status(500).json({
      error: "Gabim gjatë përditësimit të kategorisë!"
    });
  }
});

router.delete("/:id", verifyToken, isAdmin, async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        error: "ID nuk është valide!"
      });
    }

    await prisma.category.delete({
      where: { id: Number(req.params.id) }
    });

    res.json({
      message: "Kategoria u fshi me sukses!"
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        error: "Kategoria nuk u gjet!"
      });
    }

    if (error.code === "P2003") {
      return res.status(409).json({
        error: "Kategoria nuk mund të fshihet sepse ka paketa të lidhura!"
      });
    }

    res.status(500).json({
      error: "Gabim gjatë fshirjes së kategorisë!"
    });
  }
});

module.exports = router;