import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { toast } from "react-hot-toast";
import type { Course } from "@/types/course";

type CourseListResponse = {
  items: Course[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
};

export type CourseFilterOptions = {
  categories: string[];
  levels: string[];
  modes: string[];
};

export function useCourses(filters?: Record<string, string>) {
  return useQuery({
    queryKey: ["courses", filters],
    queryFn: async () => (await api.get<CourseListResponse>("/courses", { params: filters })).data,
  });
}

export function useCourse(id: string) {
  return useQuery({ queryKey: ["course", id], queryFn: async () => (await api.get(`/courses/${id}`)).data, enabled: !!id });
}

export function usePopularCourses(limit = 6) {
  return useQuery({
    queryKey: ["popular-courses", limit],
    queryFn: async () => (await api.get<Course[]>("/courses/suggestions", { params: { limit } })).data,
  });
}

export function useCourseFilters() {
  return useQuery({
    queryKey: ["course-filters"],
    queryFn: async () => (await api.get<CourseFilterOptions>("/courses/filters")).data,
    staleTime: 5 * 60 * 1000,
  });
}

export function useMyEnrollments() {
  return useQuery({ queryKey: ["my-enrollments"], queryFn: async () => (await api.get("/enrollments/" )).data });
}

export function useEnrollCourse() {
  return useMutation({
    mutationFn: async ({ courseId, mode }: { courseId: string; mode: string }) => (await api.post("/payments/initialize", null, { params: { course_id: courseId, mode } })).data,
    onSuccess: (data) => {
      if (data.authorization_url) {
        window.location.href = data.authorization_url;
      } else {
        toast.success(data.message || "Enrollment pending.");
      }
    },
    onError: () => toast.error("Enrollment failed. Please try again."),
  });
}
