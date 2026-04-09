function escapePdfText(value) {
  return String(value ?? "")
    .replaceAll("\\", "\\\\")
    .replaceAll("(", "\\(")
    .replaceAll(")", "\\)");
}

function buildContentStream(lines, pageWidth, pageHeight, margin, lineHeight) {
  const maxLinesPerPage = Math.max(1, Math.floor((pageHeight - margin * 2) / lineHeight));
  const pages = [];

  for (let index = 0; index < lines.length; index += maxLinesPerPage) {
    pages.push(lines.slice(index, index + maxLinesPerPage));
  }

  if (!pages.length) {
    pages.push(["No report data available"]);
  }

  const streams = pages.map((pageLines) => {
    const commands = ["BT", "/F1 10 Tf", `${margin} ${pageHeight - margin} Td`, `${lineHeight} TL`];

    pageLines.forEach((line, lineIndex) => {
      commands.push(`(${escapePdfText(line)}) Tj`);
      if (lineIndex < pageLines.length - 1) {
        commands.push("T*");
      }
    });

    commands.push("ET");
    return commands.join("\n");
  });

  return {
    streams,
    pageWidth,
    pageHeight,
  };
}

function createObject(id, body) {
  return `${id} 0 obj\n${body}\nendobj\n`;
}

function buildSimplePdfBuffer(lines) {
  const pageWidth = 595;
  const pageHeight = 842;
  const margin = 42;
  const lineHeight = 14;
  const { streams } = buildContentStream(lines, pageWidth, pageHeight, margin, lineHeight);

  const objectMap = new Map();
  const pageObjectIds = [];
  const pagesRootId = 2;
  const fontId = 3;

  let nextObjectId = 4;
  streams.forEach((content) => {
    const contentId = nextObjectId;
    nextObjectId += 1;
    const pageId = nextObjectId;
    nextObjectId += 1;
    pageObjectIds.push(pageId);

    objectMap.set(
      contentId,
      createObject(
        contentId,
        `<< /Length ${Buffer.byteLength(content, "utf8")} >>\nstream\n${content}\nendstream`,
      ),
    );
    objectMap.set(
      pageId,
      createObject(
        pageId,
        `<< /Type /Page /Parent ${pagesRootId} 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${contentId} 0 R >>`,
      ),
    );
  });

  objectMap.set(
    pagesRootId,
    createObject(
      pagesRootId,
      `<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageObjectIds.length} >>`,
    ),
  );
  objectMap.set(fontId, createObject(fontId, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"));
  objectMap.set(1, createObject(1, `<< /Type /Catalog /Pages ${pagesRootId} 0 R >>`));
  const objectCount = nextObjectId - 1;

  let offset = 0;
  let pdf = "%PDF-1.4\n";
  offset += Buffer.byteLength(pdf, "utf8");
  const xrefOffsets = new Array(objectCount + 1).fill(0);

  for (let objectId = 1; objectId <= objectCount; objectId += 1) {
    const objectText = objectMap.get(objectId);
    if (!objectText) {
      throw new Error(`Missing PDF object ${objectId}`);
    }
    xrefOffsets[objectId] = offset;
    pdf += objectText;
    offset += Buffer.byteLength(objectText, "utf8");
  }

  const xrefStart = offset;
  pdf += `xref\n0 ${objectCount + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let index = 1; index <= objectCount; index += 1) {
    pdf += `${String(xrefOffsets[index]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objectCount + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return Buffer.from(pdf, "utf8");
}

function createAnalyticsReportLines({ userName, generatedAt, dailyGoal, dashboard }) {
  const lines = [
    "STUDENT STUDY ANALYTICS REPORT",
    "---------------------------------------------",
    `Student: ${userName || "Student"}`,
    `Generated At: ${new Date(generatedAt).toLocaleString("en-IN")}`,
    `Daily Goal: ${dailyGoal} mins`,
    "",
    "KEY METRICS",
    `Pressure Score: ${dashboard.burnout.score}/100 (${dashboard.burnout.level})`,
    `Goal Probability: ${dashboard.goals.probability}% (${dashboard.goals.label})`,
    `Completion Rate: ${dashboard.overview.completionRate}%`,
    `Total Tracked Minutes: ${dashboard.overview.totalTrackedMinutes}`,
    `Current Streak: ${dashboard.overview.streak} day(s)`,
    `Overdue Sessions: ${dashboard.overview.overdueSessions}`,
    "",
    "BURNOUT DRIVERS",
    ...dashboard.burnout.drivers.map((driver) => `- ${driver}`),
    "",
    "SUBJECT SUMMARY",
  ];

  if (dashboard.subjects.length) {
    dashboard.subjects.forEach((subject, index) => {
      lines.push(
        `${index + 1}. ${subject.subject} | sessions ${subject.sessions} | tracked ${subject.trackedMinutes} mins | completion ${subject.completionRate}% | efficiency ${subject.efficiency}%`,
      );
    });
  } else {
    lines.push("No subject analytics available yet.");
  }

  lines.push("", "RECOMMENDATIONS");
  if (dashboard.overview.suggestions?.length) {
    dashboard.overview.suggestions.forEach((item) => {
      lines.push(`- ${item.title}: ${item.description}`);
    });
  } else {
    lines.push("- Keep following your current schedule and review this report weekly.");
  }

  return lines;
}

module.exports = {
  buildSimplePdfBuffer,
  createAnalyticsReportLines,
};
