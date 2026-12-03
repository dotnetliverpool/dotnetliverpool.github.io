function buildJsonResponse(status, message, data = null) {
  const response = { status, message };
  if (data) response.data = data;
  return ContentService.createTextOutput(
      JSON.stringify(response)
    ).setMimeType(ContentService.MimeType.JSON);
}

function getColumnIndex(headers, columnName) {
  function normalize(value) {
    return value.trim().replace(/\?/g, "").toLowerCase();
  }

  return headers.map(normalize).indexOf(normalize(columnName));
}


function doPost(e) {
  var data = JSON.parse(e.postData.contents);
  
  var subject = data.subject; 
  var message = data.message; 
  Logger.log("Subject: " + subject);
  Logger.log("Message: " + message);
  var recipient = "contact@dotnetliverpool.org.uk"
  GmailApp.sendEmail(recipient, subject, message)
  return buildJsonResponse('success', 'Email Sent Successfully!')
}

function doGet(e) {
  const spreadsheetId = e.parameter.sheet_id;
  const fullNameColumn = e.parameter.column_name;
  const drawParticipationQuestion = e.parameter.question_column;

  if (!spreadsheetId || !fullNameColumn || !drawParticipationQuestion) {
    return buildJsonResponse("error", "Missing required parameters");
  }

  try {
    const sheet = SpreadsheetApp.openById(spreadsheetId).getActiveSheet();
    const data = sheet.getRange(1, 1, sheet.getLastRow(), sheet.getLastColumn()).getValues();
    const headers = data[0];
    const fullNameIndex = getColumnIndex(headers, fullNameColumn)
    const timestampIndex = getColumnIndex(headers, "timestamp");
    const drawParticipationIndex = getColumnIndex(headers, drawParticipationQuestion)

    if ([fullNameIndex, timestampIndex, drawParticipationIndex].includes(-1)) {
      return buildJsonResponse('error', 'One or more required columns not found in sheet');
    }

    const today = new Date().toDateString();
    const populatedNames = data.slice(1)
      .filter(row => 
        new Date(row[timestampIndex]).toDateString() === today && 
        row[drawParticipationIndex].toString().toLowerCase() === 'yes' &&
        row[fullNameIndex]
      )
      .map(row => row[fullNameIndex]);

    return buildJsonResponse('success', 'Data Retrieved', populatedNames);
  } catch (error) {
    return buildJsonResponse('error', error.message);
  }
}
