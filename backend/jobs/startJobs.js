const startReportSyncJob =
  require(
    "./reportSyncJob"
  );

const startReviewSyncJob =
  require(
    "./reviewSyncJob"
  );


const startJobs = () => {
  startReportSyncJob();
  startReviewSyncJob();

  console.log(
    "Background jobs started"
  );
};


module.exports =
  startJobs;