from models.user import User
from models.course import Course, CourseUnit
from models.content import CourseMaterial, Transcript, Summary
from models.question import GeneratedQuestion, UserAttempt
from models.submission import AssignmentSubmission, AssignmentFeedback, FeedbackCriteriaScore

from models.base import create_db_and_tables

create_db_and_tables()