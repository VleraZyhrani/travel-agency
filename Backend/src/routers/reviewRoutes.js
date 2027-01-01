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
      message: "Error retrieving reviews!"
    });
  }
});

router.get("/:id", async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        message: "ID is invalid!"
      });
    }

    const id = Number(req.params.id);

    const review = await prisma.review.findUnique({
      where: { id },
      include: reviewRelations
    });

    if (!review) {
      return res.status(404).json({
        message: "Review not found!"
      });
    }

    res.json(review);
  } catch (error) {
    res.status(500).json({
      message: "Error retrieving the review!"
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
        message: "Rating must be between 1 and 5!"
      });
    }

    if ((destinationId == null) === (packageId == null)) {
      return res.status(400).json({
        message: "Choose only destinationId or packageId!"
      });
    }

    if (
      (destinationId != null && !validId(destinationId)) ||
      (packageId != null && !validId(packageId))
    ) {
      return res.status(400).json({
        message: "ID is invalid!"
      });
    }

    if (
      comment != null &&
      (typeof comment !== "string" || comment.length > 2000)
    ) {
      return res.status(400).json({
        message: "The comment is invalid!"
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
        message: "The destination or package does not exist!"
      });
    }

    res.status(500).json({
      message: "Error creating the review!"
    });
  }
});

router.put("/:id", verifyToken, async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        message: "ID is invalid!"
      });
    }

    const id = Number(req.params.id);
    const { rating, comment } = req.body || {};

    const review = await prisma.review.findUnique({
      where: { id }
    });

    if (!review) {
      return res.status(404).json({
        message: "Review not found!"
      });
    }

    if (
      review.userId !== req.user.id &&
      req.user.role !== "ADMIN"
    ) {
      return res.status(403).json({
        message: "You are not authorized for this review!"
      });
    }

    if (
      rating !== undefined &&
      (!Number.isInteger(rating) || rating < 1 || rating > 5)
    ) {
      return res.status(400).json({
        message: "Rating must be between 1 and 5!"
      });
    }

    if (
      comment != null &&
      (typeof comment !== "string" || comment.length > 2000)
    ) {
      return res.status(400).json({
        message: "The comment is invalid!"
      });
    }

    const updatedReview = await prisma.review.update({
      where: { id },
      data: { rating, comment },
      include: reviewRelations
    });

    res.json({
      message: "The review was updated successfully!",
      data: updatedReview
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        message: "Review not found!"
      });
    }

    res.status(500).json({
      message: "Error updating the review!"
    });
  }
});

router.delete("/:id", verifyToken, async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        message: "ID is invalid!"
      });
    }

    const id = Number(req.params.id);

    const review = await prisma.review.findUnique({
      where: { id }
    });

    if (!review) {
      return res.status(404).json({
        message: "Review not found!"
      });
    }

    if (
      review.userId !== req.user.id &&
      req.user.role !== "ADMIN"
    ) {
      return res.status(403).json({
        message: "You are not authorized for this action!"
      });
    }

    await prisma.review.delete({
      where: { id }
    });

    res.json({
      message: "The review was deleted successfully!"
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        message: "Review not found!"
      });
    }

    res.status(500).json({
      message: "Error deleting the review!"
    });
  }
});

module.exports = router;