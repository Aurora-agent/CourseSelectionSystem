export type Role = "student" | "teacher" | "admin";

export interface User {
  id: number;
  username: string;
  role: Role;
  display_name: string;
  student_id: number | null;
  teacher_id: number | null;
}

export interface StudentProfile {
  student_no: string;
  name: string;
  gender: string | null;
  enrollment_year: number;
  major_name: string;
  department_name: string;
  admin_class: string;
}

export interface TeacherProfile {
  teacher_no: string;
  name: string;
  title: string | null;
  department_name: string;
}

export type Profile = StudentProfile | TeacherProfile;

export interface LoginResponse {
  access: string;
  refresh: string;
  user: User;
}

export interface MeResponse extends User {
  profile: Profile;
}

export interface MetaDepartment {
  id: number;
  code: string;
  name: string;
}

export interface MetaSemester {
  id: number;
  academic_year: string;
  term: number;
  term_name: string;
  is_current: boolean;
  select_start?: string;
  select_end?: string;
  drop_deadline?: string;
}

export interface MetaPeriod {
  period_no: number;
  start_time: string;
  end_time: string;
}

export interface Meta {
  departments: MetaDepartment[];
  semesters: MetaSemester[];
  periods: MetaPeriod[];
}

export interface Course {
  id: number;
  code: string;
  name: string;
  credits: number;
}

export interface Semester {
  id: number;
  academic_year: string;
  term: number;
  term_name: string;
  is_current: boolean;
}

export interface ScheduleSlot {
  weekday: number;
  period_start: number;
  period_end: number;
  week_start: number;
  week_end: number;
  classroom: string;
}

export interface TeacherBrief {
  id: number;
  teacher_no: string;
  name: string;
  title: string | null;
}

export interface TeachingClass {
  id: number;
  class_code: string;
  section_no: string;
  course: Course;
  semester: Semester;
  teacher_name: string | null;
  schedule: ScheduleSlot[];
  capacity: number;
  selected_count: number;
  remaining: number;
  status: string;
  selected: boolean;
  description?: string | null;
  teacher?: TeacherBrief | null;
}

export interface PageResult<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface TimetableSlot {
  semester_id?: number;
  teaching_class_id: number;
  class_code: string;
  course_code: string;
  course_name: string;
  teacher_name?: string | null;
  weekday: number;
  period_start: number;
  period_end: number;
  week_start: number;
  week_end: number;
  classroom: string;
}

export interface TimetableResponse {
  semester_id: number | null;
  week: number | null;
  slots: TimetableSlot[];
}

export interface GradeItem {
  id: number;
  name: string;
  weight: number;
  sort_order?: number;
}

export interface StudentGradeItem {
  name: string;
  weight: number;
  score: number | null;
}

export interface StudentEnrollmentGrade {
  enrollment_id: number;
  teaching_class_id: number;
  class_code: string;
  course: Course;
  teacher_name: string | null;
  type: "normal" | "retake";
  status: string;
  items: StudentGradeItem[];
  total_score: number | null;
  is_pass: boolean | null;
  graded: boolean;
}

export interface StudentGradeGroup {
  semester: Semester;
  enrollments: StudentEnrollmentGrade[];
}

export interface TeacherStudent {
  student_id: number;
  student_no: string;
  name: string;
  major_name: string;
  admin_class: string;
}

export interface TeacherStudentList {
  teaching_class_id: number;
  students: TeacherStudent[];
}

export interface GradeMatrixStudent {
  student_id: number;
  student_no: string;
  name: string;
  scores: Record<string, number | null>;
  total_score: number | null;
  is_pass: boolean | null;
}

export interface GradeMatrix {
  teaching_class_id: number;
  grade_items: GradeItem[];
  students: GradeMatrixStudent[];
}

export interface GradeSaveResponse {
  updated: number;
  students: { student_id: number; total_score: number | null; is_pass: boolean | null }[];
}

export interface RankRow {
  student_id: number;
  student_no: string;
  student_name: string;
  total_score: number;
  rank_no: number;
  name?: string;
}

export interface DistributionBand {
  range: string;
  count: number;
}

export interface ClassStats {
  teaching_class_id: number;
  selected_count: number;
  graded_count: number;
  average_score: number | null;
  pass_rate: number | null;
  distribution: DistributionBand[];
  ranks: RankRow[];
}

export interface ApiErrorPayload {
  code?: string;
  message?: string;
  detail?: unknown;
}
