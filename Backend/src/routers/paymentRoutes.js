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
      message: "Gabim gjatë marrjes së pagesave!"
    });
  }
});

router.get("/:id", verifyToken, async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        message: "ID nuk është valide!"
      });
    }

    const id = Number(req.params.id);

    const payment = await prisma.payment.findUnique({
      where: { id },
      include: { booking: true }
    });

    if (!payment) {
      return res.status(404).json({
        message: "Pagesa nuk u gjet!"
      });
    }

    if (
      payment.booking.userId !== req.user.id &&
      req.user.role !== "ADMIN"
    ) {
      return res.status(403).json({
        message: "Nuk keni autorizim për këtë pagesë!"
      });
    }

    res.json(payment);
  } catch (error) {
    res.status(500).json({
      message: "Gabim gjatë marrjes së pagesës!"
    });
  }
});

router.post("/", verifyToken, async (req, res) => {
  try {
    const { bookingId, method } = req.body || {};

    if (!validId(bookingId)) {
      return res.status(400).json({
        message: "Booking ID nuk është valide!"
      });
    }

    const id = Number(bookingId);

    if (
      typeof method !== "string" ||
      !method.trim() ||
      method.length > 100
    ) {
      return res.status(400).json({
        message: "Metoda e pagesës nuk është valide!"
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id }
      });

      if (!booking) {
        return {
          status: 404,
          message: "Rezervimi nuk u gjet!"
        };
      }

      if (
        booking.userId !== req.user.id &&
        req.user.role !== "ADMIN"
      ) {
        return {
          status: 403,
          message: "Nuk keni autorizim për këtë rezervim!"
        };
      }

      if (!["PENDING", "CONFIRMED"].includes(booking.status)) {
        return {
          status: 409,
          message: "Rezervimi nuk mund të paguhet!"
        };
      }

      if (booking.totalPrice.lte(0)) {
        return {
          status: 400,
          message: "Shuma e pagesës duhet të jetë pozitive!"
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
          message: "Ekziston tashmë një pagesë aktive!"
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
        message: "Provo përsëri krijimin e pagesës!"
      });
    }

    res.status(500).json({
      message: "Gabim gjatë krijimit të pagesës!"
    });
  }
});

router.put("/:id", verifyToken, isAdmin, async (req, res) => {
  try {
    const { status } = req.body || {};

    if (!validId(req.params.id)) {
      return res.status(400).json({
        message: "ID nuk është valide!"
      });
    }

    const id = Number(req.params.id);

    if (!["PAID", "FAILED", "CANCELLED"].includes(status)) {
      return res.status(400).json({
        message: "Statusi i pagesës nuk është valid!"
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
          message: "Pagesa nuk u gjet!"
        };
      }

      if (
        status === "PAID" &&
        !["PENDING", "CONFIRMED"].includes(payment.booking.status)
      ) {
        return {
          status: 409,
          message: "Pagesa nuk mund të konfirmohet për këtë rezervim!"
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
          message: "Vetëm pagesat në pritje mund të ndryshohen!"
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
      message: "Pagesa u përditësua me sukses!",
      data: result.payment
    });
  } catch (error) {
    if (error.code === "P2034") {
      return res.status(409).json({
        message: "Konflikt gjatë përditësimit. Provojeni përsëri!"
      });
    }

    res.status(500).json({
      message: "Gabim gjatë përditësimit të pagesës!"
    });
  }
});

router.delete("/:id", verifyToken, isAdmin, async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        message: "ID nuk është valide!"
      });
    }

    const id = Number(req.params.id);

    const payment = await prisma.payment.findUnique({
      where: { id }
    });

    if (!payment) {
      return res.status(404).json({
        message: "Pagesa nuk u gjet!"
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
        message: "Pagesa e përfunduar nuk mund të fshihet!"
      });
    }

    res.json({
      message: "Pagesa u fshi me sukses!"
    });
  } catch (error) {
    res.status(500).json({
      message: "Gabim gjatë fshirjes së pagesës!"
    });
  }
});

module.exports = router;