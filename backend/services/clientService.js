const bcrypt =
    require("bcryptjs");

const CtsClient =
    require("../models/CtsClient");

const PortalUser =
    require("../models/PortalUser");

const {
    buildServiceDateFields,
    buildClientServiceFields,
} = require(
    "../utils/clientUtils"
);

// =====================================================
// NORMALIZE PHONE NUMBER
// =====================================================

const normalizePhone = (phone = "") => {
  const digits =
    String(phone).replace(/\D/g, "");

  return digits.slice(-10);
};

// =====================================================
// GENERATE CLIENT ID
// =====================================================

// =====================================================
// GENERATE CLIENT ID
// =====================================================

const generateClientId = async () => {
  const result =
    await CtsClient.aggregate([
      {
        $match: {
          clientId: {
            $regex:
              /^CTS-GBP-\d+$/,
          },
        },
      },

      {
        $project: {
          clientNumber: {
            $toInt: {
              $arrayElemAt: [
                {
                  $split: [
                    "$clientId",
                    "-",
                  ],
                },
                2,
              ],
            },
          },
        },
      },

      {
        $sort: {
          clientNumber: -1,
        },
      },

      {
        $limit: 1,
      },
    ]);

  const highestNumber =
    result.length > 0
      ? result[0].clientNumber
      : 0;

  const nextNumber =
    highestNumber + 1;

  return `CTS-GBP-${String(
    nextNumber
  ).padStart(4, "0")}`;
};

// =====================================================
// CREATE CLIENT
// =====================================================

const createClient = async (data) => {
    const {
        businessName,
        clientPhone,
        businessCategory,
        businessSubCategory,
        businessLocation,
        clientStatus,
        serviceStartedDate,
    } = data;

    const normalizedClientPhone =
  normalizePhone(clientPhone);

    // -----------------------------------------------------
    // CHECK WHETHER THIS MOBILE NUMBER ALREADY HAS
    // A PORTAL ACCOUNT
    // -----------------------------------------------------
    const existingUser =
  await PortalUser.findOne({
    phone: normalizedClientPhone,
  });

    // An admin mobile number must never be reused
    // as a client account.
    if (existingUser && existingUser.role !== "client") {
        const error = new Error(
            "This phone number is already being used by an admin account"
        );

        error.statusCode = 400;
        throw error;
    }

    // -----------------------------------------------------
    // CREATE NEW BUSINESS ID
    // -----------------------------------------------------
    const clientId = await generateClientId();

    // -----------------------------------------------------
    // SERVICE DETAILS
    // -----------------------------------------------------
    const serviceDates =
        buildServiceDateFields(
            serviceStartedDate
        );

    const serviceFields =
        buildClientServiceFields(
            data
        );

    // -----------------------------------------------------
    // CREATE BUSINESS
    //
    // We no longer ask for Client Name or Client Email.
    // Business Name is stored as clientName internally
    // for backward compatibility.
    // -----------------------------------------------------
    const client =
        await CtsClient.create({
            clientId,

            businessName,

            clientName:
                businessName,

            clientPhone:
                normalizedClientPhone,

            clientEmail:
                "",

            businessCategory:
                businessCategory || "",

            businessSubCategory:
                businessSubCategory || "",

            businessLocation:
                businessLocation || "",

            clientStatus:
                clientStatus || "active",

            serviceStatus:
                "active",

            ...serviceDates,
            ...serviceFields,
        });

    // -----------------------------------------------------
    // EXISTING OWNER
    //
    // If this phone number already belongs to a client,
    // DO NOT create another PortalUser.
    // DO NOT reset the password.
    //
    // Just attach this new business to the same account.
    // -----------------------------------------------------
    if (existingUser) {
        const existingClientIds =
            Array.isArray(existingUser.clientIds)
                ? existingUser.clientIds
                : [];

        const allClientIds = [
            existingUser.clientId,
            ...existingClientIds,
            clientId,
        ].filter(Boolean);

        existingUser.clientIds = [
            ...new Set(allClientIds),
        ];

        // Keep first business as the old compatibility clientId.
        if (!existingUser.clientId) {
            existingUser.clientId =
                existingUser.clientIds[0] || clientId;
        }

        await existingUser.save();

        return {
            client,

            login: {
  phone:
    normalizedClientPhone,

  existingAccount:
    true,
},

            accountMessage:
                "Business added to the existing portal account. Existing password remains unchanged.",
        };
    }

    // -----------------------------------------------------
    // NEW OWNER
    //
    // This phone has never been registered before.
    // Create a new login.
    // -----------------------------------------------------
    const defaultPassword =
  `CTS@${normalizedClientPhone.slice(-4)}`;

    const passwordHash =
        await bcrypt.hash(
            defaultPassword,
            10
        );

    await PortalUser.create({
        name:
            businessName,

        phone:
            normalizedClientPhone,

        email:
            "",

        passwordHash,

        role:
            "client",

        // Keep old field temporarily.
        clientId,

        // New multiple-business field.
        clientIds: [
            clientId,
        ],

        status:
            "active",
    });

    return {
        client,

        login: {
            phone:
                normalizedClientPhone,

            defaultPassword,

            existingAccount:
                false,
        },

        accountMessage:
            "New portal account created successfully.",
    };
};

// =====================================================
// GET CLIENTS
// =====================================================

const getClients = async () => {
    const clients =
        await CtsClient.find()
            .sort({
                createdAt: -1,
            })
            .lean();

    const clientIds =
        clients.map(
            (client) =>
                client.clientId
        );

    const portalUsers =
  await PortalUser.find({
    role: "client",

    $or: [
      {
        clientId: {
          $in: clientIds,
        },
      },

      {
        clientIds: {
          $in: clientIds,
        },
      },
    ],
  }).lean();

    const clientsWithLogin =
        clients.map(
            (client) => {
                const user =
                    portalUsers.find(
                        (item) =>
                            item.clientId === client.clientId ||
                            (
                                Array.isArray(item.clientIds) &&
                                item.clientIds.includes(
                                    client.clientId
                                )
                            )
                    );

                return {
                    ...client,

                    loginStatus:
                        user?.status ||
                        "not-created",

                    loginPhone:
                        user?.phone ||
                        client.clientPhone,
                };
            }
        );

    return clientsWithLogin;
};

// =====================================================
// MAP GOOGLE LOCATION
// =====================================================

const mapGoogleLocation = async ({
        clientId,
        googleAccountName,
        googleLocationName,
        googleBusinessTitle,
    }) => {
        const googleLocationId =
            googleLocationName.replace(
                "locations/",
                ""
            );

        const client =
            await CtsClient.findOneAndUpdate(
                {
                    clientId,
                },
                {
                    googleAccountName,

                    googleLocationName,

                    googleLocationId,

                    googleBusinessTitle:
                        googleBusinessTitle ||
                        "",

                    apiConnected:
                        true,
                },
                {
                    new: true,
                }
            );

        return client;
    };

// =====================================================
// UPDATE CLIENT
// =====================================================

const updateClient = async ({
  clientId,
  data,
}) => {
  const {
    businessName,
    clientPhone,
    businessCategory,
    businessSubCategory,
    businessLocation,
    clientStatus,
    serviceStatus,
    serviceStartedDate,
  } = data;

  const normalizedClientPhone =
    normalizePhone(clientPhone);

  const client =
    await CtsClient.findOne({
      clientId,
    });

  if (!client) {
    const error =
      new Error(
        "CTS client not found"
      );

    error.statusCode = 404;
    throw error;
  }

  // -----------------------------------------------------
  // FIND CURRENT PORTAL OWNER
  // -----------------------------------------------------

  const currentOwner =
    await PortalUser.findOne({
      role: "client",

      $or: [
        {
          clientId,
        },
        {
          clientIds:
            clientId,
        },
      ],
    });

  // -----------------------------------------------------
  // FIND PORTAL ACCOUNT FOR NEW PHONE
  // -----------------------------------------------------

  const targetOwner =
    await PortalUser.findOne({
      phone:
        normalizedClientPhone,
    });

  if (
    targetOwner &&
    targetOwner.role !== "client"
  ) {
    const error =
      new Error(
        "This phone number is already being used by an admin account"
      );

    error.statusCode = 400;
    throw error;
  }

  // -----------------------------------------------------
  // SERVICE FIELDS
  // -----------------------------------------------------

  const serviceFields =
    buildClientServiceFields(
      data,
      client
    );

  const updateData = {
    businessName,

    clientName:
      businessName,

    clientPhone:
      normalizedClientPhone,

    clientEmail:
      "",

    businessCategory:
      businessCategory || "",

    businessSubCategory:
      businessSubCategory || "",

    businessLocation:
      businessLocation || "",

    clientStatus:
      clientStatus ||
      client.clientStatus ||
      "active",

    serviceStatus:
      serviceStatus ||
      client.serviceStatus ||
      "active",

    ...serviceFields,
  };

  if (
    Object.prototype
      .hasOwnProperty.call(
        data,
        "serviceStartedDate"
      )
  ) {
    Object.assign(
      updateData,
      buildServiceDateFields(
        serviceStartedDate
      )
    );
  }

  // -----------------------------------------------------
  // UPDATE BUSINESS
  // -----------------------------------------------------

  const updatedClient =
    await CtsClient.findOneAndUpdate(
      {
        clientId,
      },

      updateData,

      {
        new: true,
      }
    );

  // -----------------------------------------------------
  // PORTAL OWNERSHIP
  // -----------------------------------------------------

  // If phone has not changed, ensure this business
  // exists inside the owner's clientIds array.
  if (
    currentOwner &&
    currentOwner.phone ===
      normalizedClientPhone
  ) {
    const ids = [
      currentOwner.clientId,
      ...(Array.isArray(
        currentOwner.clientIds
      )
        ? currentOwner.clientIds
        : []),
      clientId,
    ].filter(Boolean);

    currentOwner.clientIds = [
      ...new Set(ids),
    ];

    if (!currentOwner.clientId) {
      currentOwner.clientId =
        clientId;
    }

    await currentOwner.save();

    return updatedClient;
  }

  // -----------------------------------------------------
  // PHONE CHANGED
  //
  // Remove this business from the old owner's account.
  // -----------------------------------------------------

  if (currentOwner) {
    currentOwner.clientIds =
      (
        Array.isArray(
          currentOwner.clientIds
        )
          ? currentOwner.clientIds
          : []
      ).filter(
        (id) =>
          id !== clientId
      );

    // If old primary clientId was this business,
    // move primary to another remaining business.
    if (
      currentOwner.clientId ===
      clientId
    ) {
      currentOwner.clientId =
        currentOwner.clientIds[0] ||
        "";
    }

    await currentOwner.save();
  }

  // -----------------------------------------------------
  // NEW PHONE ALREADY HAS A CLIENT ACCOUNT
  //
  // Attach this business to that existing account.
  // -----------------------------------------------------

  if (targetOwner) {
    const targetIds = [
      targetOwner.clientId,
      ...(Array.isArray(
        targetOwner.clientIds
      )
        ? targetOwner.clientIds
        : []),
      clientId,
    ].filter(Boolean);

    targetOwner.clientIds = [
      ...new Set(targetIds),
    ];

    if (!targetOwner.clientId) {
      targetOwner.clientId =
        clientId;
    }

    await targetOwner.save();

    return updatedClient;
  }

  // -----------------------------------------------------
  // NEW PHONE DOES NOT HAVE AN ACCOUNT
  //
  // Create a new portal login for this business.
  // -----------------------------------------------------

  const defaultPassword =
    `CTS@${normalizedClientPhone.slice(
      -4
    )}`;

  const passwordHash =
    await bcrypt.hash(
      defaultPassword,
      10
    );

  await PortalUser.create({
    name:
      businessName,

    phone:
      normalizedClientPhone,

    email:
      "",

    passwordHash,

    role:
      "client",

    clientId,

    clientIds: [
      clientId,
    ],

    status:
      "active",
  });

  return updatedClient;
};

// =====================================================
// DELETE CLIENT
// =====================================================

const deleteClient = async (
  clientId
) => {
  const client =
    await CtsClient.findOne({
      clientId,
    });

  if (!client) {
    const error =
      new Error(
        "CTS client not found"
      );

    error.statusCode = 404;
    throw error;
  }

  // -----------------------------------------------------
  // FIND PORTAL OWNER
  // -----------------------------------------------------

  const owner =
    await PortalUser.findOne({
      role: "client",

      $or: [
        {
          clientId,
        },
        {
          clientIds:
            clientId,
        },
      ],
    });

  // -----------------------------------------------------
  // DELETE BUSINESS
  // -----------------------------------------------------

  await CtsClient.deleteOne({
    clientId,
  });

  // -----------------------------------------------------
  // UPDATE PORTAL OWNER
  // -----------------------------------------------------

  if (owner) {
    const existingIds = [
      owner.clientId,

      ...(Array.isArray(
        owner.clientIds
      )
        ? owner.clientIds
        : []),
    ].filter(Boolean);

    const remainingIds = [
      ...new Set(existingIds),
    ].filter(
      (id) =>
        id !== clientId
    );

    // -----------------------------------------
    // OWNER STILL HAS OTHER BUSINESSES
    // -----------------------------------------

    if (
      remainingIds.length > 0
    ) {
      owner.clientIds =
        remainingIds;

      // If deleted business was primary,
      // make another business primary.
      if (
        owner.clientId ===
          clientId ||
        !remainingIds.includes(
          owner.clientId
        )
      ) {
        owner.clientId =
          remainingIds[0];
      }

      await owner.save();
    }

    // -----------------------------------------
    // NO BUSINESSES LEFT
    //
    // Now it is safe to delete portal login.
    // -----------------------------------------

    else {
      await PortalUser.deleteOne({
        _id:
          owner._id,
      });
    }
  }

  return clientId;
};

// =====================================================
// UPDATE CLIENT LOGIN STATUS
// =====================================================

const updateClientLoginStatus = async ({
  clientId,
  status,
}) => {
  const user =
    await PortalUser
      .findOneAndUpdate(
        {
          role: "client",

          $or: [
            {
              clientId,
            },
            {
              clientIds:
                clientId,
            },
          ],
        },

        {
          status,
        },

        {
          new: true,
        }
      )
      .select(
        "-passwordHash"
      );

  return user;
};

// =====================================================
// RESET CLIENT PASSWORD
// =====================================================

const resetClientPassword = async (
  clientId
) => {
  const client =
    await CtsClient.findOne({
      clientId,
    });

  if (!client) {
    const error =
      new Error(
        "CTS client not found"
      );

    error.statusCode = 404;
    throw error;
  }

  const user =
    await PortalUser.findOne({
      role: "client",

      $or: [
        {
          clientId,
        },
        {
          clientIds:
            clientId,
        },
      ],
    });

  if (!user) {
    const error =
      new Error(
        "Client login not found"
      );

    error.statusCode = 404;
    throw error;
  }

  const newPassword =
    `CTS@${user.phone.slice(-4)}`;

  const passwordHash =
    await bcrypt.hash(
      newPassword,
      10
    );

  user.passwordHash =
    passwordHash;

  user.status =
    "active";

  await user.save();

  return {
    phone:
      user.phone,

    password:
      newPassword,
  };
};

// =====================================================
// GET RENEWAL REMINDERS
// =====================================================

const getRenewalReminders = async () => {
        const today =
            new Date();

        const nextFiveDays =
            new Date();

        nextFiveDays.setDate(
            today.getDate() + 5
        );

        const clients =
            await CtsClient.find({
                serviceStatus:
                    "active",

                serviceExpiryDate: {
                    $gte:
                        today,

                    $lte:
                        nextFiveDays,
                },
            }).sort({
                serviceExpiryDate: 1,
            });

        return clients.map(
            (client) => {
                const expiryDate =
                    new Date(
                        client.serviceExpiryDate
                    );

                const diffTime =
                    expiryDate.getTime() -
                    today.getTime();

                const daysLeft =
                    Math.ceil(
                        diffTime /
                        (
                            1000 *
                            60 *
                            60 *
                            24
                        )
                    );

                return {
                    ...client.toObject(),
                    daysLeft,
                };
            }
        );
    };

// =====================================================
// RENEW SERVICE
// =====================================================

const renewClientService = async ({
        clientId,
        serviceStartedDate,
    }) => {
        const client =
            await CtsClient.findOne({
                clientId,
            });

        if (!client) {
            const error =
                new Error(
                    "CTS client not found"
                );

            error.statusCode = 404;

            throw error;
        }

        const newStartDate =
            serviceStartedDate ||
            client.serviceExpiryDate ||
            new Date();

        const serviceDates =
            buildServiceDateFields(
                newStartDate
            );

        const updatedClient =
            await CtsClient.findOneAndUpdate(
                {
                    clientId,
                },
                {
                    serviceStatus:
                        "active",

                    renewalReminderShown:
                        false,

                    ...serviceDates,
                },
                {
                    new: true,
                }
            );

        return updatedClient;
    };

// =====================================================
// STOP SERVICE
// =====================================================

const stopClientService = async (
        clientId
    ) => {
        return CtsClient
            .findOneAndUpdate(
                {
                    clientId,
                },
                {
                    serviceStatus:
                        "stopped",

                    "postingSettings.autoPostEnabled":
                        false,
                },
                {
                    new: true,
                }
            );
    };

module.exports = {
    createClient,
    getClients,
    mapGoogleLocation,
    updateClient,
    deleteClient,
    updateClientLoginStatus,
    resetClientPassword,
    getRenewalReminders,
    renewClientService,
    stopClientService,
};