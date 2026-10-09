const PDFDocument =
  require("pdfkit");


// =====================================================
// GENERATE CLIENT GBP PDF REPORT
// =====================================================

const generateClientPdfReport = ({
  res,
  client,
  dailyData,
  summary,
  topKeywords = [],
  year,
  month,
}) => {
  const doc =
    new PDFDocument({
      size: "A4",
      margin: 45,
    });

  const safeBusinessName =
    client.businessName
      .replace(
        /[^a-z0-9]/gi,
        "-"
      )
      .toLowerCase();

  res.setHeader(
    "Content-Type",
    "application/pdf"
  );

  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${safeBusinessName}-${year}-${month}-gbp-report.pdf"`
  );

  doc.pipe(res);


  // =====================================================
  // HEADER
  // =====================================================

  doc
    .fontSize(22)
    .text(
      "Conquest Techno Solutions",
      {
        align: "center",
      }
    );

  doc
    .fontSize(11)
    .text(
      "Your Digital Partner",
      {
        align: "center",
      }
    );

  doc.moveDown(1.5);

  doc
    .fontSize(17)
    .text(
      "Google Business Profile Performance Report",
      {
        align: "center",
      }
    );

  doc.moveDown(1.5);


  // =====================================================
  // BUSINESS DETAILS
  // =====================================================

  doc
    .fontSize(14)
    .text(
      "Business Details",
      {
        underline: true,
      }
    );

  doc.moveDown(0.5);

  doc
    .fontSize(11)
    .text(
      `Business Name: ${client.businessName}`
    );

  doc.text(
    `Client Name: ${client.clientName}`
  );

  doc.text(
    `Client ID: ${client.clientId}`
  );

  doc.text(
    `Category: ${client.businessCategory || "-"}`
  );

  doc.text(
    `Location: ${client.businessLocation || "-"}`
  );

  doc.text(
    `Google Business: ${client.googleBusinessTitle || "-"}`
  );

  doc.text(
    `Report Month: ${month}-${year}`
  );

  doc.moveDown(1.3);


  // =====================================================
  // PERFORMANCE SUMMARY
  // =====================================================

  doc
    .fontSize(14)
    .text(
      "Performance Summary",
      {
        underline: true,
      }
    );

  doc.moveDown(0.5);

  const startX =
    doc.x;

  const startY =
    doc.y;

  const cardWidth =
    250;

  const cardHeight =
    52;

  const gap =
    12;


  const drawMetricBox = (
    label,
    value,
    x,
    y
  ) => {
    doc
      .roundedRect(
        x,
        y,
        cardWidth,
        cardHeight,
        8
      )
      .strokeColor(
        "#d1d5db"
      )
      .stroke();

    doc
      .fontSize(9)
      .fillColor(
        "#6b7280"
      )
      .text(
        label,
        x + 12,
        y + 10,
        {
          width:
            cardWidth - 24,
        }
      );

    doc
      .fontSize(18)
      .fillColor(
        "#1e40af"
      )
      .text(
        String(value),
        x + 12,
        y + 26,
        {
          width:
            cardWidth - 24,
        }
      );

    doc.fillColor(
      "#000000"
    );
  };


  drawMetricBox(
    "Total Profile Views",
    summary.totalViews,
    startX,
    startY
  );

  drawMetricBox(
    "Search Views",
    summary.searchViews,
    startX +
      cardWidth +
      gap,
    startY
  );

  drawMetricBox(
    "Maps Views",
    summary.mapsViews,
    startX,
    startY + 65
  );

  drawMetricBox(
    "Calls",
    summary.callClicks,
    startX +
      cardWidth +
      gap,
    startY + 65
  );

  drawMetricBox(
    "Website Clicks",
    summary.websiteClicks,
    startX,
    startY + 130
  );

  drawMetricBox(
    "Direction Requests",
    summary.directionRequests,
    startX +
      cardWidth +
      gap,
    startY + 130
  );

  doc.y =
    startY + 210;


  // =====================================================
  // DETAILED BREAKDOWN
  // =====================================================

  doc
    .fontSize(14)
    .text(
      "Detailed Breakdown",
      {
        underline: true,
      }
    );

  doc.moveDown(0.5);

  doc
    .fontSize(11)
    .text(
      `Desktop Search Views: ${summary.desktopSearch}`
    );

  doc.text(
    `Mobile Search Views: ${summary.mobileSearch}`
  );

  doc.text(
    `Desktop Maps Views: ${summary.desktopMaps}`
  );

  doc.text(
    `Mobile Maps Views: ${summary.mobileMaps}`
  );

  doc.moveDown(1.3);


  // =====================================================
  // TOP KEYWORDS
  // =====================================================

  doc
    .fontSize(14)
    .text(
      "Top Search Keywords",
      {
        underline: true,
      }
    );

  doc.moveDown(0.5);

  if (
    topKeywords.length ===
    0
  ) {
    doc
      .fontSize(10)
      .text(
        "No keyword data found for this month."
      );

    doc.moveDown(1);
  } else {
    doc
      .fontSize(9)
      .fillColor(
        "#111827"
      );

    doc.text(
      "Keyword",
      45,
      doc.y,
      {
        width: 300,
      }
    );

    doc.text(
      "Impressions",
      360,
      doc.y,
      {
        width: 100,
      }
    );

    doc.text(
      "Type",
      470,
      doc.y,
      {
        width: 70,
      }
    );

    doc
      .moveTo(
        45,
        doc.y + 14
      )
      .lineTo(
        550,
        doc.y + 14
      )
      .strokeColor(
        "#d1d5db"
      )
      .stroke();

    doc.moveDown(1);

    topKeywords
      .slice(0, 10)
      .forEach(
        (
          item,
          index
        ) => {
          if (
            doc.y > 740
          ) {
            doc.addPage();
          }

          const y =
            doc.y;

          doc
            .fontSize(8)
            .fillColor(
              "#374151"
            );

          doc.text(
            `${index + 1}. ${item.keyword}`,
            45,
            y,
            {
              width: 300,
            }
          );

          doc.text(
            item.displayValue ||
              String(
                item.impressions
              ),
            360,
            y,
            {
              width: 100,
            }
          );

          doc.text(
            item.valueType ||
              "value",
            470,
            y,
            {
              width: 70,
            }
          );

          doc.y =
            y + 20;
        }
      );

    doc.moveDown(1);
  }


  // =====================================================
  // DAILY PERFORMANCE TABLE
  // =====================================================

  doc
    .fontSize(14)
    .text(
      "Daily Performance Data",
      {
        underline: true,
      }
    );

  doc.moveDown(0.5);

  const rowHeight =
    20;

  const columns = [
    {
      label: "Date",
      x: 45,
      width: 80,
    },
    {
      label: "Views",
      x: 130,
      width: 65,
    },
    {
      label: "Search",
      x: 200,
      width: 65,
    },
    {
      label: "Maps",
      x: 270,
      width: 65,
    },
    {
      label: "Calls",
      x: 340,
      width: 55,
    },
    {
      label: "Website",
      x: 400,
      width: 70,
    },
    {
      label: "Directions",
      x: 475,
      width: 75,
    },
  ];


  const drawTableHeader =
    () => {
      doc
        .fontSize(9)
        .fillColor(
          "#111827"
        );

      columns.forEach(
        (col) => {
          doc.text(
            col.label,
            col.x,
            doc.y,
            {
              width:
                col.width,

              continued:
                false,
            }
          );
        }
      );

      doc
        .moveTo(
          45,
          doc.y + 14
        )
        .lineTo(
          550,
          doc.y + 14
        )
        .strokeColor(
          "#d1d5db"
        )
        .stroke();

      doc.moveDown(1);
    };


  drawTableHeader();


  dailyData.forEach(
    (day) => {
      if (
        doc.y > 740
      ) {
        doc.addPage();

        drawTableHeader();
      }

      const y =
        doc.y;

      doc
        .fontSize(8)
        .fillColor(
          "#374151"
        );

      doc.text(
        day.date,
        columns[0].x,
        y,
        {
          width:
            columns[0].width,
        }
      );

      doc.text(
        String(
          day.totalViews
        ),
        columns[1].x,
        y,
        {
          width:
            columns[1].width,
        }
      );

      doc.text(
        String(
          day.searchViews
        ),
        columns[2].x,
        y,
        {
          width:
            columns[2].width,
        }
      );

      doc.text(
        String(
          day.mapsViews
        ),
        columns[3].x,
        y,
        {
          width:
            columns[3].width,
        }
      );

      doc.text(
        String(
          day.callClicks
        ),
        columns[4].x,
        y,
        {
          width:
            columns[4].width,
        }
      );

      doc.text(
        String(
          day.websiteClicks
        ),
        columns[5].x,
        y,
        {
          width:
            columns[5].width,
        }
      );

      doc.text(
        String(
          day.directionRequests
        ),
        columns[6].x,
        y,
        {
          width:
            columns[6].width,
        }
      );

      doc.y =
        y + rowHeight;
    }
  );


  // =====================================================
  // FOOTER
  // =====================================================

  doc.moveDown(2);

  if (
    doc.y > 700
  ) {
    doc.addPage();
  }

  doc
    .fontSize(10)
    .fillColor(
      "#6b7280"
    )
    .text(
      "This report is generated by Conquest Techno Solutions using Google Business Profile Performance API data saved for the selected month.",
      {
        align:
          "center",
      }
    );

  doc.end();
};


module.exports = {
  generateClientPdfReport,
};