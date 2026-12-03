(function (root) {
  "use strict";

  const FORMAT = "learning-experience-progress";
  const VERSION = 1;
  const MAX_IMPORT_BYTES = 1_000_000;

  function isRecord(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }

  function createExport(courseId, progress, exportedAt = new Date().toISOString()) {
    const completed = Array.isArray(progress?.completed)
      ? [...new Set(progress.completed.filter((id) => typeof id === "string"))]
      : [];
    const checks = {};
    if (isRecord(progress?.checks)) {
      for (const [id, value] of Object.entries(progress.checks)) {
        if (typeof value === "boolean") checks[id] = value;
      }
    }
    return JSON.stringify({
      format: FORMAT,
      version: VERSION,
      courseId,
      exportedAt,
      progress: { version: VERSION, completed, checks },
    }, null, 2);
  }

  function parseImport(text, expectedCourseId, validLessonIds, validCheckIds) {
    if (typeof text !== "string" || text.length > MAX_IMPORT_BYTES) {
      throw new Error("This progress file is too large to import.");
    }
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error("This file is not valid JSON.");
    }
    if (!isRecord(data) || data.format !== FORMAT) {
      throw new Error("This is not a Learning Experience progress export.");
    }
    if (data.version !== VERSION || !root.LearningProgress.isSupported(data.progress)) {
      throw new Error("This export uses a newer format that this course cannot read.");
    }
    if (data.courseId !== expectedCourseId) {
      throw new Error("Choose a progress export for this course.");
    }
    if (!isRecord(data.progress) || data.progress.version !== VERSION ||
        !Array.isArray(data.progress.completed) || !isRecord(data.progress.checks)) {
      throw new Error("This progress export is missing required course data.");
    }
    return {
      progress: root.LearningProgress.normalize(
        data.progress,
        validLessonIds,
        validCheckIds,
      ),
      exportedAt: typeof data.exportedAt === "string" ? data.exportedAt : null,
    };
  }

  function merge(current, incoming, validLessonIds, validCheckIds) {
    const currentState = root.LearningProgress.normalize(current, validLessonIds, validCheckIds);
    const incomingState = root.LearningProgress.normalize(incoming, validLessonIds, validCheckIds);
    const checks = {};
    for (const id of new Set([...Object.keys(currentState.checks), ...Object.keys(incomingState.checks)])) {
      const currentValue = currentState.checks[id];
      const incomingValue = incomingState.checks[id];
      if (currentValue === true || incomingValue === true) checks[id] = true;
      else if (currentValue === false || incomingValue === false) checks[id] = false;
    }
    return root.LearningProgress.normalize({
      version: VERSION,
      completed: [...currentState.completed, ...incomingState.completed],
      checks,
    }, validLessonIds, validCheckIds);
  }

  root.LearningProgressTransfer = Object.freeze({
    FORMAT,
    VERSION,
    MAX_IMPORT_BYTES,
    createExport,
    parseImport,
    merge,
  });
})(window);
