export interface CourseTutor {
  id: string;
  first_name: string;
  last_name: string;
  avatar_url?: string;
}

export function courseModeLabel(mode: string | null | undefined): string {
  switch (mode?.toLowerCase()) {
    case "online":
      return "Online class";
    case "physical":
    case "offline":
      return "Physical class";
    case "private":
      return "Private class";
    case "hybrid":
      return "Hybrid class";
    default:
      return mode || "Online class";
  }
}

export interface Course {
  id: string;
  title: string;
  slug: string;
  description?: string;
  thumbnail_url?: string;
  price: number;
  mode: string;
  category?: string;
  level?: string;
  duration_weeks?: number;
  start_date?: string | null;
  end_date?: string | null;
  requirements?: string[];
  learning_outcomes?: string[];
  topics?: string[];
  course_outline?: { title: string; topics: string[] }[];
  is_published: boolean;
  tutor?: CourseTutor;
  created_at: string;
}

export interface Enrollment {
  id: string;
  student_id?: string;
  course_id?: string;
  course?: Course;
  mode: string;
  status: "application_pending" | "pending" | "active" | "completed" | "rejected";
  review_message?: string | null;
  progress?: number;
  enrolled_at: string;
  completed_at?: string;
}

export interface Module {
  id: string;
  title: string;
  position: number;
  lessons: Lesson[];
}

export interface Material {
  id: string;
  title: string;
  type: string;
  s3_key: string;
  url: string;
  is_downloadable: boolean;
  size_bytes?: number;
  created_at: string;
}

export interface Lesson {
  id: string;
  title: string;
  position: number;
  duration_min?: number;
  is_preview: boolean;
  is_completed?: boolean;
  materials?: Material[];
}

export interface LessonMaterial {
  id: string;
  title: string;
  type: string;
  s3_key: string;
  url: string;
  is_downloadable: boolean;
  size_bytes?: number;
  created_at: string;
}

export interface CourseMaterialResponse {
  lesson_id: string;
  lesson_title: string;
  materials: LessonMaterial[];
}

export interface StudentCourseProgress {
  course_id: string;
  course_title: string;
  student_id: string;
  student_name: string;
  mode: string;
  enrollment_status: "pending" | "active" | "completed";
  progress_percent: number;
  lessons_completed: number;
  total_lessons: number;
  enrolled_at: string;
  completed_at?: string | null;
}

export interface StudentProgressResponse {
  student_id: string;
  student_name: string;
  progress: StudentCourseProgress[];
}

export interface Event {
  id: string;
  title: string;
  description?: string;
  type?: string;
  course_id?: string | null;
  start_date: string;
  end_date?: string | null;
  location?: string | null;
  link?: string | null;
  is_online: boolean;
  created_by?: string | null;
  created_at: string;
}

export interface Assignment {
  id: string;
  course_id: string;
  tutor_id?: string | null;
  title: string;
  description?: string | null;
  due_date?: string | null;
  max_score: number;
  created_at: string;
}

export interface ExamResult {
  id: string;
  exam_id: string;
  student_id: string;
  score?: number | null;
  answers?: Record<string, any> | null;
  passed: boolean;
  taken_at: string;
}

export interface FeedbackCreate {
  course_id?: string | null;
  tutor_id?: string | null;
  rating?: number | null;
  comments?: string | null;
}

export interface FeedbackResponse {
  id: string;
  student_id: string;
  course_id?: string | null;
  tutor_id?: string | null;
  rating?: number | null;
  comments?: string | null;
  created_at: string;
}

export interface StudentDashboardResponse {
  enrollments: Enrollment[];
  upcoming_events: Event[];
  assignments_due: Assignment[];
  recent_exam_results: ExamResult[];
}
