import { useEffect, useState } from 'react';
<<<<<<< HEAD
import { listCourses, getCourseMaterials } from '../services/course-service';
import type { Course, CourseMaterial } from '../services/course-service';
import { listCalendarEvents } from '../services/course-service';
import type { CalendarEvent } from '../services/course-service';

=======
import { getCourses, Course } from '../services/course-service';
>>>>>>> 1dd98f596a9de867a7bcfa4e12fd1d7a29281f22

export function useCourses() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
<<<<<<< HEAD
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
=======

  useEffect(() => {
    getCourses()
      .then(setCourses)
      .catch(() => setCourses([]))
      .finally(() => setIsLoading(false));
  }, []);

  return { courses, isLoading };
}
>>>>>>> 1dd98f596a9de867a7bcfa4e12fd1d7a29281f22
