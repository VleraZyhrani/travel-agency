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

function validDate(value) {
  return typeof value === "string" &&
    !isNaN(Date.parse(value));
}

function handleError(res, error, message, relationStatus = 400) {
  if (error.code === "P2025") {
    return res.status(404).json({
      error: "Paketa nuk eshte gjetur!"
    });
  }

  if (error.code === "P2003") {
    return res.status(relationStatus).json({
      error: "Paketa ka te dhena te lidhura ose referenca te pavlefshme!"
    });
  }

  if (error.code === "P2034") {
    return res.status(409).json({
      error: "Konflikt gjate ndryshimit. Provojeni perseri!"
    });
  }

  return res.status(500).json({ error: message });
}

router.get("/", async (req, res) => {
  try {
    const {
      destinationId,
      categoryId,
      minPrice,
      maxPrice,
      search,
      startDate
    } = req.query;

    const where = {};

    if (destinationId !== undefined) {
      if (!validInteger(destinationId)) {
        return res.status(400).json({ error: "destinationId nuk është valid!" });
      }
      where.destinationId = Number(destinationId);
    }

    if (categoryId !== undefined) {
      if (!validInteger(categoryId)) {
        return res.status(400).json({ error: "categoryId nuk është valid!" });
      }
      where.categoryId = Number(categoryId);
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      where.price = {};
      if (minPrice !== undefined) {
        if (!validPrice(minPrice)) {
          return res.status(400).json({ error: "minPrice nuk është valid!" });
        }
        where.price.gte = String(minPrice);
      }
      if (maxPrice !== undefined) {
        if (!validPrice(maxPrice)) {
          return res.status(400).json({ error: "maxPrice nuk është valid!" });
        }
        where.price.lte = String(maxPrice);
      }
    }

    if (startDate !== undefined) {
      if (!validDate(startDate)) {
        return res.status(400).json({ error: "startDate nuk është valide!" });
      }
      where.startDate = { gte: new Date(startDate) };
    }

    if (typeof search === "string" && search.trim()) {
      where.OR = [
        { title: { contains: search.trim() } },
        { description: { contains: search.trim() } }
      ];
    }

    const packages = await prisma.package.findMany({
      where,
      include: {
        destination: true,
        category: true
      }
    });

    res.json(packages);
  } catch (error) {
    handleError(res, error, "Gabim gjate marrjes se paketave!");
  }
});

router.get("/:id", async (req, res) => {
  try {
    if (!validInteger(req.params.id)) {
      return res.status(400).json({
        error: "ID nuk eshte valide!"
      });
    }

    const id = Number(req.params.id);

    const packageData = await prisma.package.findUnique({
      where: { id },
      include: {
        destination: true,
        category: true
      }
    });

    if (!packageData) {
      return res.status(404).json({
        error: "Paketa nuk u gjet!"
      });
    }

    res.json(packageData);
  } catch (error) {
    handleError(res, error, "Gabim gjate marrjes se paketes!");
  }
});

router.post("/", verifyToken, isAdmin, async (req, res) => {
  try {
    const {
      title,
      description,
      price,
      durationDays,
      availableSeats,
      destinationId,
      categoryId,
      startDate,
      endDate
    } = req.body || {};

    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        error: "Titulli eshte i detyrueshem!"
      });
    }

    if (description != null && typeof description !== "string") {
      return res.status(400).json({
        error: "Pershkrimi nuk eshte valid!"
      });
    }

    if (!validPrice(price)) {
      return res.status(400).json({
        error: "Cmimi nuk eshte valid!"
      });
    }

    if (!validInteger(destinationId)) {
      return res.status(400).json({
        error: "Destination ID nuk eshte valide!"
      });
    }

    if (
      !validDate(startDate) ||
      !validDate(endDate) ||
      new Date(endDate) <= new Date(startDate)
    ) {
      return res.status(400).json({
        error: "Datat e udhetimit nuk jane valide!"
      });
    }

    if (!validInteger(availableSeats, 0)) {
      return res.status(400).json({
        error: "Numri i vendeve nuk eshte valid!"
      });
    }

    if (categoryId != null && !validInteger(categoryId)) {
      return res.status(400).json({
        error: "Category ID nuk eshte valide!"
      });
    }

    if (durationDays != null && !validInteger(durationDays)) {
      return res.status(400).json({
        error: "Kohezgjatja nuk eshte valide!"
      });
    }

    const newPackage = await prisma.package.create({
      data: {
        title: title.trim(),
        description,
        price: String(price),
        durationDays: durationDays == null
          ? undefined
          : Number(durationDays),
        availableSeats: Number(availableSeats),
        destinationId: Number(destinationId),
        categoryId: categoryId == null
          ? undefined
          : Number(categoryId),
        startDate: new Date(startDate),
        endDate: new Date(endDate)
      }
    });

    res.status(201).json(newPackage);
  } catch (error) {
    handleError(res, error, "Gabim gjate krijimit te paketes!");
  }
});

router.put("/:id", verifyToken, isAdmin, async (req, res) => {
  try {
    if (!validInteger(req.params.id)) {
      return res.status(400).json({
        error: "ID nuk eshte valide!"
      });
    }

    const id = Number(req.params.id);

    const {
      title,
      description,
      price,
      durationDays,
      availableSeats,
      destinationId,
      categoryId,
      startDate,
      endDate
    } = req.body || {};

    if (
      title !== undefined &&
      (typeof title !== "string" || !title.trim())
    ) {
      return res.status(400).json({
        error: "Titulli nuk eshte valid!"
      });
    }

    if (description != null && typeof description !== "string") {
      return res.status(400).json({
        error: "Pershkrimi nuk eshte valid!"
      });
    }

    if (price !== undefined && !validPrice(price)) {
      return res.status(400).json({
        error: "Cmimi nuk eshte valid!"
      });
    }

    if (
      availableSeats !== undefined &&
      !validInteger(availableSeats, 0)
    ) {
      return res.status(400).json({
        error: "Numri i vendeve nuk eshte valid!"
      });
    }

    if (durationDays != null && !validInteger(durationDays)) {
      return res.status(400).json({
        error: "Kohezgjatja nuk eshte valide!"
      });
    }

    if (
      destinationId !== undefined &&
      !validInteger(destinationId)
    ) {
      return res.status(400).json({
        error: "Destination ID nuk eshte valide!"
      });
    }

    if (categoryId != null && !validInteger(categoryId)) {
      return res.status(400).json({
        error: "Category ID nuk eshte valide!"
      });
    }

    if (
      (startDate !== undefined && !validDate(startDate)) ||
      (endDate !== undefined && !validDate(endDate))
    ) {
      return res.status(400).json({
        error: "Datat nuk jane valide!"
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      const existingPackage = await tx.package.findUnique({
        where: { id }
      });

      if (!existingPackage) {
        return {
          status: 404,
          error: "Paketa nuk u gjet!"
        };
      }

      const newStartDate = startDate !== undefined
        ? new Date(startDate)
        : existingPackage.startDate;

      const newEndDate = endDate !== undefined
        ? new Date(endDate)
        : existingPackage.endDate;

      if (newEndDate <= newStartDate) {
        return {
          status: 400,
          error: "Data e perfundimit duhet te jete pas dates se fillimit!"
        };
      }

      if (
        availableSeats !== undefined &&
        Number(availableSeats) !== existingPackage.availableSeats
      ) {
        const activeBookings = await tx.booking.count({
          where: {
            packageId: id,
            status: {
              not: "CANCELLED"
            }
          }
        });

        if (activeBookings > 0) {
          return {
            status: 409,
            error: "Vendet nuk mund te ndryshohen kur ka rezervime aktive!"
          };
        }
      }

      const updatedPackage = await tx.package.update({
        where: { id },
        data: {
          title: title !== undefined
            ? title.trim()
            : undefined,
          description,
          price: price !== undefined
            ? String(price)
            : undefined,
          durationDays: durationDays === null
            ? null
            : durationDays !== undefined
              ? Number(durationDays)
              : undefined,
          availableSeats: availableSeats !== undefined
            ? Number(availableSeats)
            : undefined,
          destinationId: destinationId !== undefined
            ? Number(destinationId)
            : undefined,
          categoryId: categoryId === null
            ? null
            : categoryId !== undefined
              ? Number(categoryId)
              : undefined,
          startDate: startDate !== undefined
            ? new Date(startDate)
            : undefined,
          endDate: endDate !== undefined
            ? new Date(endDate)
            : undefined
        }
      });

      return { data: updatedPackage };
    }, {
      isolationLevel: "Serializable"
    });

    if (result.error) {
      return res.status(result.status).json({
        error: result.error
      });
    }

    res.json({
      message: "Paketa u perditesua me sukses!",
      data: result.data
    });
  } catch (error) {
    handleError(res, error, "Gabim gjate perditesimit te paketes!");
  }
});

router.delete("/:id", verifyToken, isAdmin, async (req, res) => {
  try {
    if (!validInteger(req.params.id)) {
      return res.status(400).json({
        error: "ID nuk eshte valide!"
      });
    }

    const id = Number(req.params.id);

    const deleted = await prisma.$transaction(async (tx) => {
      const bookings = await tx.booking.count({
        where: {
          packageId: id
        }
      });

      if (bookings > 0) {
        return false;
      }

      await tx.package.delete({
        where: { id }
      });

      return true;
    }, {
      isolationLevel: "Serializable"
    });

    if (!deleted) {
      return res.status(409).json({
        error: "Paketa nuk mund te fshihet sepse ka rezervime!"
      });
    }

    res.json({
      message: "Paketa u fshi me sukses!"
    });
  } catch (error) {
    handleError(res, error, "Gabim gjate fshirjes se paketes!", 409);
  }
});

module.exports = router;