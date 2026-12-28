const { verifyToken } = require("../middleware/authMiddleware");
const express = require("express");
const router = express.Router();
const prisma = require("../config/prisma");

const reviewRelations = {
  user: {
    select: {
      id: true,
      fullName: true
    }
  },
  destination: true,
  package: true
};

const validId = (id) =>
  (typeof id === "number" ||
    (typeof id === "string" && /^\d+$/.test(id))) &&
  Number.isInteger(Number(id)) &&
  Number(id) > 0 &&
  Number(id) <= 2147483647;

router.get("/", async (req, res) => {
  try {
    const reviews = await prisma.review.findMany({
      include: reviewRelations
    });

    res.json(reviews);
  } catch (error) {
    res.status(500).json({
      message: "Gabim gjatë marrjes së vlerësimeve!"
    });
  }
});

router.get("/:id", async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        message: "ID nuk është valide!"
      });
    }

    const id = Number(req.params.id);

    const review = await prisma.review.findUnique({
      where: { id },
      include: reviewRelations
    });

    if (!review) {
      return res.status(404).json({
        message: "Vlerësimi nuk u gjet!"
      });
    }

    res.json(review);
  } catch (error) {
    res.status(500).json({
      message: "Gabim gjatë marrjes së vlerësimit!"
    });
  }
});

router.post("/", verifyToken, async (req, res) => {
  try {
    const {
      destinationId,
      packageId,
      rating,
      comment
    } = req.body || {};

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({
        message: "Rating duhet të jetë nga 1 deri në 5!"
      });
    }

    if ((destinationId == null) === (packageId == null)) {
      return res.status(400).json({
        message: "Zgjedh vetëm destinationId ose packageId!"
      });
    }

    if (
      (destinationId != null && !validId(destinationId)) ||
      (packageId != null && !validId(packageId))
    ) {
      return res.status(400).json({
        message: "ID nuk është valide!"
      });
    }

    if (
      comment != null &&
      (typeof comment !== "string" || comment.length > 2000)
    ) {
      return res.status(400).json({
        message: "Komenti nuk është valid!"
      });
    }

    const newReview = await prisma.review.create({
      data: {
        userId: req.user.id,
        destinationId: destinationId == null
          ? null
          : Number(destinationId),
        packageId: packageId == null
          ? null
          : Number(packageId),
        rating,
        comment
      },
      include: reviewRelations
    });

    res.status(201).json(newReview);
  } catch (error) {
    if (error.code === "P2003") {
      return res.status(400).json({
        message: "Destinacioni ose paketa nuk ekziston!"
      });
    }

    res.status(500).json({
      message: "Gabim gjatë krijimit të vlerësimit!"
    });
  }
});

router.put("/:id", verifyToken, async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        message: "ID nuk është valide!"
      });
    }

    const id = Number(req.params.id);
    const { rating, comment } = req.body || {};

    const review = await prisma.review.findUnique({
      where: { id }
    });

    if (!review) {
      return res.status(404).json({
        message: "Vlerësimi nuk u gjet!"
      });
    }

    if (
      review.userId !== req.user.id &&
      req.user.role !== "ADMIN"
    ) {
      return res.status(403).json({
        message: "Nuk keni autorizim për këtë vlerësim!"
      });
    }

    if (
      rating !== undefined &&
      (!Number.isInteger(rating) || rating < 1 || rating > 5)
    ) {
      return res.status(400).json({
        message: "Rating duhet të jetë nga 1 deri në 5!"
      });
    }

    if (
      comment != null &&
      (typeof comment !== "string" || comment.length > 2000)
    ) {
      return res.status(400).json({
        message: "Komenti nuk është valid!"
      });
    }

    const updatedReview = await prisma.review.update({
      where: { id },
      data: { rating, comment },
      include: reviewRelations
    });

    res.json({
      message: "Vlerësimi u përditësua me sukses!",
      data: updatedReview
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        message: "Vlerësimi nuk u gjet!"
      });
    }

    res.status(500).json({
      message: "Gabim gjatë përditësimit të vlerësimit!"
    });
  }
});

router.delete("/:id", verifyToken, async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        message: "ID nuk është valide!"
      });
    }

    const id = Number(req.params.id);

    const review = await prisma.review.findUnique({
      where: { id }
    });

    if (!review) {
      return res.status(404).json({
        message: "Vlerësimi nuk u gjet!"
      });
    }

    if (
      review.userId !== req.user.id &&
      req.user.role !== "ADMIN"
    ) {
      return res.status(403).json({
        message: "Nuk keni autorizim për këtë veprim!"
      });
    }

    await prisma.review.delete({
      where: { id }
    });

    res.json({
      message: "Vlerësimi u fshi me sukses!"
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        message: "Vlerësimi nuk u gjet!"
      });
    }

    res.status(500).json({
      message: "Gabim gjatë fshirjes së vlerësimit!"
    });
  }
});

module.exports = router;