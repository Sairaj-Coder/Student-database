/**
 * Maps percentage (0–100) to letter grade — adjust bands as needed.
 */
function letterGrade(percentage) {
  const p = Number(percentage);
  if (Number.isNaN(p) || p < 0) return 'F';
  if (p >= 97) return 'A+';
  if (p >= 93) return 'A';
  if (p >= 90) return 'A-';
  if (p >= 87) return 'B+';
  if (p >= 83) return 'B';
  if (p >= 80) return 'B-';
  if (p >= 77) return 'C+';
  if (p >= 73) return 'C';
  if (p >= 70) return 'C-';
  if (p >= 67) return 'D+';
  if (p >= 63) return 'D';
  if (p >= 60) return 'D-';
  return 'F';
}

function percentageFromMarks(obtained, max) {
  const o = Number(obtained);
  const m = Number(max);
  if (!m || m <= 0) return 0;
  return Math.min(100, Math.max(0, (o / m) * 100));
}

function enrichMarkRow(row) {
  const pct = percentageFromMarks(row.marks_obtained, row.max_marks);
  return {
    ...row,
    percentage: Number(pct.toFixed(2)),
    letter_grade: letterGrade(pct),
  };
}

module.exports = { letterGrade, percentageFromMarks, enrichMarkRow };
