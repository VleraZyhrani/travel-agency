const { verifyToken, isAdmin } = require("../middleware/authMiddleware");
const express = require("express");
const router = express.Router();
const prisma = require("../config/prisma");

router.get("/", verifyToken, async (req, res) => {
  try {
    const bookings = await prisma.booking.findMany({
      where: req.user.role === "ADMIN"
        ? {}
        : { userId: req.user.id },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true
          }
        },
        package: true
      }
    });

    res.json(bookings);
  } catch (error) {
    res.status(500).json({
      message: "Gabim gjatë marrjes së rezervimeve!"
    });
  }
});

router.post("/", verifyToken, async (req, res) => {
  try {
    const { packageId, numberOfPeople = 1 } = req.body;

    const parsedPackageId = Number(packageId);
    const people = Number(numberOfPeople);

    if (
      !Number.isInteger(parsedPackageId) ||
      parsedPackageId <= 0 ||
      !Number.isInteger(people) ||
      people <= 0 ||
      people > 2147483647
    ) {
      return res.status(400).json({
        message: "Të dhënat e rezervimit nuk janë valide!"
      });
    }

    const packageData = await prisma.package.findUnique({
      where: { id: parsedPackageId }
    });

    if (!packageData) {
      return res.status(404).json({
        message: "Paketa nuk u gjet!"
      });
    }

    const totalPrice = packageData.price.mul(people);

    if (totalPrice.gt("99999999.99")) {
      return res.status(400).json({
        message: "Vlera e rezervimit është shumë e madhe!"
      });
    }

    const newBooking = await prisma.booking.create({
      data: {
        userId: req.user.id,
        packageId: parsedPackageId,
        numberOfPeople: people,
        totalPrice,
        status: "PENDING"
      }
    });

    res.status(201).json(newBooking);
  } catch (error) {
    res.status(500).json({
      message: "Gabim gjatë krijimit të rezervimit!"
    });
  }
});

router.put("/:id", verifyToken, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { status } = req.body;

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "ID nuk është valide!"
      });
    }

    const booking = await prisma.booking.findUnique({
      where: { id }
    });

    if (!booking) {
      return res.status(404).json({
        message: "Rezervimi nuk u gjet!"
      });
    }

    if (req.user.role !== "ADMIN") {
      if (booking.userId !== req.user.id) {
        return res.status(403).json({
          message: "Nuk keni autorizim për këtë rezervim!"
        });
      }

      if (status !== "CANCELLED") {
        return res.status(403).json({
          message: "Klienti mund vetëm ta anulojë rezervimin!"
        });
      }

      const result = await prisma.booking.updateMany({
        where: {
          id,
          userId: req.user.id,
          status: {
            in: ["PENDING", "CONFIRMED"]
          }
        },
        data: {
          status: "CANCELLED"
        }
      });

      if (result.count === 0) {
        return res.status(409).json({
          message: "Rezervimi nuk mund të anulohet!"
        });
      }

      const updatedBooking = await prisma.booking.findUnique({
        where: { id }
      });

      return res.json({
        message: "Rezervimi u anulua me sukses!",
        data: updatedBooking
      });
    }

    if (!["PENDING", "CONFIRMED", "CANCELLED"].includes(status)) {
      return res.status(400).json({
        message: "Statusi nuk është valid!"
      });
    }

    const updatedBooking = await prisma.booking.update({
      where: { id },
      data: { status }
    });

    res.json({
      message: "Rezervimi u përditësua me sukses!",
      data: updatedBooking
    });
  } catch (error) {
    res.status(500).json({
      message: "Gabim gjatë përditësimit të rezervimit!"
    });
  }
});

router.delete("/:id", verifyToken, isAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "ID nuk është valide!"
      });
    }

    await prisma.booking.delete({
      where: { id }
    });

    res.json({
      message: "Rezervimi u fshi me sukses!"
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        message: "Rezervimi nuk u gjet!"
      });
    }

    if (error.code === "P2003") {
      return res.status(409).json({
        message: "Rezervimi ka të dhëna të lidhura!"
      });
    }

    res.status(500).json({
      message: "Gabim gjatë fshirjes së rezervimit!"
    });
  }
});

module.exports = router;