import { useEffect, useState } from 'react';
import { listCourses, getCourseMaterials } from '../services/course-service';
import type { Course, CourseMaterial } from '../services/course-service';
import { listCalendarEvents } from '../services/course-service';
import type { CalendarEvent } from '../services/course-service';


export function useCourses() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listCourses()
      .then(setCourses)
      .catch(() => setError('Failed to load courses'))
      .finally(() => setIsLoading(false));
  }, []);

  return { courses, isLoading, error, setCourses };
}

export function useCourseMaterials(courseId: number | null) {
  const [materials, setMaterials] = useState<CourseMaterial[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!courseId) return;
    setIsLoading(true);
    getCourseMaterials(courseId)
      .then(setMaterials)
      .catch(() => setMaterials([]))
      .finally(() => setIsLoading(false));
  }, [courseId]);

  return { materials, isLoading, setMaterials };
}


export function useCalendarEvents() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    listCalendarEvents()
      .then(setEvents)
      .catch(() => setEvents([]))
      .finally(() => setIsLoading(false));
  }, []);

  return { events, setEvents, isLoading };
}