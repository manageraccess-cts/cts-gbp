const cron =
  require("node-cron");

const CtsClient =
  require("../models/CtsClient");


// =====================================================
// EXPIRE COMPLETED CLIENT SERVICES
// =====================================================

const expireCompletedServices =
  async () => {
    const now =
      new Date();

    const result =
      await CtsClient.updateMany(
        {
          serviceStatus:
            "active",

          serviceExpiryDate: {
            $exists:
              true,

            $ne:
              null,

            $lt:
              now,
          },
        },
        {
          $set: {
            serviceStatus:
              "expired",
          },
        }
      );


    if (
      result.modifiedCount >
      0
    ) {
      console.log(
        `SERVICE EXPIRY: ${result.modifiedCount} client(s) marked as expired`
      );
    }


    return result;
  };


// =====================================================
// SERVICE EXPIRY JOB
// Runs every hour
// =====================================================

const startServiceExpiryJob =
  () => {

    const runExpiryCheck =
      async () => {
        try {
          await expireCompletedServices();
        } catch (error) {
          console.log(
            "SERVICE EXPIRY CHECK FAILED:",
            error.message
          );
        }
      };


    // Check immediately whenever backend starts
    runExpiryCheck();


    cron.schedule(
      "5 * * * *",

      runExpiryCheck,

      {
        timezone:
          "Asia/Kolkata",
      }
    );


    console.log(
      "Service expiry job active: runs every hour"
    );
  };


module.exports = {
  startServiceExpiryJob,
  expireCompletedServices,
};