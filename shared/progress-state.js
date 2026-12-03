(function (root) {
  "use strict";

  const VERSION = 1;

  function isRecord(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }

  function isSupported(saved) {
    return !isRecord(saved) || saved.version === undefined || saved.version === VERSION;
  }

  function normalize(saved, validLessonIds, validCheckIds) {
    const allowedLessons = validLessonIds == null ? null : new Set(validLessonIds);
    const allowedChecks = new Set(validCheckIds ?? []);
    const empty = () => ({ version: VERSION, completed: [], checks: {} });
    if (!isRecord(saved) || !isSupported(saved)) return empty();

    const completed = Array.isArray(saved.completed)
      ? [...new Set(saved.completed.filter((id) =>
          typeof id === "string" && (allowedLessons === null || allowedLessons.has(id))))]
      : [];
    const checks = {};
    if (isRecord(saved.checks)) {
      for (const id of allowedChecks) {
        if (Object.hasOwn(saved.checks, id) && typeof saved.checks[id] === "boolean") {
          checks[id] = saved.checks[id];
        }
      }
    }
    return { version: VERSION, completed, checks };
  }

  function isRelevantStorageEvent(eventKey, courseKey) {
    return eventKey === null || eventKey === courseKey;
  }

  function selectInitialLesson(hashId, savedId, validLessonIds, firstLessonId) {
    const allowed = new Set(validLessonIds);
    if (allowed.has(hashId)) return hashId;
    if (allowed.has(savedId)) return savedId;
    return allowed.has(firstLessonId) ? firstLessonId : null;
  }

  function saveProgress(key, state, canWrite) {
    if (!canWrite) return "unsupported";
    try {
      root.localStorage.setItem(key, JSON.stringify(state));
      return "saved";
    } catch (_) {
      return "unavailable";
    }
  }

  function saveMessage(status, successMessage) {
    if (status === "saved") return successMessage || "Progress saved.";
    if (status === "unsupported") return "Saved progress uses a newer version. Reset it before saving.";
    return "Progress changed in this tab, but could not be saved in browser storage. Export a backup before leaving.";
  }

  root.LearningProgress = Object.freeze({
    VERSION,
    isSupported,
    isRelevantStorageEvent,
    selectInitialLesson,
    saveProgress,
    saveMessage,
    normalize,
  });
})(window);
