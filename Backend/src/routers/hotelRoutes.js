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
      error: "Gabim gjatë marrjes së hoteleve!"
    });
  }
});

router.get("/:id", async (req, res) => {
  try {
    if (!validInteger(req.params.id)) {
      return res.status(400).json({
        error: "ID nuk është valide!"
      });
    }

    const hotel = await prisma.hotel.findUnique({
      where: { id: Number(req.params.id) }
    });

    if (!hotel) {
      return res.status(404).json({
        error: "Hoteli nuk u gjet!"
      });
    }

    res.json(hotel);
  } catch (error) {
    res.status(500).json({
      error: "Gabim gjatë marrjes së hotelit!"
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
        error: "Emri dhe qyteti janë të detyrueshëm!"
      });
    }

    if (address != null && typeof address !== "string") {
      return res.status(400).json({
        error: "Adresa nuk është valide!"
      });
    }

    if (!validPrice(nightlyPrice)) {
      return res.status(400).json({
        error: "Çmimi për natë nuk është valid!"
      });
    }

    if (!validInteger(availableRooms, 0)) {
      return res.status(400).json({
        error: "Numri i dhomave nuk është valid!"
      });
    }

    if (!validInteger(packageId)) {
      return res.status(400).json({
        error: "Package ID nuk është valide!"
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
        error: "Paketa e zgjedhur nuk ekziston!"
      });
    }

    res.status(500).json({
      error: "Gabim gjatë krijimit të hotelit!"
    });
  }
});

router.put("/:id", verifyToken, isAdmin, async (req, res) => {
  try {
    if (!validInteger(req.params.id)) {
      return res.status(400).json({
        error: "ID nuk është valide!"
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
        error: "Emri ose qyteti nuk është valid!"
      });
    }

    if (address != null && typeof address !== "string") {
      return res.status(400).json({
        error: "Adresa nuk është valide!"
      });
    }

    if (
      nightlyPrice !== undefined &&
      !validPrice(nightlyPrice)
    ) {
      return res.status(400).json({
        error: "Çmimi për natë nuk është valid!"
      });
    }

    if (
      availableRooms !== undefined &&
      !validInteger(availableRooms, 0)
    ) {
      return res.status(400).json({
        error: "Numri i dhomave nuk është valid!"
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
      message: "Hoteli u perditesua me sukses!",
      data: updatedHotel
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        error: "Hoteli nuk u gjet!"
      });
    }

    res.status(500).json({
      error: "Gabim gjatë përditësimit të hotelit!"
    });
  }
});

router.delete("/:id", verifyToken, isAdmin, async (req, res) => {
  try {
    if (!validInteger(req.params.id)) {
      return res.status(400).json({
        error: "ID nuk është valide!"
      });
    }

    await prisma.hotel.delete({
      where: { id: Number(req.params.id) }
    });

    res.json({
      message: "Hoteli u fshi me sukses!"
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        error: "Hoteli nuk u gjet!"
      });
    }

    if (error.code === "P2003") {
      return res.status(409).json({
        error: "Hoteli ka të dhëna të lidhura!"
      });
    }

    res.status(500).json({
      error: "Gabim gjatë fshirjes së hotelit!"
    });
  }
});

module.exports = router;