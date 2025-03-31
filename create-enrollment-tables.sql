-- Create course_enrollments table
CREATE TABLE IF NOT EXISTS course_enrollments (
  id SERIAL PRIMARY KEY,
  course_id INTEGER NOT NULL REFERENCES courses(id),
  employee_id TEXT NOT NULL,
  assigned_by INTEGER NOT NULL REFERENCES users(id),
  assigned_at TIMESTAMP DEFAULT NOW(),
  started_at TIMESTAMP,
  completed_at TIMESTAMP,
  due_date TIMESTAMP,
  status TEXT NOT NULL DEFAULT 'assigned',
  progress INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP
);

-- Create webinar_enrollments table
CREATE TABLE IF NOT EXISTS webinar_enrollments (
  id SERIAL PRIMARY KEY,
  webinar_id INTEGER NOT NULL REFERENCES webinars(id),
  employee_id TEXT NOT NULL,
  assigned_by INTEGER NOT NULL REFERENCES users(id),
  assigned_at TIMESTAMP DEFAULT NOW(),
  attendance_status TEXT DEFAULT 'pending',
  feedback TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP,
  feedback_provided BOOLEAN DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'registered'
);