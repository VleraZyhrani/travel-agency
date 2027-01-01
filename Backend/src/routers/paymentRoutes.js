const { verifyToken, isAdmin } = require("../middleware/authMiddleware");
const express = require("express");
const router = express.Router();
const prisma = require("../config/prisma");

const validId = (id) =>
  (typeof id === "number" ||
    (typeof id === "string" && /^\d+$/.test(id))) &&
  Number.isInteger(Number(id)) &&
  Number(id) > 0 &&
  Number(id) <= 2147483647;

router.get("/", verifyToken, async (req, res) => {
  try {
    const payments = await prisma.payment.findMany({
      where: req.user.role === "ADMIN"
        ? {}
        : { booking: { userId: req.user.id } },
      include: { booking: true }
    });

    res.json(payments);
  } catch (error) {
    res.status(500).json({
      message: "Error retrieving payments!"
    });
  }
});

router.get("/:id", verifyToken, async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        message: "ID is invalid!"
      });
    }

    const id = Number(req.params.id);

    const payment = await prisma.payment.findUnique({
      where: { id },
      include: { booking: true }
    });

    if (!payment) {
      return res.status(404).json({
        message: "Payment not found!"
      });
    }

    if (
      payment.booking.userId !== req.user.id &&
      req.user.role !== "ADMIN"
    ) {
      return res.status(403).json({
        message: "You are not authorized for this payment!"
      });
    }

    res.json(payment);
  } catch (error) {
    res.status(500).json({
      message: "Error retrieving the payment!"
    });
  }
});

router.post("/", verifyToken, async (req, res) => {
  try {
    const { bookingId, method } = req.body || {};

    if (!validId(bookingId)) {
      return res.status(400).json({
        message: "Booking ID is invalid!"
      });
    }

    const id = Number(bookingId);

    if (
      typeof method !== "string" ||
      !method.trim() ||
      method.length > 100
    ) {
      return res.status(400).json({
        message: "The payment method is invalid!"
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id }
      });

      if (!booking) {
        return {
          status: 404,
          message: "Booking not found!"
        };
      }

      if (
        booking.userId !== req.user.id &&
        req.user.role !== "ADMIN"
      ) {
        return {
          status: 403,
          message: "You are not authorized for this booking!"
        };
      }

      if (!["PENDING", "CONFIRMED"].includes(booking.status)) {
        return {
          status: 409,
          message: "The booking cannot be paid!"
        };
      }

      if (booking.totalPrice.lte(0)) {
        return {
          status: 400,
          message: "The payment amount must be positive!"
        };
      }

      const existingPayment = await tx.payment.findFirst({
        where: {
          bookingId: id,
          status: {
            in: ["PENDING", "PAID"]
          }
        }
      });

      if (existingPayment) {
        return {
          status: 409,
          message: "An active payment already exists!"
        };
      }

      const payment = await tx.payment.create({
        data: {
          bookingId: id,
          amount: booking.totalPrice,
          method: method.trim(),
          status: "PENDING"
        }
      });

      return { status: 201, payment };
    }, {
      isolationLevel: "Serializable"
    });

    if (result.status !== 201) {
      return res.status(result.status).json({
        message: result.message
      });
    }

    res.status(201).json(result.payment);
  } catch (error) {
    if (error.code === "P2034") {
      return res.status(409).json({
        message: "Please try creating the payment again!"
      });
    }

    res.status(500).json({
      message: "Error creating the payment!"
    });
  }
});

router.put("/:id", verifyToken, isAdmin, async (req, res) => {
  try {
    const { status } = req.body || {};

    if (!validId(req.params.id)) {
      return res.status(400).json({
        message: "ID is invalid!"
      });
    }

    const id = Number(req.params.id);

    if (!["PAID", "FAILED", "CANCELLED"].includes(status)) {
      return res.status(400).json({
        message: "The payment status is invalid!"
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { id },
        include: { booking: true }
      });

      if (!payment) {
        return {
          status: 404,
          message: "Payment not found!"
        };
      }

      if (
        status === "PAID" &&
        !["PENDING", "CONFIRMED"].includes(payment.booking.status)
      ) {
        return {
          status: 409,
          message: "The payment cannot be confirmed for this booking!"
        };
      }

      const updated = await tx.payment.updateMany({
        where: {
          id,
          status: "PENDING"
        },
        data: { status }
      });

      if (updated.count === 0) {
        return {
          status: 409,
          message: "Only pending payments can be changed!"
        };
      }

      if (status === "PAID") {
        await tx.booking.update({
          where: { id: payment.bookingId },
          data: { status: "CONFIRMED" }
        });
      }

      const updatedPayment = await tx.payment.findUnique({
        where: { id }
      });

      return {
        status: 200,
        payment: updatedPayment
      };
    }, {
      isolationLevel: "Serializable"
    });

    if (result.status !== 200) {
      return res.status(result.status).json({
        message: result.message
      });
    }

    res.json({
      message: "The payment was updated successfully!",
      data: result.payment
    });
  } catch (error) {
    if (error.code === "P2034") {
      return res.status(409).json({
        message: "An update conflict occurred. Please try again!"
      });
    }

    res.status(500).json({
      message: "Error updating the payment!"
    });
  }
});

router.delete("/:id", verifyToken, isAdmin, async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        message: "ID is invalid!"
      });
    }

    const id = Number(req.params.id);

    const payment = await prisma.payment.findUnique({
      where: { id }
    });

    if (!payment) {
      return res.status(404).json({
        message: "Payment not found!"
      });
    }

    const result = await prisma.payment.deleteMany({
      where: {
        id,
        status: {
          in: ["PENDING", "FAILED", "CANCELLED"]
        }
      }
    });

    if (result.count === 0) {
      return res.status(409).json({
        message: "A completed payment cannot be deleted!"
      });
    }

    res.json({
      message: "The payment was deleted successfully!"
    });
  } catch (error) {
    res.status(500).json({
      message: "Error deleting the payment!"
    });
  }
});

module.exports = router;