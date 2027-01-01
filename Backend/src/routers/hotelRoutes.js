const { verifyToken, isAdmin } = require("../middleware/authMiddleware");
const express = require("express");
const router = express.Router();
const prisma = require("../config/prisma");

function validInteger(value, minimum = 1) {
  return (
    (typeof value === "number" ||
      (typeof value === "string" && /^\d+$/.test(value))) &&
    Number.isInteger(Number(value)) &&
    Number(value) >= minimum &&
    Number(value) <= 2147483647
  );
}

function validPrice(value) {
  return (
    (typeof value === "number" || typeof value === "string") &&
    /^\d+(\.\d{1,2})?$/.test(String(value)) &&
    Number.isFinite(Number(value)) &&
    Number(value) >= 0 &&
    Number(value) <= 99999999.99
  );
}

router.get("/", async (req, res) => {
  try {
    const hotels = await prisma.hotel.findMany({
      include: { package: true }
    });

    res.json(hotels);
  } catch (error) {
    res.status(500).json({
      error: "Error retrieving hotels!"
    });
  }
});

router.get("/:id", async (req, res) => {
  try {
    if (!validInteger(req.params.id)) {
      return res.status(400).json({
        error: "ID is invalid!"
      });
    }

    const hotel = await prisma.hotel.findUnique({
      where: { id: Number(req.params.id) }
    });

    if (!hotel) {
      return res.status(404).json({
        error: "Hotel not found!"
      });
    }

    res.json(hotel);
  } catch (error) {
    res.status(500).json({
      error: "Error retrieving the hotel!"
    });
  }
});

router.post("/", verifyToken, isAdmin, async (req, res) => {
  try {
    const {
      name,
      city,
      address,
      nightlyPrice,
      availableRooms,
      packageId
    } = req.body || {};

    if (
      typeof name !== "string" || !name.trim() ||
      typeof city !== "string" || !city.trim()
    ) {
      return res.status(400).json({
        error: "Name and city are required!"
      });
    }

    if (address != null && typeof address !== "string") {
      return res.status(400).json({
        error: "The address is invalid!"
      });
    }

    if (!validPrice(nightlyPrice)) {
      return res.status(400).json({
        error: "The nightly price is invalid!"
      });
    }

    if (!validInteger(availableRooms, 0)) {
      return res.status(400).json({
        error: "The number of rooms is invalid!"
      });
    }

    if (!validInteger(packageId)) {
      return res.status(400).json({
        error: "Package ID is invalid!"
      });
    }

    const newHotel = await prisma.hotel.create({
      data: {
        name: name.trim(),
        city: city.trim(),
        address,
        nightlyPrice: String(nightlyPrice),
        availableRooms: Number(availableRooms),
        packageId: Number(packageId)
      }
    });

    res.status(201).json(newHotel);
  } catch (error) {
    if (error.code === "P2003") {
      return res.status(400).json({
        error: "The selected package does not exist!"
      });
    }

    res.status(500).json({
      error: "Error creating the hotel!"
    });
  }
});

router.put("/:id", verifyToken, isAdmin, async (req, res) => {
  try {
    if (!validInteger(req.params.id)) {
      return res.status(400).json({
        error: "ID is invalid!"
      });
    }

    const {
      name,
      city,
      address,
      nightlyPrice,
      availableRooms
    } = req.body || {};

    if (
      (name !== undefined &&
        (typeof name !== "string" || !name.trim())) ||
      (city !== undefined &&
        (typeof city !== "string" || !city.trim()))
    ) {
      return res.status(400).json({
        error: "Name or city is invalid!"
      });
    }

    if (address != null && typeof address !== "string") {
      return res.status(400).json({
        error: "The address is invalid!"
      });
    }

    if (
      nightlyPrice !== undefined &&
      !validPrice(nightlyPrice)
    ) {
      return res.status(400).json({
        error: "The nightly price is invalid!"
      });
    }

    if (
      availableRooms !== undefined &&
      !validInteger(availableRooms, 0)
    ) {
      return res.status(400).json({
        error: "The number of rooms is invalid!"
      });
    }

    const updatedHotel = await prisma.hotel.update({
      where: { id: Number(req.params.id) },
      data: {
        name: name !== undefined
          ? name.trim()
          : undefined,
        city: city !== undefined
          ? city.trim()
          : undefined,
        address,
        nightlyPrice: nightlyPrice !== undefined
          ? String(nightlyPrice)
          : undefined,
        availableRooms: availableRooms !== undefined
          ? Number(availableRooms)
          : undefined
      }
    });

    res.json({
      message: "The hotel was updated successfully!",
      data: updatedHotel
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        error: "Hotel not found!"
      });
    }

    res.status(500).json({
      error: "Error updating the hotel!"
    });
  }
});

router.delete("/:id", verifyToken, isAdmin, async (req, res) => {
  try {
    if (!validInteger(req.params.id)) {
      return res.status(400).json({
        error: "ID is invalid!"
      });
    }

    await prisma.hotel.delete({
      where: { id: Number(req.params.id) }
    });

    res.json({
      message: "The hotel was deleted successfully!"
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        error: "Hotel not found!"
      });
    }

    if (error.code === "P2003") {
      return res.status(409).json({
        error: "The hotel has related records!"
      });
    }

    res.status(500).json({
      error: "Error deleting the hotel!"
    });
  }
});

module.exports = router;