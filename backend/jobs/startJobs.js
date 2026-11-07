const startReportSyncJob =
  require(
    "./reportSyncJob"
  );

const startReviewSyncJob =
  require(
    "./reviewSyncJob"
  );

const {
  startServiceExpiryJob,
} = require(
  "./serviceExpiryJob"
);


// =====================================================
// START BACKGROUND JOBS
// =====================================================

const startJobs = () => {

  // Check expired subscriptions
  // immediately and then every hour
  startServiceExpiryJob();


  // Performance + keyword sync
  // Monday and Thursday
  startReportSyncJob();


  // Google review sync automation
  startReviewSyncJob();


  console.log(
    "Background jobs started"
  );
};


module.exports =
  startJobs;