const {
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
} = require(
  "../services/clientService"
);


// =====================================================
// CREATE CLIENT
// =====================================================

const createClientHandler = async (
  req,
  res
) => {
  try {
    const {
      businessName,
      clientPhone,
      serviceStartedDate,
    } = req.body;

    if (
      !businessName ||
      !clientPhone
    ) {
      return res.status(400).json({
        message:
          "businessName and clientPhone are required",
      });
    }

    if (!serviceStartedDate) {
      return res.status(400).json({
        message:
          "Service started date is required",
      });
    }

    const result =
      await createClient(
        req.body
      );

    res.status(201).json({
      message:
        "CTS client and client login created successfully",

      ...result,
    });
  } catch (error) {
    res
      .status(
        error.statusCode ||
          500
      )
      .json({
        message:
          error.statusCode
            ? error.message
            : "Failed to create CTS client",

        error:
          error.statusCode
            ? undefined
            : error.message,
      });
  }
};


// =====================================================
// GET CLIENTS
// =====================================================

const getClientsHandler = async (
  req,
  res
) => {
  try {
    const clients =
      await getClients();

    res.json({
      count:
        clients.length,

      clients,
    });
  } catch (error) {
    res.status(500).json({
      message:
        "Failed to fetch CTS clients",

      error:
        error.message,
    });
  }
};


// =====================================================
// MAP GOOGLE LOCATION
// =====================================================

const mapGoogleLocationHandler =
  async (
    req,
    res
  ) => {
    try {
      const {
        clientId,
      } = req.params;

      const {
        googleAccountName,
        googleLocationName,
        googleBusinessTitle,
      } = req.body;

      if (
        !googleAccountName ||
        !googleLocationName
      ) {
        return res.status(400).json({
          message:
            "googleAccountName and googleLocationName are required. Example googleLocationName: locations/123456789",
        });
      }

      const client =
        await mapGoogleLocation({
          clientId,
          googleAccountName,
          googleLocationName,
          googleBusinessTitle,
        });

      if (!client) {
        return res.status(404).json({
          message:
            "CTS client not found",
        });
      }

      res.json({
        message:
          "Google location mapped to CTS client successfully",

        client,
      });
    } catch (error) {
      res.status(500).json({
        message:
          "Failed to map Google location",

        error:
          error.message,
      });
    }
  };


// =====================================================
// UPDATE CLIENT
// =====================================================

const updateClientHandler =
  async (
    req,
    res
  ) => {
    try {
      const {
        clientId,
      } = req.params;

      const {
        businessName,
        clientPhone,
      } = req.body;

      if (
        !businessName ||
        !clientPhone
      ) {
        return res.status(400).json({
          message:
            "businessName and clientPhone are required",
        });
      }

      const client =
        await updateClient({
          clientId,
          data:
            req.body,
        });

      res.json({
        message:
          "Client updated successfully",

        client,
      });
    } catch (error) {
      res
        .status(
          error.statusCode ||
            500
        )
        .json({
          message:
            error.statusCode
              ? error.message
              : "Failed to update client",

          error:
            error.statusCode
              ? undefined
              : error.message,
        });
    }
  };


// =====================================================
// DELETE CLIENT
// =====================================================

const deleteClientHandler =
  async (
    req,
    res
  ) => {
    try {
      const {
        clientId,
      } = req.params;

      const deletedClientId =
        await deleteClient(
          clientId
        );

      res.json({
        message:
          "Client and client login deleted successfully",

        deletedClientId,
      });
    } catch (error) {
      res
        .status(
          error.statusCode ||
            500
        )
        .json({
          message:
            error.statusCode
              ? error.message
              : "Failed to delete client",

          error:
            error.statusCode
              ? undefined
              : error.message,
        });
    }
  };


// =====================================================
// LOGIN STATUS
// =====================================================

const updateLoginStatusHandler =
  async (
    req,
    res
  ) => {
    try {
      const {
        clientId,
      } = req.params;

      const {
        status,
      } = req.body;

      if (
        ![
          "active",
          "inactive",
        ].includes(
          status
        )
      ) {
        return res.status(400).json({
          message:
            "Status must be active or inactive",
        });
      }

      const user =
        await updateClientLoginStatus({
          clientId,
          status,
        });

      if (!user) {
        return res.status(404).json({
          message:
            "Client login not found",
        });
      }

      res.json({
        message:
          status === "active"
            ? "Client login activated successfully"
            : "Client login deactivated successfully",

        user,
      });
    } catch (error) {
      res.status(500).json({
        message:
          "Failed to update login status",

        error:
          error.message,
      });
    }
  };


// =====================================================
// RESET PASSWORD
// =====================================================

const resetPasswordHandler =
  async (
    req,
    res
  ) => {
    try {
      const {
        clientId,
      } = req.params;

      const login =
        await resetClientPassword(
          clientId
        );

      res.json({
        message:
          "Client password reset successfully",

        login,
      });
    } catch (error) {
      res
        .status(
          error.statusCode ||
            500
        )
        .json({
          message:
            error.statusCode
              ? error.message
              : "Failed to reset client password",

          error:
            error.statusCode
              ? undefined
              : error.message,
        });
    }
  };


// =====================================================
// RENEWAL REMINDERS
// =====================================================

const getRenewalRemindersHandler =
  async (
    req,
    res
  ) => {
    try {
      const clients =
        await getRenewalReminders();

      res.json({
        message:
          "Renewal reminders fetched successfully",

        count:
          clients.length,

        clients,
      });
    } catch (error) {
      res.status(500).json({
        message:
          "Failed to fetch renewal reminders",

        error:
          error.message,
      });
    }
  };


// =====================================================
// RENEW SERVICE
// =====================================================

const renewServiceHandler =
  async (
    req,
    res
  ) => {
    try {
      const {
        clientId,
      } = req.params;

      const client =
        await renewClientService({
          clientId,

          serviceStartedDate:
            req.body
              .serviceStartedDate,
        });

      res.json({
        message:
          "Service renewed successfully for 1 year",

        client,
      });
    } catch (error) {
      res
        .status(
          error.statusCode ||
            500
        )
        .json({
          message:
            error.statusCode
              ? error.message
              : "Failed to renew service",

          error:
            error.statusCode
              ? undefined
              : error.message,
        });
    }
  };


// =====================================================
// STOP SERVICE
// =====================================================

const stopServiceHandler =
  async (
    req,
    res
  ) => {
    try {
      const {
        clientId,
      } = req.params;

      const client =
        await stopClientService(
          clientId
        );

      if (!client) {
        return res.status(404).json({
          message:
            "CTS client not found",
        });
      }

      res.json({
        message:
          "Service stopped successfully. Auto posting disabled.",

        client,
      });
    } catch (error) {
      res.status(500).json({
        message:
          "Failed to stop service",

        error:
          error.message,
      });
    }
  };


module.exports = {
  createClientHandler,
  getClientsHandler,
  mapGoogleLocationHandler,
  updateClientHandler,
  deleteClientHandler,
  updateLoginStatusHandler,
  resetPasswordHandler,
  getRenewalRemindersHandler,
  renewServiceHandler,
  stopServiceHandler,
};