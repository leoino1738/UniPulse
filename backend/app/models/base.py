from sqlmodel import SQLModel, Session, create_engine
from .enrollment import Enrollment
from .tutor import TutorChatMessage, TutorChatSession
from config import settings

engine = create_engine(
    settings.DATABASE_URL,
    echo=settings.DEBUG,
)


def create_db_and_tables():
    SQLModel.metadata.create_all(engine)


def get_session():
    with Session(engine) as session:
        yield session
