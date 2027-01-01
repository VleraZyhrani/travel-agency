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
    "A booking conflict occurred. Please try again!"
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
      "Booking seats cannot be restored!"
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
      message: "Booking not found!"
    });
  }

  if (error.code === "P2003") {
    return res.status(409).json({
      message: "The booking has related records!"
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
      "Error retrieving bookings!"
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
        message: "The booking details are invalid!"
      });
    }

    const newBooking = await runTransaction(async (tx) => {
      const packageData = await tx.package.findUnique({
        where: { id: parsedPackageId }
      });

      if (!packageData) {
        throw new BookingError(
          404,
          "Package not found!"
        );
      }

      if (packageData.startDate.getTime() <= Date.now()) {
        throw new BookingError(
          409,
          "You cannot book a trip that has started or ended!"
        );
      }

      if (packageData.availableSeats < people) {
        throw new BookingError(
          409,
          "Not enough seats are available!"
        );
      }

      const totalPrice = packageData.price.mul(people);

      if (totalPrice.lt(0) || totalPrice.gt("99999999.99")) {
        throw new BookingError(
          400,
          "The booking value is invalid!"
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
          "Not enough seats are available!"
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
      "Error creating the booking!"
    );
  }
});

router.put("/:id", verifyToken, async (req, res) => {
  try {
    const id = positiveInt(req.params.id);
    const { status } = req.body || {};

    if (!id) {
      return res.status(400).json({
        message: "ID is invalid!"
      });
    }

    const updatedBooking = await runTransaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id }
      });

      if (!booking) {
        throw new BookingError(
          404,
          "Booking not found!"
        );
      }

      if (req.user.role !== "ADMIN") {
        if (booking.userId !== req.user.id) {
          throw new BookingError(
            403,
            "You are not authorized for this booking!"
          );
        }

        if (status !== "CANCELLED") {
          throw new BookingError(
            403,
            "The customer can only cancel the booking!"
          );
        }
      }

      if (!validStatuses.includes(status)) {
        throw new BookingError(
          400,
          "The status is invalid!"
        );
      }

      if (booking.status === "CANCELLED") {
        throw new BookingError(
          409,
          "The booking has already been canceled!"
        );
      }

      if (!activeStatuses.includes(booking.status)) {
        throw new BookingError(
          409,
          "The booking cannot be updated!"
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
          "The booking was modified in the meantime!"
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
        ? "The booking was canceled successfully!"
        : "The booking was updated successfully!",
      data: updatedBooking
    });
  } catch (error) {
    handleError(
      res,
      error,
      "Error updating the booking!"
    );
  }
});

router.delete("/:id", verifyToken, isAdmin, async (req, res) => {
  try {
    const id = positiveInt(req.params.id);

    if (!id) {
      return res.status(400).json({
        message: "ID is invalid!"
      });
    }

    await runTransaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id }
      });

      if (!booking) {
        throw new BookingError(
          404,
          "Booking not found!"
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
      message: "The booking was deleted successfully!"
    });
  } catch (error) {
    handleError(
      res,
      error,
      "Error deleting the booking!"
    );
  }
});

module.exports = router;