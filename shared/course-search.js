(function (root) {
  "use strict";

  function searchLessons(lessons, query, limit = 8) {
    const normalized = String(query ?? "").trim().toLowerCase();
    if (!normalized || !Array.isArray(lessons)) return { items: [], total: 0 };
    const maxResults = Number.isInteger(limit) && limit > 0 ? limit : 8;
    const matches = lessons.filter((lesson) => [
      lesson?.title,
      lesson?.module?.title,
      lesson?.objective,
      lesson?.takeaway,
    ].filter(Boolean).join(" ").toLowerCase().includes(normalized));
    return { items: matches.slice(0, maxResults), total: matches.length };
  }

  root.LearningCourseSearch = Object.freeze({ searchLessons });
})(window);
