// Story Command Studio — Google Apps Script Web App
// Legacy Scenes tab keeps its original first seven columns and per-project H:N metadata layout.
const SPREADSHEET_ID = "REPLACE_WITH_YOUR_SPREADSHEET_ID";
const SCENES_SHEET = "Scenes";
const PROJECTS_SHEET = "Projects";
const SCREENS_SHEET = "Screens";
const COMMAND_PARTS_SHEET = "CommandParts";
const PROJECT_VERSION = 1;
const SCENE_HEADERS = [
  "Scene Number",
  "Reference Assets Used",
  "Image Prompt",
  "Video Prompt",
  "Master Lock",
  "Previous Scene Memory",
  "Scene Ending Memory"
];
// Keep the legacy seven columns in place, and retain the original project metadata columns.
const SCENE_PROJECT_HEADERS = [
  "Project ID",
  "Project Name",
  "Voice Lock",
  "Character Library",
  "Scene Count",
  "ChatGPT Command",
  "Saved Date"
];
const SCENE_COLUMN_COUNT = SCENE_HEADERS.length + SCENE_PROJECT_HEADERS.length;
const LEGACY_SINGLE_PROJECT_ID = "story-prompt-maker-part-by-part";
const PROJECT_HEADERS = [
  "Project ID",
  "Version",
  "Updated At",
  "Payload Chunk Index",
  "Payload Chunk Count",
  "Payload JSON Chunk"
];
const SCREEN_HEADERS = [
  "Project ID",
  "Screen Number",
  "Status",
  "Story",
  "Command",
  "Reference Assets",
  "Image Prompt",
  "Video + Audio Prompt",
  "Previous Memory",
  "Ending Memory",
  "Updated At",
  "Character IDs"
];
const COMMAND_PART_HEADERS = [
  "Project ID",
  "Screen Number",
  "Part Index",
  "Part Count",
  "Command Chunk"
];
const GOOGLE_SHEETS_CELL_SAFE_LIMIT = 45000;

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    const expected = PropertiesService.getScriptProperties().getProperty("SHEETS_API_SECRET");
    if (!expected || body.secret !== expected) {
      return json({ ok: false, error: "অনুমতি নেই: API secret মেলেনি।" });
    }

    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    const scenes = ensureScenesTab(spreadsheet);

    if (body.action === "saveScene") return saveScene(scenes, body, spreadsheet.getName());
    if (body.action === "loadScenes") return loadScenes(scenes, spreadsheet.getName());
    if (body.action === "saveProject") return saveProject(spreadsheet, body, spreadsheet.getName());
    if (body.action === "loadProject") return loadProject(spreadsheet, body, spreadsheet.getName());
    return json({ ok: false, error: "অজানা action।" });
  } catch (error) {
    return json({ ok: false, error: String(error && error.message ? error.message : error) });
  }
}

function ensureScenesTab(spreadsheet) {
  let sheet = spreadsheet.getSheetByName(SCENES_SHEET);
  if (!sheet) sheet = spreadsheet.insertSheet(SCENES_SHEET);

  const lastColumn = Math.max(sheet.getLastColumn(), SCENE_COLUMN_COUNT);
  const existing = sheet.getLastRow()
    ? sheet.getRange(1, 1, 1, lastColumn).getValues()[0].map(value => String(value || "").trim())
    : [];
  const matches = SCENE_HEADERS.every((header, index) => existing[index] === header);

  if (!matches) {
    const oldRows = sheet.getLastRow() > 1
      ? sheet.getRange(2, 1, sheet.getLastRow() - 1, lastColumn).getValues()
      : [];
    const oldHeader = existing.map(value => value.toLowerCase());
    const find = (name, fallback) => {
      const index = oldHeader.indexOf(name.toLowerCase());
      return index >= 0 ? index : fallback;
    };
    const sceneIndex = find("scene number", 0);
    const referenceIndex = find("reference assets used", 1);
    const imageIndex = find("image prompt", 2);
    const videoIndex = find("video prompt", 3);
    const lockIndex = find("master lock", 4);
    const previousIndex = find("previous scene memory", 5);
    const endingIndex = find("scene ending memory", 6);
    const migrated = oldRows
      .filter(row => Number(row[sceneIndex]) > 0)
      .map(row => [
        Number(row[sceneIndex]), row[referenceIndex] || "", row[imageIndex] || "",
        row[videoIndex] || "", row[lockIndex] || "", row[previousIndex] || "", row[endingIndex] || ""
      ]);

    // Only the legacy seven-column area is migrated; any additional user columns remain intact.
    sheet.getRange(1, 1, Math.max(sheet.getLastRow(), 1), SCENE_HEADERS.length).clearContent();
    sheet.getRange(1, 1, 1, SCENE_HEADERS.length).setValues([SCENE_HEADERS]);
    if (migrated.length) sheet.getRange(2, 1, migrated.length, SCENE_HEADERS.length).setValues(migrated);
  }

  const projectHeaderRange = sheet.getRange(1, SCENE_HEADERS.length + 1, 1, SCENE_PROJECT_HEADERS.length);
  const projectHeaders = projectHeaderRange.getValues()[0].map(value => String(value || "").trim());
  const projectHeaderIsBlank = projectHeaders.every(value => !value);
  const projectHeaderMatches = SCENE_PROJECT_HEADERS.every((header, index) => projectHeaders[index] === header);
  if (projectHeaderIsBlank) {
    projectHeaderRange.setValues([SCENE_PROJECT_HEADERS]);
  } else if (!projectHeaderMatches) {
    throw new Error("Scenes Tab-এর H:N কলাম অন্য কাজে ব্যবহৃত হচ্ছে। Project ID সংরক্ষণের জন্য H:N কলামের নির্ধারিত Header ফিরিয়ে দিন; প্রথম সাতটি Scene কলাম অপরিবর্তিত থাকবে।");
  }

  applyScenesFormatting(sheet);
  return sheet;
}

function applyScenesFormatting(sheet) {
  const maxRows = Math.max(sheet.getMaxRows(), 2);
  sheet.setFrozenRows(1);
  const widths = [120, 310, 360, 390, 320, 260, 260, 220, 240, 300, 420, 110, 420, 190];
  widths.forEach((width, index) => sheet.setColumnWidth(index + 1, width));
  sheet.setRowHeight(1, 58);
  if (maxRows > 1) sheet.setRowHeights(2, maxRows - 1, 150);
  sheet.getRange(2, 1, maxRows - 1, 1).setNumberFormat('"Scene "00');
  sheet.getRange(1, 1, 1, SCENE_COLUMN_COUNT)
    .setBackground("#17365D").setFontColor("#FFFFFF").setFontWeight("bold")
    .setFontSize(16).setHorizontalAlignment("center").setVerticalAlignment("middle").setWrap(true);
  sheet.getRange(2, 1, maxRows - 1, SCENE_COLUMN_COUNT)
    .setFontSize(10).setVerticalAlignment("top").setHorizontalAlignment("left").setWrap(true);
  sheet.getRange(2, 1, maxRows - 1, 1).setHorizontalAlignment("center");
}

function saveScene(sheet, body, spreadsheetName) {
  const sceneNumber = Number(body.sceneNumber);
  if (!Number.isInteger(sceneNumber) || sceneNumber < 1) {
    return json({ ok: false, error: "Scene Number সঠিক নয়।" });
  }
  if (String(body.video || "").length > 5000) {
    return json({ ok: false, error: "ভিডিও প্রম্পট ৫০০০ অক্ষরের বেশি — Save করা হয়নি।" });
  }
  const values = [[
    sceneNumber, String(body.referenceAssets || ""), String(body.image || ""),
    String(body.video || ""), String(body.masterLock || ""),
    String(body.previousMemory || ""), String(body.memory || "")
  ]];
  const lastRow = sheet.getLastRow();
  let targetRow = lastRow + 1;
  if (lastRow >= 2) {
    const existingRows = sheet.getRange(2, 1, lastRow - 1, SCENE_COLUMN_COUNT).getValues();
    for (let index = 0; index < existingRows.length; index += 1) {
      const row = existingRows[index];
      const rowProjectId = String(row[SCENE_HEADERS.length] || "");
      if (Number(row[0]) === sceneNumber && (!rowProjectId || rowProjectId === LEGACY_SINGLE_PROJECT_ID)) {
        targetRow = index + 2;
        break;
      }
    }
  }
  sheet.getRange(targetRow, 1, 1, SCENE_HEADERS.length).setValues(values);
  sheet.getRange(targetRow, SCENE_HEADERS.length + 1).setValue(LEGACY_SINGLE_PROJECT_ID);
  sheet.getRange(targetRow, SCENE_COLUMN_COUNT).setValue(new Date().toISOString());
  applyScenesFormatting(sheet);
  return json({
    ok: true, spreadsheetId: SPREADSHEET_ID, spreadsheetName,
    sceneNumber, rowNumber: targetRow, savedAt: new Date().toISOString()
  });
}

function loadScenes(sheet, spreadsheetName) {
  const scenes = [];
  const lastRow = sheet.getLastRow();
  if (lastRow >= 2) {
    sheet.getRange(2, 1, lastRow - 1, SCENE_COLUMN_COUNT).getValues().forEach(row => {
      const sceneNumber = Number(row[0]);
      const projectId = String(row[SCENE_HEADERS.length] || "");
      if (projectId && projectId !== LEGACY_SINGLE_PROJECT_ID) return;
      if (!Number.isInteger(sceneNumber) || sceneNumber < 1) return;
      scenes.push({
        sceneNumber,
        referenceAssets: String(row[1] || ""), image: String(row[2] || ""),
        video: String(row[3] || ""), masterLock: String(row[4] || ""),
        previousMemory: String(row[5] || ""), memory: String(row[6] || "")
      });
    });
  }
  scenes.sort((a, b) => a.sceneNumber - b.sceneNumber);
  return json({ ok: true, spreadsheetId: SPREADSHEET_ID, spreadsheetName, savedAt: new Date().toISOString(), scenes });
}

function ensureProjectTab(spreadsheet, name, headers) {
  let sheet = spreadsheet.getSheetByName(name);
  if (!sheet) sheet = spreadsheet.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  } else {
    const current = sheet.getRange(1, 1, 1, headers.length).getValues()[0].map(value => String(value || "").trim());
    if (!headers.every((header, index) => current[index] === header)) {
      const canAppendFinalHeader = headers.length > 1 &&
        headers.slice(0, -1).every((header, index) => current[index] === header) &&
        !current[headers.length - 1];
      if (canAppendFinalHeader) {
        sheet.getRange(1, headers.length).setValue(headers[headers.length - 1]);
      } else {
        throw new Error(name + " Tab-এর Header পরিবর্তিত হয়েছে। ডেটা না মুছে Header ঠিক করুন।");
      }
    }
  }
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, headers.length).setBackground("#17365D")
    .setFontColor("#FFFFFF").setFontWeight("bold").setWrap(true);
  return sheet;
}

function splitForCells(value) {
  const text = String(value || "");
  const chunks = [];
  for (let index = 0; index < text.length; index += 45000) chunks.push(text.slice(index, index + 45000));
  return chunks.length ? chunks : [""];
}

function buildCommandPartRows(projectId, screens) {
  const rows = [];
  const inlineCommands = screens.map((scene, index) => {
    const command = String(scene.command || "");
    if (command.length <= GOOGLE_SHEETS_CELL_SAFE_LIMIT) return command;
    const chunks = splitForCells(command);
    chunks.forEach((chunk, partIndex) => {
      rows.push([projectId, index + 1, partIndex + 1, chunks.length, chunk]);
    });
    return "";
  });
  return { inlineCommands, rows };
}

function readCommandParts(sheet, projectId) {
  const byScreen = {};
  if (!sheet || sheet.getLastRow() < 2) return byScreen;
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, COMMAND_PART_HEADERS.length).getValues()
    .filter(row => String(row[0]) === projectId)
    .sort((a, b) => Number(a[1]) - Number(b[1]) || Number(a[2]) - Number(b[2]));
  rows.forEach(row => {
    const screenNumber = Number(row[1]);
    if (!Number.isInteger(screenNumber) || screenNumber < 1) return;
    if (!byScreen[screenNumber]) byScreen[screenNumber] = [];
    byScreen[screenNumber].push(String(row[4] || ""));
  });
  return byScreen;
}

function deleteProjectRows(sheet, projectId) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return;
  const projectIds = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (let index = projectIds.length - 1; index >= 0; index -= 1) {
    if (String(projectIds[index][0]) === projectId) sheet.deleteRow(index + 2);
  }
}

function replaceLegacyProjectRows(sheet, projectId, project, screens, now) {
  const lastRow = sheet.getLastRow();
  if (lastRow >= 2) {
    const ids = sheet.getRange(2, SCENE_HEADERS.length + 1, lastRow - 1, 1).getValues();
    for (let index = ids.length - 1; index >= 0; index -= 1) {
      if (String(ids[index][0]) === projectId) sheet.deleteRow(index + 2);
    }
  }

  const profiles = JSON.stringify(project.characterProfiles || []);
  const legacyProfiles = profiles.length <= GOOGLE_SHEETS_CELL_SAFE_LIMIT ? profiles : "[]";
  const projectRows = screens.map((scene, index) => [
    index + 1,
    String(scene.referenceAssets || ""),
    String(scene.image || ""),
    String(scene.video || ""),
    String(project.masterLock || ""),
    index ? String((screens[index - 1] || {}).memory || "") : "",
    String(scene.memory || ""),
    projectId,
    String(project.projectName || "Story Command Studio"),
    String(project.voiceLock || ""),
    legacyProfiles,
    screens.length,
    String(scene.command || "").length <= GOOGLE_SHEETS_CELL_SAFE_LIMIT ? String(scene.command || "") : "",
    now
  ]);

  const firstRow = sheet.getLastRow() + 1;
  if (!projectRows.length) return;
  sheet.getRange(firstRow, 1, projectRows.length, SCENE_COLUMN_COUNT).setValues(projectRows);
  screens.forEach((scene, index) => {
    const metadata = {
      story: String(scene.story || ""),
      characterIds: Array.isArray(scene.characterIds) ? scene.characterIds : [],
      duration: project.duration || 10,
      ratio: project.ratio || "16:9",
      active: project.active || 0
    };
    sheet.getRange(firstRow + index, 13).setNote(JSON.stringify(metadata));
  });
}

function saveProject(spreadsheet, body, spreadsheetName) {
  const projectId = String(body.projectId || "");
  let project;
  try { project = JSON.parse(String(body.projectData || "{}")); }
  catch (error) { return json({ ok: false, error: "Project Data সঠিক JSON নয়।" }); }
  const screens = Array.isArray(body.screens) ? body.screens : (Array.isArray(project.scenes) ? project.scenes : []);
  if (!projectId || !project || !screens.length || screens.length > 100) {
    return json({ ok: false, error: "Project ID অথবা Screen-এর তথ্য সঠিক নয়।" });
  }
  const payload = {
    projectId: projectId,
    masterLock: String(project.masterLock || ""),
    voiceLock: String(project.voiceLock || ""),
    duration: Number(project.duration) || 10,
    ratio: String(project.ratio || "16:9"),
    active: Math.max(0, Number(project.active) || 0),
    characterIds: Array.isArray(project.characterIds) ? project.characterIds : [],
    characterProfiles: Array.isArray(project.characterProfiles) ? project.characterProfiles : []
  };
  const payloadText = JSON.stringify(payload);
  if (payloadText.length > 8000000) return json({ ok: false, error: "Project metadata ৮ MB-এর বেশি।" });
  const chunks = splitForCells(payloadText);
  const commandStorage = buildCommandPartRows(projectId, screens);
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const projects = ensureProjectTab(spreadsheet, PROJECTS_SHEET, PROJECT_HEADERS);
    const screensTab = ensureProjectTab(spreadsheet, SCREENS_SHEET, SCREEN_HEADERS);
    const commandPartsTab = ensureProjectTab(spreadsheet, COMMAND_PARTS_SHEET, COMMAND_PART_HEADERS);
    const now = new Date().toISOString();

    deleteProjectRows(projects, projectId);
    const projectRows = chunks.map((chunk, index) => [projectId, PROJECT_VERSION, now, index + 1, chunks.length, chunk]);
    projects.getRange(projects.getLastRow() + 1, 1, projectRows.length, PROJECT_HEADERS.length).setValues(projectRows);

    deleteProjectRows(screensTab, projectId);
    deleteProjectRows(commandPartsTab, projectId);
    const screenRows = screens.map((scene, index) => {
      const previousMemory = index > 0 ? String((screens[index - 1] || {}).memory || "") : "";
      const hasOutput = Boolean(scene.referenceAssets || scene.image || scene.video || scene.memory);
      const status = ["pending", "filled", "saved"].includes(String(scene.status || ""))
        ? String(scene.status)
        : (hasOutput ? "saved" : (scene.command ? "filled" : "pending"));
      return [
        projectId, index + 1, status, String(scene.story || ""),
        commandStorage.inlineCommands[index] || "",
        String(scene.referenceAssets || ""), String(scene.image || ""), String(scene.video || ""),
        previousMemory, String(scene.memory || ""), now,
        JSON.stringify(Array.isArray(scene.characterIds) ? scene.characterIds : [])
      ];
    });
    screensTab.getRange(screensTab.getLastRow() + 1, 1, screenRows.length, SCREEN_HEADERS.length).setValues(screenRows);
    screensTab.setRowHeights(2, Math.max(screensTab.getLastRow() - 1, 1), 120);
    if (commandStorage.rows.length) {
      commandPartsTab.getRange(commandPartsTab.getLastRow() + 1, 1, commandStorage.rows.length, COMMAND_PART_HEADERS.length)
        .setValues(commandStorage.rows);
    }

    // Keep the original 14-column project layout compatible without mixing different Project IDs.
    replaceLegacyProjectRows(spreadsheet.getSheetByName(SCENES_SHEET), projectId, {
      ...payload,
      projectName: String(body.projectName || "Story Command Studio")
    }, screens, now);
    applyScenesFormatting(spreadsheet.getSheetByName(SCENES_SHEET));
    SpreadsheetApp.flush();
    return json({ ok: true, spreadsheetId: SPREADSHEET_ID, spreadsheetName, savedAt: now, projectId, screenCount: screens.length, payloadChunks: chunks.length });
  } finally {
    lock.releaseLock();
  }
}

function parseStringArray(value) {
  try {
    const parsed = JSON.parse(String(value || "[]"));
    return Array.isArray(parsed) ? parsed.filter(item => typeof item === "string") : [];
  } catch (error) {
    return [];
  }
}

function loadProject(spreadsheet, body, spreadsheetName) {
  const projectId = String(body.projectId || "");
  if (!projectId) return json({ ok: false, error: "Project ID পাওয়া যায়নি।" });
  const projects = spreadsheet.getSheetByName(PROJECTS_SHEET);
  const screensTab = spreadsheet.getSheetByName(SCREENS_SHEET);
  if (projects && screensTab && projects.getLastRow() >= 2 && screensTab.getLastRow() >= 2) {
    const projectRows = projects.getRange(2, 1, projects.getLastRow() - 1, PROJECT_HEADERS.length).getValues()
      .filter(row => String(row[0]) === projectId)
      .sort((a, b) => Number(a[3]) - Number(b[3]));
    if (projectRows.length) {
      const payloadText = projectRows.map(row => String(row[5] || "")).join("");
      let metadata;
      try { metadata = JSON.parse(payloadText); }
      catch (error) { return json({ ok: false, error: "Projects Tab-এর Payload JSON পড়া যাচ্ছে না।" }); }
      const screenRows = screensTab.getRange(2, 1, screensTab.getLastRow() - 1, SCREEN_HEADERS.length).getValues()
        .filter(row => String(row[0]) === projectId)
        .sort((a, b) => Number(a[1]) - Number(b[1]));
      const commandParts = readCommandParts(spreadsheet.getSheetByName(COMMAND_PARTS_SHEET), projectId);
      const scenes = screenRows.map(row => ({
        status: String(row[2] || "pending"), story: String(row[3] || ""),
        command: commandParts[Number(row[1])]?.join("") || String(row[4] || ""),
        referenceAssets: String(row[5] || ""), image: String(row[6] || ""), video: String(row[7] || ""),
        previousMemory: String(row[8] || ""), memory: String(row[9] || ""),
        characterIds: parseStringArray(row[11])
      }));
      return json({
        ok: true, spreadsheetId: SPREADSHEET_ID, spreadsheetName,
        projectData: JSON.stringify({ ...metadata, scenes }),
        savedAt: String(projectRows[0][2] || "")
      });
    }
  }

  // Backwards compatibility: load projects saved by the previous version in extra Scenes columns.
  const legacy = loadLegacyFullProject(
    spreadsheet.getSheetByName(SCENES_SHEET),
    projectId,
    spreadsheet.getSheetByName(COMMAND_PARTS_SHEET),
  );
  if (legacy) {
    return json({ ok: true, spreadsheetId: SPREADSHEET_ID, spreadsheetName, projectData: JSON.stringify(legacy.project), savedAt: legacy.savedAt });
  }
  return json({ ok: true, spreadsheetId: SPREADSHEET_ID, spreadsheetName, projectData: null });
}

function loadLegacyFullProject(sheet, projectId, commandPartsSheet) {
  if (!sheet || sheet.getLastRow() < 2 || sheet.getLastColumn() < 14) return null;
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 14).getValues()
    .map((row, index) => ({ row, sheetRow: index + 2 }))
    .filter(item => String(item.row[7] || "") === projectId)
    .sort((a, b) => Number(a.row[0]) - Number(b.row[0]));
  if (!rows.length) return null;
  let characterProfiles = [];
  try { characterProfiles = JSON.parse(String(rows[0].row[10] || "[]")); } catch (error) {}
  const metadata = rows.map(item => {
    try { return JSON.parse(String(sheet.getRange(item.sheetRow, 13).getNote() || "{}")); }
    catch (error) { return {}; }
  });
  const commandParts = readCommandParts(commandPartsSheet, projectId);
  const scenes = rows.map((item, index) => ({
    story: String(metadata[index].story || ""),
    command: commandParts[Number(item.row[0])]?.join("") || String(item.row[12] || ""),
    referenceAssets: String(item.row[1] || ""), image: String(item.row[2] || ""),
    video: String(item.row[3] || ""), memory: String(item.row[6] || ""),
    characterIds: metadata[index].characterIds || [], status: "saved"
  }));
  const first = metadata[0] || {};
  return {
    savedAt: String(rows[0].row[13] || ""),
    project: {
      masterLock: String(rows[0].row[4] || ""), voiceLock: String(rows[0].row[9] || ""),
      duration: first.duration || 10, ratio: first.ratio || "16:9", active: first.active || 0,
      scenes, characterProfiles
    }
  };
}

function json(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}
