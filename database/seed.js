/**
 * Seeds demo users, courses, enrollments, sample attendance & marks.
 * Run: npm run seed  (requires .env and schema applied)
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

async function ensureDatabaseAndSchema() {
  const host = process.env.DB_HOST || '127.0.0.1';
  const port = Number(process.env.DB_PORT) || 3306;
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';
  const database = process.env.DB_NAME || 'student_db';

  // Bootstrap connection without selecting a database.
  const bootstrap = await mysql.createConnection({
    host,
    port,
    user,
    password,
    multipleStatements: true,
  });

  try {
    await bootstrap.query(
      `CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );

    const [rows] = await bootstrap.query(
      `SELECT COUNT(*) AS c
       FROM information_schema.tables
       WHERE table_schema = ? AND table_name = 'users'`,
      [database]
    );

    if (!rows[0].c) {
      const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
      await bootstrap.query(`USE \`${database}\`; ${schemaSql}`);
      console.log(`Schema applied for database "${database}".`);
    }
  } finally {
    await bootstrap.end();
  }
}

async function main() {
  await ensureDatabaseAndSchema();

  const pool = mysql.createPool({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'student_db',
    waitForConnections: true,
    connectionLimit: 2,
  });

  const hash = (p) => bcrypt.hashSync(p, 12);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Clear demo data (order respects FKs)
    await conn.query('SET FOREIGN_KEY_CHECKS=0');
    await conn.query('TRUNCATE TABLE audit_logs');
    await conn.query('TRUNCATE TABLE student_documents');
    await conn.query('TRUNCATE TABLE marks');
    await conn.query('TRUNCATE TABLE attendance');
    await conn.query('TRUNCATE TABLE enrollments');
    await conn.query('TRUNCATE TABLE courses');
    await conn.query('TRUNCATE TABLE students');
    await conn.query('TRUNCATE TABLE teachers');
    await conn.query('TRUNCATE TABLE users');
    await conn.query('SET FOREIGN_KEY_CHECKS=1');

    const [adminHeader] = await conn.query(
      `INSERT INTO users (email, password_hash, role) VALUES (?, ?, 'admin')`,
      ['sairajshirole2@gmail.com', hash('sairaj123')]
    );
    const adminId = adminHeader.insertId;

    const [teacherUserHeader] = await conn.query(
      `INSERT INTO users (email, password_hash, role) VALUES (?, ?, 'teacher')`,
      ['teacher@school.edu', hash('Teacher@123')]
    );
    const [teacherHeader] = await conn.query(
      `INSERT INTO teachers (user_id, full_name, phone, department) VALUES (?, ?, ?, ?)`,
      [teacherUserHeader.insertId, 'Dr. Jane Smith', '555-0100', 'Computer Science']
    );
    const teacherPk = teacherHeader.insertId;

    const [studentUserHeader] = await conn.query(
      `INSERT INTO users (email, password_hash, role) VALUES (?, ?, 'student')`,
      ['student@school.edu', hash('Student@123')]
    );
    const [studentHeader] = await conn.query(
      `INSERT INTO students (user_id, student_code, full_name, phone, dob, address) VALUES (?, ?, ?, ?, ?, ?)`,
      [studentUserHeader.insertId, 'STU2025001', 'Alex Johnson', '555-0200', '2005-03-15', '123 Campus Rd']
    );
    const studentPk = studentHeader.insertId;

    const [c] = await conn.query(
      `INSERT INTO courses (code, title, description, credits, teacher_id) VALUES (?, ?, ?, ?, ?)`,
      ['CS101', 'Introduction to Programming', 'Basics of programming and problem solving.', 4, teacherPk]
    );
    const courseId = c.insertId;

    await conn.query(
      `INSERT INTO enrollments (student_id, course_id) VALUES (?, ?)`,
      [studentPk, courseId]
    );

    await conn.query(
      `INSERT INTO attendance (student_id, course_id, attendance_date, status, recorded_by_user_id) VALUES (?, ?, CURDATE(), 'present', ?)`,
      [studentPk, courseId, adminId]
    );

    await conn.query(
      `INSERT INTO marks (student_id, course_id, assessment_title, max_marks, marks_obtained) VALUES (?, ?, ?, ?, ?)`,
      [studentPk, courseId, 'Quiz 1', 20, 18]
    );

    await conn.commit();
    console.log('Seed completed.');
    console.log('  Admin:    sairajshirole2@gmail.com    / sairaj123');
    console.log('  Teacher:  teacher@school.edu  / Teacher@123');
    console.log('  Student:  student@school.edu  / Student@123');
  } catch (e) {
    await conn.rollback();
    console.error('Seed failed:', e.message);
    process.exit(1);
  } finally {
    conn.release();
    await pool.end();
  }
}

main();
