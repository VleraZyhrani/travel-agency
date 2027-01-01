const jwt = require("jsonwebtoken");
const prisma = require("../config/prisma");

const verifyToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Access denied! A token is missing."
    });
  }

  const token = authHeader.slice(7).trim();

  if (!process.env.JWT_SECRET) {
    return res.status(500).json({
      message: "Server configuration error!"
    });
  }

  let decoded;

  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"]
    });
  } catch (error) {
    return res.status(401).json({
      message: "The token is invalid or has expired!"
    });
  }

  if (!Number.isInteger(decoded.id) || decoded.id <= 0) {
    return res.status(401).json({
      message: "The token is invalid!"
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
        message: "The user does not exist!"
      });
    }

    if (!["ADMIN", "CLIENT"].includes(user.role)) {
      return res.status(403).json({
        message: "The user role is invalid!"
      });
    }

    req.user = user;

    next();
  } catch (error) {
    return res.status(500).json({
      message: "Error verifying the user!"
    });
  }
};

const isAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== "ADMIN") {
    return res.status(403).json({
      message: "Only administrators are authorized for this action."
    });
  }

  next();
};

module.exports = { verifyToken, isAdmin };