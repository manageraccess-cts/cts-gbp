const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const PortalUser =
  require("../models/PortalUser");

const CtsClient =
  require("../models/CtsClient");


// =====================================================
// NORMALIZE PHONE NUMBER
// =====================================================

const normalizePhone = (phone = "") => {
  const digits =
    String(phone).replace(/\D/g, "");

  // Keep last 10 digits for Indian mobile numbers.
  return digits.slice(-10);
};


// =====================================================
// NORMALIZE USER BUSINESS IDS
// =====================================================

const getUserClientIds = (user) => {
  const ids = [];

  // Old single-business field
  if (user.clientId) {
    ids.push(
      String(user.clientId)
    );
  }

  // New multiple-business field
  if (
    Array.isArray(user.clientIds)
  ) {
    user.clientIds.forEach(
      (clientId) => {
        if (clientId) {
          ids.push(
            String(clientId)
          );
        }
      }
    );
  }

  // Remove duplicates
  return [
    ...new Set(ids),
  ];
};


// =====================================================
// GET USER BUSINESSES
// =====================================================

const getUserBusinesses = async (
  clientIds = []
) => {
  if (
    !Array.isArray(clientIds) ||
    clientIds.length === 0
  ) {
    return [];
  }

  const businesses =
    await CtsClient.find({
      clientId: {
        $in: clientIds,
      },
    })
      .select(
        "clientId businessName businessLocation businessCategory"
      )
      .lean();

  // Keep same order as clientIds
  return clientIds
    .map(
      (clientId) =>
        businesses.find(
          (business) =>
            business.clientId ===
            clientId
        )
    )
    .filter(Boolean)
    .map(
      (business) => ({
        clientId:
          business.clientId,

        businessName:
          business.businessName,

        businessLocation:
          business.businessLocation ||
          "",

        businessCategory:
          business.businessCategory ||
          "",
      })
    );
};


// =====================================================
// GENERATE JWT TOKEN
// =====================================================

const generateToken = (user) => {
  const clientIds =
    getUserClientIds(user);

  const primaryClientId =
    user.clientId ||
    clientIds[0] ||
    "";

  return jwt.sign(
    {
      id:
        user._id,

      role:
        user.role,

      phone:
        user.phone,

      // Old compatibility field
      clientId:
        primaryClientId,

      // New multiple-business access
      clientIds,
    },

    process.env.JWT_SECRET,

    {
      expiresIn: "7d",
    }
  );
};


// =====================================================
// CREATE ADMIN
// =====================================================

const createAdmin = async (
  req,
  res
) => {
  try {
    const {
      name,
      phone,
      email,
      password,
    } = req.body;

    if (
      !name ||
      !phone ||
      !password
    ) {
      return res
        .status(400)
        .json({
          message:
            "name, phone, and password are required",
        });
    }

    const normalizedPhone =
      normalizePhone(phone);

    const existingUser =
      await PortalUser.findOne({
        phone:
          normalizedPhone,
      });

    if (existingUser) {
      return res
        .status(400)
        .json({
          message:
            "A portal user already exists with this phone number",
        });
    }

    const passwordHash =
      await bcrypt.hash(
        password,
        10
      );

    const admin =
      await PortalUser.create({
        name,

        phone:
          normalizedPhone,

        email:
          email || "",

        passwordHash,

        role:
          "admin",
      });

    res
      .status(201)
      .json({
        message:
          "Admin created successfully",

        admin: {
          name:
            admin.name,

          phone:
            admin.phone,

          email:
            admin.email,

          role:
            admin.role,
        },
      });
  } catch (error) {
    res
      .status(500)
      .json({
        message:
          "Failed to create admin",

        error:
          error.message,
      });
  }
};


// =====================================================
// LOGIN
// =====================================================

const login = async (
  req,
  res
) => {
  try {
    const {
      phone,
      password,
    } = req.body;

    if (
      !phone ||
      !password
    ) {
      return res
        .status(400)
        .json({
          message:
            "phone and password are required",
        });
    }

    const normalizedLoginPhone =
      normalizePhone(phone);

    const user =
      await PortalUser.findOne({
        phone:
          normalizedLoginPhone,
      });

    if (!user) {
      return res
        .status(401)
        .json({
          message:
            "Invalid phone or password",
        });
    }

    if (
      user.status !== "active"
    ) {
      return res
        .status(403)
        .json({
          message:
            "Your login is inactive",
        });
    }

    const isPasswordCorrect =
      await bcrypt.compare(
        password,
        user.passwordHash
      );

    if (
      !isPasswordCorrect
    ) {
      return res
        .status(401)
        .json({
          message:
            "Invalid phone or password",
        });
    }


    // =================================================
    // SYNC ALL BUSINESSES USING THIS OWNER PHONE
    // =================================================

    if (
      user.role === "client"
    ) {
      const normalizedUserPhone =
        normalizePhone(
          user.phone
        );

      const allBusinesses =
        await CtsClient.find({})
          .select(
            "clientId clientPhone"
          )
          .lean();

      const matchingBusinesses =
        allBusinesses.filter(
          (business) =>
            normalizePhone(
              business.clientPhone
            ) ===
            normalizedUserPhone
        );

      const phoneMatchedClientIds =
        matchingBusinesses
          .map(
            (business) =>
              business.clientId
          )
          .filter(Boolean);

      const existingClientIds = [
        user.clientId,

        ...(
          Array.isArray(
            user.clientIds
          )
            ? user.clientIds
            : []
        ),

        ...phoneMatchedClientIds,
      ].filter(Boolean);

      user.clientIds = [
        ...new Set(
          existingClientIds
        ),
      ];

      if (
        !user.clientId &&
        user.clientIds.length > 0
      ) {
        user.clientId =
          user.clientIds[0];
      }

      await user.save();
    }


    // =================================================
    // GET FINAL IDS AFTER SYNC
    // =================================================

    const clientIds =
      getUserClientIds(user);

    const primaryClientId =
      user.clientId ||
      clientIds[0] ||
      "";


    // =================================================
    // GET BUSINESS NAMES FOR FRONTEND SELECTOR
    // =================================================

    const businesses =
      user.role === "client"
        ? await getUserBusinesses(
            clientIds
          )
        : [];


    // =================================================
    // CREATE JWT
    // =================================================

    const token =
      generateToken(user);


    // =================================================
    // LOGIN RESPONSE
    // =================================================

    res.json({
      message:
        "Login successful",

      token,

      user: {
        name:
          user.name,

        phone:
          user.phone,

        email:
          user.email,

        role:
          user.role,

        // Old compatibility field
        clientId:
          primaryClientId,

        // All permitted businesses
        clientIds,

        // Business information for selector
        businesses,
      },
    });
  } catch (error) {
    res
      .status(500)
      .json({
        message:
          "Login failed",

        error:
          error.message,
      });
  }
};


// =====================================================
// GET CURRENT LOGGED-IN USER
// =====================================================

const getMe = async (
  req,
  res
) => {
  try {
    const user =
      await PortalUser
        .findById(
          req.user.id
        )
        .select(
          "-passwordHash"
        );

    if (!user) {
      return res
        .status(404)
        .json({
          message:
            "User not found",
        });
    }

    const clientIds =
      getUserClientIds(user);

    const primaryClientId =
      user.clientId ||
      clientIds[0] ||
      "";

    const businesses =
      user.role === "client"
        ? await getUserBusinesses(
            clientIds
          )
        : [];

    const userObject =
      user.toObject();

    res.json({
      user: {
        ...userObject,

        // Old compatibility field
        clientId:
          primaryClientId,

        // All permitted businesses
        clientIds,

        // Business information for selector
        businesses,
      },
    });
  } catch (error) {
    res
      .status(500)
      .json({
        message:
          "Failed to fetch user",

        error:
          error.message,
      });
  }
};


module.exports = {
  createAdmin,
  login,
  getMe,
};