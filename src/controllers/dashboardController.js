const pool = require('../config/database');
const studentModel = require('../models/studentModel');
const courseModel = require('../models/courseModel');
const attendanceModel = require('../models/attendanceModel');
const marksModel = require('../models/marksModel');
const { enrichMarkRow } = require('../utils/grade');
const { parsePagination, meta } = require('../utils/pagination');

async function adminStats(req, res) {
  const [students, courses, attendancePct] = await Promise.all([
    studentModel.countAll(),
    courseModel.countAll(),
    attendanceModel.overallPresentRatio(),
  ]);
  res.json({
    success: true,
    data: {
      total_students: students,
      total_courses: courses,
      attendance_percent_overall: attendancePct,
    },
  });
}

async function teacherStats(req, res) {
  const tid = req.auth.teacherId;
  if (!tid) {
    return res.status(403).json({ success: false, error: 'Teacher profile required' });
  }
  const { page, limit, offset } = parsePagination(req.query);
  const { rows, total } = await courseModel.listPaginated(offset, limit, req.query.q || null, tid);
  const courseIds = rows.map((r) => r.id);
  const attStats = await attendanceModel.statsForCourses(courseIds);
  const byCourse = Object.fromEntries(attStats.map((a) => [a.course_id, a]));
  const enriched = rows.map((c) => {
    const s = byCourse[c.id];
    let pct = 0;
    if (s && s.total > 0) {
      pct = Number(((100 * s.present_count) / s.total).toFixed(2));
    }
    return { ...c, attendance_summary: s || null, attendance_present_percent: pct };
  });
  res.json({
    success: true,
    data: { courses: enriched, pagination: meta(page, limit, total) },
  });
}

async function studentStats(req, res) {
  const sid = req.auth.studentId;
  if (!sid) {
    return res.status(403).json({ success: false, error: 'Student profile required' });
  }
  const raw = await marksModel.analyticsForStudent(sid);
  const marks = raw.map(enrichMarkRow);
  const avgPct =
    marks.length === 0
      ? 0
      : marks.reduce((a, m) => a + m.percentage, 0) / marks.length;

  const [attRows] = await pool.execute(
    `SELECT
       SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) AS present_count,
       COUNT(*) AS total
     FROM attendance WHERE student_id = ?`,
    [sid]
  );
  const ar = attRows[0];
  const attPct = ar.total ? Number(((100 * ar.present_count) / ar.total).toFixed(2)) : 0;

  res.json({
    success: true,
    data: {
      marks_average_percent: Number(avgPct.toFixed(2)),
      attendance_percent: attPct,
      marks,
    },
  });
}

async function dashboard(req, res) {
  const role = req.auth.role;
  if (role === 'admin') return adminStats(req, res);
  if (role === 'teacher') return teacherStats(req, res);
  if (role === 'student') return studentStats(req, res);
  return res.status(403).json({ success: false, error: 'Unknown role' });
}

module.exports = { dashboard, adminStats, teacherStats, studentStats };
