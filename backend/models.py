from typing import Optional, List
from sqlmodel import Field, SQLModel, Relationship

class User(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    username: str = Field(index=True, unique=True)
    
    swipes: List["Swipe"] = Relationship(back_populates="user")

class Movie(SQLModel, table=True):
    imdbID: str = Field(primary_key=True)
    title: str
    poster: str
    year: str
    genre: str
    director: Optional[str] = None
    actors: Optional[str] = None
    plot: Optional[str] = None

class Swipe(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id")
    movie_id: str = Field(foreign_key="movie.imdbID")
    liked: bool
    interested: bool = Field(default=False) # Separate from liked? Or use an enum. User said "like or don't like or are or aren't interested". Let's assume boolean liked for now, or maybe a status enum.

    user: User = Relationship(back_populates="swipes")
