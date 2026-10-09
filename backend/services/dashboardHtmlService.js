const buildClientDashboardHtml = ({
  client,
  dailyData,
  summary,
  year,
  month,
}) => {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <title>${client.businessName} Dashboard</title>

        <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>

        <style>
          body {
            font-family: Arial, sans-serif;
            background: #f4f7fb;
            margin: 0;
            padding: 30px;
            color: #1f2937;
          }

          .header {
            background: #0f172a;
            color: white;
            padding: 24px;
            border-radius: 16px;
            margin-bottom: 24px;
          }

          .cards {
            display: grid;
            grid-template-columns:
              repeat(
                auto-fit,
                minmax(180px, 1fr)
              );

            gap: 16px;
            margin-bottom: 24px;
          }

          .card {
            background: white;
            padding: 20px;
            border-radius: 14px;

            box-shadow:
              0 4px 15px
              rgba(15, 23, 42, 0.08);
          }

          .card h3 {
            margin: 0 0 10px;
            font-size: 14px;
            color: #6b7280;
          }

          .card p {
            margin: 0;
            font-size: 28px;
            font-weight: bold;
            color: #1e40af;
          }

          .chart-card {
            background: white;
            padding: 24px;
            border-radius: 14px;

            box-shadow:
              0 4px 15px
              rgba(15, 23, 42, 0.08);

            margin-bottom: 24px;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            background: white;
            border-radius: 14px;
            overflow: hidden;
          }

          th,
          td {
            padding: 12px;

            border-bottom:
              1px solid #e5e7eb;

            text-align: left;
          }

          th {
            background: #f8fafc;
          }
        </style>
      </head>

      <body>

        <div class="header">
          <h1>
            ${client.businessName}
          </h1>

          <p>
            ${client.businessCategory || ""}
            ${
              client.businessLocation
                ? ` - ${client.businessLocation}`
                : ""
            }
          </p>

          <p>
            Report: ${month}-${year}
          </p>
        </div>


        <div class="cards">

          <div class="card">
            <h3>
              Total Profile Views
            </h3>

            <p>
              ${summary.totalViews}
            </p>
          </div>


          <div class="card">
            <h3>
              Search Views
            </h3>

            <p>
              ${summary.searchViews}
            </p>
          </div>


          <div class="card">
            <h3>
              Maps Views
            </h3>

            <p>
              ${summary.mapsViews}
            </p>
          </div>


          <div class="card">
            <h3>
              Calls
            </h3>

            <p>
              ${summary.callClicks}
            </p>
          </div>


          <div class="card">
            <h3>
              Website Clicks
            </h3>

            <p>
              ${summary.websiteClicks}
            </p>
          </div>


          <div class="card">
            <h3>
              Direction Requests
            </h3>

            <p>
              ${summary.directionRequests}
            </p>
          </div>

        </div>


        <div class="chart-card">

          <h2>
            Daily Performance Graph
          </h2>

          <canvas
            id="performanceChart"
          ></canvas>

        </div>


        <h2>
          Daily Data
        </h2>


        <table>

          <thead>
            <tr>
              <th>Date</th>
              <th>Total Views</th>
              <th>Search</th>
              <th>Maps</th>
              <th>Calls</th>
              <th>Website</th>
              <th>Directions</th>
            </tr>
          </thead>


          <tbody>

            ${dailyData
              .map(
                (day) => `
                  <tr>
                    <td>
                      ${day.date}
                    </td>

                    <td>
                      ${day.totalViews}
                    </td>

                    <td>
                      ${day.searchViews}
                    </td>

                    <td>
                      ${day.mapsViews}
                    </td>

                    <td>
                      ${day.callClicks}
                    </td>

                    <td>
                      ${day.websiteClicks}
                    </td>

                    <td>
                      ${day.directionRequests}
                    </td>
                  </tr>
                `
              )
              .join("")}

          </tbody>

        </table>


        <script>

          const dailyData =
            ${JSON.stringify(
              dailyData
            )};

          const labels =
            dailyData.map(
              item =>
                item.date
            );

          const totalViews =
            dailyData.map(
              item =>
                item.totalViews
            );

          const searchViews =
            dailyData.map(
              item =>
                item.searchViews
            );

          const mapsViews =
            dailyData.map(
              item =>
                item.mapsViews
            );

          const calls =
            dailyData.map(
              item =>
                item.callClicks
            );

          const directions =
            dailyData.map(
              item =>
                item.directionRequests
            );


          new Chart(
            document.getElementById(
              "performanceChart"
            ),
            {
              type: "line",

              data: {
                labels,

                datasets: [
                  {
                    label:
                      "Total Views",

                    data:
                      totalViews
                  },

                  {
                    label:
                      "Search Views",

                    data:
                      searchViews
                  },

                  {
                    label:
                      "Maps Views",

                    data:
                      mapsViews
                  },

                  {
                    label:
                      "Calls",

                    data:
                      calls
                  },

                  {
                    label:
                      "Directions",

                    data:
                      directions
                  }
                ]
              },

              options: {
                responsive: true,

                plugins: {
                  legend: {
                    position:
                      "bottom"
                  }
                },

                scales: {
                  y: {
                    beginAtZero:
                      true
                  }
                }
              }
            }
          );

        </script>

      </body>
    </html>
  `;
};


module.exports = {
  buildClientDashboardHtml,
};