const jwt = require("jsonwebtoken");
const prisma = require("../config/prisma");

const verifyToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Qasja u refuzua! Mungon token-i."
    });
  }

  const token = authHeader.slice(7).trim();

  if (!process.env.JWT_SECRET) {
    return res.status(500).json({
      message: "Gabim në konfigurimin e serverit!"
    });
  }

  let decoded;

  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"]
    });
  } catch (error) {
    return res.status(401).json({
      message: "Token-i është i pavlefshëm ose ka skaduar!"
    });
  }

  if (!Number.isInteger(decoded.id) || decoded.id <= 0) {
    return res.status(401).json({
      message: "Token-i nuk është valid!"
    });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        email: true,
        role: true
      }
    });

    if (!user) {
      return res.status(401).json({
        message: "Përdoruesi nuk ekziston!"
      });
    }

    if (!["ADMIN", "CLIENT"].includes(user.role)) {
      return res.status(403).json({
        message: "Roli i përdoruesit nuk është valid!"
      });
    }

    req.user = user;

    next();
  } catch (error) {
    return res.status(500).json({
      message: "Gabim gjatë verifikimit të përdoruesit!"
    });
  }
};

const isAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== "ADMIN") {
    return res.status(403).json({
      message: "Vetëm administratorët kanë të drejtë për këtë veprim!"
    });
  }

  next();
};

module.exports = { verifyToken, isAdmin };