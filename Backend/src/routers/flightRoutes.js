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

const validText = (value) =>
  typeof value === "string" && value.trim().length > 0;

const validDate = (value) =>
  typeof value === "string" && !isNaN(Date.parse(value));

router.get("/", async (req, res) => {
  try {
    const flights = await prisma.flight.findMany({
      include: { package: true }
    });

    res.json(flights);
  } catch (error) {
    res.status(500).json({
      error: "Gabim gjate marrjes se fluturimeve!"
    });
  }
});

router.get("/:id", async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        error: "ID nuk eshte valide!"
      });
    }

    const flight = await prisma.flight.findUnique({
      where: { id: Number(req.params.id) }
    });

    if (!flight) {
      return res.status(404).json({
        error: "Fluturimi nuk u gjet!"
      });
    }

    res.json(flight);
  } catch (error) {
    res.status(500).json({
      error: "Gabim gjate marrjes se fluturimit!"
    });
  }
});

router.post("/", verifyToken, isAdmin, async (req, res) => {
  try {
    const {
      airline,
      flightNumber,
      departureAirport,
      arrivalAirport,
      departureTime,
      arrivalTime,
      packageId
    } = req.body || {};

    if (
      !validText(airline) ||
      !validText(flightNumber) ||
      !validText(departureAirport) ||
      !validText(arrivalAirport)
    ) {
      return res.status(400).json({
        error: "Te dhenat e fluturimit nuk jane valide!"
      });
    }

    if (!validId(packageId)) {
      return res.status(400).json({
        error: "Package ID nuk eshte valide!"
      });
    }

    if (
      !validDate(departureTime) ||
      !validDate(arrivalTime) ||
      new Date(arrivalTime) <= new Date(departureTime)
    ) {
      return res.status(400).json({
        error: "Orari i fluturimit nuk eshte valid!"
      });
    }

    const newFlight = await prisma.flight.create({
      data: {
        airline: airline.trim(),
        flightNumber: flightNumber.trim(),
        departureAirport: departureAirport.trim(),
        arrivalAirport: arrivalAirport.trim(),
        departureTime: new Date(departureTime),
        arrivalTime: new Date(arrivalTime),
        packageId: Number(packageId)
      }
    });

    res.status(201).json(newFlight);
  } catch (error) {
    if (error.code === "P2003") {
      return res.status(400).json({
        error: "Paketa nuk ekziston!"
      });
    }

    res.status(500).json({
      error: "Gabim gjate krijimit te fluturimit!"
    });
  }
});

router.put("/:id", verifyToken, isAdmin, async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        error: "ID nuk eshte valide!"
      });
    }

    const id = Number(req.params.id);

    const {
      airline,
      flightNumber,
      departureAirport,
      arrivalAirport,
      departureTime,
      arrivalTime
    } = req.body || {};

    if (
      (airline !== undefined && !validText(airline)) ||
      (flightNumber !== undefined && !validText(flightNumber)) ||
      (departureAirport !== undefined && !validText(departureAirport)) ||
      (arrivalAirport !== undefined && !validText(arrivalAirport))
    ) {
      return res.status(400).json({
        error: "Te dhenat e fluturimit nuk jane valide!"
      });
    }

    if (
      (departureTime !== undefined && !validDate(departureTime)) ||
      (arrivalTime !== undefined && !validDate(arrivalTime))
    ) {
      return res.status(400).json({
        error: "Orari i fluturimit nuk eshte valid!"
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      const existingFlight = await tx.flight.findUnique({
        where: { id }
      });

      if (!existingFlight) {
        return {
          status: 404,
          error: "Fluturimi nuk u gjet!"
        };
      }

      const newDepartureTime = departureTime !== undefined
        ? new Date(departureTime)
        : existingFlight.departureTime;

      const newArrivalTime = arrivalTime !== undefined
        ? new Date(arrivalTime)
        : existingFlight.arrivalTime;

      if (newArrivalTime <= newDepartureTime) {
        return {
          status: 400,
          error: "Mberritja duhet te jete pas nisjes!"
        };
      }

      const updatedFlight = await tx.flight.update({
        where: { id },
        data: {
          airline: airline !== undefined
            ? airline.trim() : undefined,
          flightNumber: flightNumber !== undefined
            ? flightNumber.trim() : undefined,
          departureAirport: departureAirport !== undefined
            ? departureAirport.trim() : undefined,
          arrivalAirport: arrivalAirport !== undefined
            ? arrivalAirport.trim() : undefined,
          departureTime: departureTime !== undefined
            ? new Date(departureTime) : undefined,
          arrivalTime: arrivalTime !== undefined
            ? new Date(arrivalTime) : undefined
        }
      });

      return { data: updatedFlight };
    }, {
      isolationLevel: "Serializable"
    });

    if (result.error) {
      return res.status(result.status).json({
        error: result.error
      });
    }

    res.json({
      message: "Fluturimi u perditesua me sukses!",
      data: result.data
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        error: "Fluturimi nuk u gjet!"
      });
    }

    if (error.code === "P2034") {
      return res.status(409).json({
        error: "Konflikt gjate perditesimit. Provojeni perseri!"
      });
    }

    res.status(500).json({
      error: "Gabim gjate perditesimit te fluturimit!"
    });
  }
});

router.delete("/:id", verifyToken, isAdmin, async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        error: "ID nuk eshte valide!"
      });
    }

    await prisma.flight.delete({
      where: { id: Number(req.params.id) }
    });

    res.json({
      message: "Fluturimi u fshi me sukses!"
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        error: "Fluturimi nuk u gjet!"
      });
    }

    if (error.code === "P2003") {
      return res.status(409).json({
        error: "Fluturimi ka te dhena te lidhura!"
      });
    }

    res.status(500).json({
      error: "Gabim gjate fshirjes se fluturimit!"
    });
  }
});

module.exports = router;