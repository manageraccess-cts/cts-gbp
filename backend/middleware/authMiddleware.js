const jwt =
  require("jsonwebtoken");

const PortalUser =
  require("../models/PortalUser");


// =====================================================
// AUTHENTICATION MIDDLEWARE
// =====================================================

const protect = async (
  req,
  res,
  next
) => {
  try {
    const authHeader =
      req.headers.authorization;

    if (
      !authHeader ||
      !authHeader.startsWith(
        "Bearer "
      )
    ) {
      return res
        .status(401)
        .json({
          message:
            "Login required",
        });
    }


    const token =
      authHeader.split(
        " "
      )[1];


    const decoded =
      jwt.verify(
        token,
        process.env.JWT_SECRET
      );


    // =================================================
    // GET CURRENT USER FROM DATABASE
    // =================================================

    const user =
      await PortalUser.findById(
        decoded.id
      ).lean();


    if (!user) {
      return res
        .status(401)
        .json({
          message:
            "User account no longer exists",
        });
    }


    // =================================================
    // CHECK CURRENT LOGIN STATUS
    // =================================================

    if (
      user.status !==
      "active"
    ) {
      return res
        .status(403)
        .json({
          message:
            "Your login is inactive",
        });
    }


    // =================================================
    // USE CURRENT DATABASE PERMISSIONS
    // NOT OLD JWT PERMISSIONS
    // =================================================

    const clientIds = [
      user.clientId,

      ...(
        Array.isArray(
          user.clientIds
        )
          ? user.clientIds
          : []
      ),
    ]
      .filter(Boolean)
      .map(String);


    const uniqueClientIds = [
      ...new Set(
        clientIds
      ),
    ];


    req.user = {
      id:
        String(user._id),

      role:
        user.role,

      phone:
        user.phone,

      clientId:
        user.clientId ||
        uniqueClientIds[0] ||
        "",

      clientIds:
        uniqueClientIds,

      status:
        user.status,
    };


    next();
  } catch (error) {
    return res
      .status(401)
      .json({
        message:
          "Invalid or expired login",
      });
  }
};


// =====================================================
// ADMIN-ONLY MIDDLEWARE
// =====================================================

const adminOnly = (
  req,
  res,
  next
) => {
  if (
    !req.user ||
    req.user.role !==
      "admin"
  ) {
    return res
      .status(403)
      .json({
        message:
          "Admin access only",
      });
  }

  next();
};


module.exports = {
  protect,
  adminOnly,
};