const { verifyToken, isAdmin } = require("../middleware/authMiddleware");
const express = require("express");
const router = express.Router();
const prisma = require("../config/prisma");

const MAX_INT = 2147483647;
const activeStatuses = ["PENDING", "CONFIRMED"];
const validStatuses = ["PENDING", "CONFIRMED", "CANCELLED"];

class BookingError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function positiveInt(value) {
  if (
    typeof value !== "number" &&
    !(typeof value === "string" && /^\d+$/.test(value))
  ) {
    return null;
  }

  const number = Number(value);

  return Number.isInteger(number) &&
    number > 0 &&
    number <= MAX_INT
    ? number
    : null;
}

async function runTransaction(action) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await prisma.$transaction(action, {
        isolationLevel: "Serializable"
      });
    } catch (error) {
      if (error.code !== "P2034") {
        throw error;
      }
    }
  }

  throw new BookingError(
    409,
    "Konflikt gjatë rezervimit. Provojeni përsëri!"
  );
}

async function restoreSeats(tx, booking) {
  const result = await tx.package.updateMany({
    where: {
      id: booking.packageId,
      availableSeats: {
        lte: MAX_INT - booking.numberOfPeople
      }
    },
    data: {
      availableSeats: {
        increment: booking.numberOfPeople
      }
    }
  });

  if (result.count !== 1) {
    throw new BookingError(
      409,
      "Vendet e rezervimit nuk mund të rikthehen!"
    );
  }
}

function handleError(res, error, message) {
  if (error instanceof BookingError) {
    return res.status(error.status).json({
      message: error.message
    });
  }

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

  return res.status(500).json({ message });
}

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
    handleError(
      res,
      error,
      "Gabim gjatë marrjes së rezervimeve!"
    );
  }
});

router.post("/", verifyToken, async (req, res) => {
  try {
    const {
      packageId,
      numberOfPeople = 1
    } = req.body || {};

    const parsedPackageId = positiveInt(packageId);
    const people = positiveInt(numberOfPeople);

    if (!parsedPackageId || !people) {
      return res.status(400).json({
        message: "Të dhënat e rezervimit nuk janë valide!"
      });
    }

    const newBooking = await runTransaction(async (tx) => {
      const packageData = await tx.package.findUnique({
        where: { id: parsedPackageId }
      });

      if (!packageData) {
        throw new BookingError(
          404,
          "Paketa nuk u gjet!"
        );
      }

      if (packageData.startDate.getTime() <= Date.now()) {
        throw new BookingError(
          409,
          "Nuk mund të rezervoni një udhëtim që ka filluar ose ka përfunduar!"
        );
      }

      if (packageData.availableSeats < people) {
        throw new BookingError(
          409,
          "Nuk ka vende të mjaftueshme!"
        );
      }

      const totalPrice = packageData.price.mul(people);

      if (totalPrice.lt(0) || totalPrice.gt("99999999.99")) {
        throw new BookingError(
          400,
          "Vlera e rezervimit nuk është valide!"
        );
      }

      const result = await tx.package.updateMany({
        where: {
          id: parsedPackageId,
          availableSeats: {
            gte: people
          }
        },
        data: {
          availableSeats: {
            decrement: people
          }
        }
      });

      if (result.count === 0) {
        throw new BookingError(
          409,
          "Nuk ka vende të mjaftueshme!"
        );
      }

      return tx.booking.create({
        data: {
          userId: req.user.id,
          packageId: parsedPackageId,
          numberOfPeople: people,
          totalPrice,
          status: "PENDING"
        }
      });
    });

    res.status(201).json(newBooking);
  } catch (error) {
    handleError(
      res,
      error,
      "Gabim gjatë krijimit të rezervimit!"
    );
  }
});

router.put("/:id", verifyToken, async (req, res) => {
  try {
    const id = positiveInt(req.params.id);
    const { status } = req.body || {};

    if (!id) {
      return res.status(400).json({
        message: "ID nuk është valide!"
      });
    }

    const updatedBooking = await runTransaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id }
      });

      if (!booking) {
        throw new BookingError(
          404,
          "Rezervimi nuk u gjet!"
        );
      }

      if (req.user.role !== "ADMIN") {
        if (booking.userId !== req.user.id) {
          throw new BookingError(
            403,
            "Nuk keni autorizim për këtë rezervim!"
          );
        }

        if (status !== "CANCELLED") {
          throw new BookingError(
            403,
            "Klienti mund vetëm ta anulojë rezervimin!"
          );
        }
      }

      if (!validStatuses.includes(status)) {
        throw new BookingError(
          400,
          "Statusi nuk është valid!"
        );
      }

      if (booking.status === "CANCELLED") {
        throw new BookingError(
          409,
          "Rezervimi është anuluar më herët!"
        );
      }

      if (!activeStatuses.includes(booking.status)) {
        throw new BookingError(
          409,
          "Rezervimi nuk mund të përditësohet!"
        );
      }

      if (booking.status === status) {
        return booking;
      }

      const result = await tx.booking.updateMany({
        where: {
          id,
          status: booking.status
        },
        data: { status }
      });

      if (result.count !== 1) {
        throw new BookingError(
          409,
          "Rezervimi është ndryshuar ndërkohë!"
        );
      }

      if (status === "CANCELLED") {
        await restoreSeats(tx, booking);
      }

      return tx.booking.findUnique({
        where: { id }
      });
    });

    res.json({
      message: status === "CANCELLED"
        ? "Rezervimi u anulua me sukses!"
        : "Rezervimi u përditësua me sukses!",
      data: updatedBooking
    });
  } catch (error) {
    handleError(
      res,
      error,
      "Gabim gjatë përditësimit të rezervimit!"
    );
  }
});

router.delete("/:id", verifyToken, isAdmin, async (req, res) => {
  try {
    const id = positiveInt(req.params.id);

    if (!id) {
      return res.status(400).json({
        message: "ID nuk është valide!"
      });
    }

    await runTransaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id }
      });

      if (!booking) {
        throw new BookingError(
          404,
          "Rezervimi nuk u gjet!"
        );
      }

      await tx.booking.delete({
        where: { id }
      });

      if (activeStatuses.includes(booking.status)) {
        await restoreSeats(tx, booking);
      }
    });

    res.json({
      message: "Rezervimi u fshi me sukses!"
    });
  } catch (error) {
    handleError(
      res,
      error,
      "Gabim gjatë fshirjes së rezervimit!"
    );
  }
});

module.exports = router;