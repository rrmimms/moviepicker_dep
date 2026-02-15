import os
import httpx
from fastapi import FastAPI, Depends, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import Session, select, SQLModel
from dotenv import load_dotenv

# Use relative imports if running as a package, or absolute if running directly.
# For simplicity with 'uvicorn main:app', we usually assume 'backend' is the root or we run from outside.
# Let's assume we run from 'backend/' directory.
from database import create_db_and_tables, get_session
from models import User, Movie, Swipe

load_dotenv()

OMDB_API_KEY = os.getenv("OMDB_API_KEY")
TMDB_API_KEY = os.getenv("TMDB_API_KEY")

app = FastAPI()

# TMDB Genre ID Mapping
TMDB_GENRES = {
    'Action': 28,
    'Adventure': 12,
    'Animation': 16,
    'Comedy': 35,
    'Crime': 80,
    'Documentary': 99,
    'Drama': 18,
    'Family': 10751,
    'Fantasy': 14,
    'History': 36,
    'Horror': 27,
    'Music': 10402,
    'Mystery': 9648,
    'Romance': 10749,
    'Sci-Fi': 878,
    'TV Movie': 10770,
    'Thriller': 53,
    'War': 10752,
    'Western': 37
}

origins = [
    "http://localhost:5173", # Vite default
    "http://127.0.0.1:5173",
    "*" # Open for now
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def on_startup():
    create_db_and_tables()

@app.get("/")
def read_root():
    return {"message": "Welcome to Movie Picker API"}

import random
import asyncio

@app.get("/movies/search")
async def search_movies(genres: str = Query(None), page: int = 1, user_id: int = Query(None), session: Session = Depends(get_session)):
    if not TMDB_API_KEY:
        raise HTTPException(status_code=500, detail="TMDB API Key not configured")

    # 0. Get list of already swiped movie IDs for this user
    swiped_ids = set()
    if user_id:
        statement = select(Swipe.movie_id).where(Swipe.user_id == user_id)
        swiped_ids = set(session.exec(statement).all())

    # 1. Build Discovery Query
    base_url = "https://api.themoviedb.org/3/discover/movie"
    params = {
        "api_key": TMDB_API_KEY,
        "language": "en-US",
        "sort_by": "popularity.desc",
        "include_adult": "false",
        "include_video": "false",
        "page": page,
        "vote_count.gte": 100, # Filter out very obscure movies
    }

    if genres:
        # Convert genre names to TMDB IDs
        genre_list = genres.split(',')
        genre_ids = [str(TMDB_GENRES.get(g)) for g in genre_list if g in TMDB_GENRES]
        if genre_ids:
            # logic: AND (comma) or OR (pipe)? 
            # User likely wants "Action OR Comedy" not "Action AND Comedy".
            # TMDB documentation: Comma is AND, Pipe is OR.
            # Let's verify user intent. Usually "Action, Comedy" means "Show me Action movies or Comedy movies".
            params["with_genres"] = "|".join(genre_ids) 

    async with httpx.AsyncClient() as client:
        response = await client.get(base_url, params=params)
        data = response.json()
    
    if "results" not in data:
        return {"results": [], "error": data.get("status_message", "Unknown error")}
        
    tmdb_results = data.get("results", [])

    # Filter out already swiped movies
    if user_id:
        tmdb_results = [m for m in tmdb_results if str(m["id"]) not in swiped_ids]
    
    # 2. Fetch Details for Each (Credits, Runtime, etc.)
    # We need to map TMDB response to our Frontend's expected format (OMDB style)
    # Frontend expects: Title, Year, Poster, imdbID, imdbRating, imdbVotes, Plot, Director, Actors, Genre
    
    detailed_movies = []
    
    async with httpx.AsyncClient() as client:
        tasks = []
        for movie in tmdb_results:
            # Fetch details + credits
            movie_id = movie["id"]
            url = f"https://api.themoviedb.org/3/movie/{movie_id}?api_key={TMDB_API_KEY}&append_to_response=credits,release_dates"
            tasks.append(client.get(url))
            
        detail_responses = await asyncio.gather(*tasks)
        
        for res in detail_responses:
            if res.status_code == 200:
                m = res.json()
                
                # Extract Director
                directors = [crew["name"] for crew in m.get("credits", {}).get("crew", []) if crew["job"] == "Director"]
                director_str = ", ".join(directors[:2]) # Top 2
                
                # Extract Cast
                actors = [cast["name"] for cast in m.get("credits", {}).get("cast", [])]
                actors_str = ", ".join(actors[:4]) # Top 4
                
                # Extract Rating (Certification)
                rated = "N/A"
                for release in m.get("release_dates", {}).get("results", []):
                    if release["iso_3166_1"] == "US":
                        for certification in release["release_dates"]:
                            if certification["certification"]:
                                rated = certification["certification"]
                                break
                
                # Construct Response Object (Mapped to OMDB keys)
                mapped_movie = {
                    "Title": m.get("title"),
                    "Year": m.get("release_date", "")[:4] if m.get("release_date") else "",
                    "Rated": rated,
                    "Released": m.get("release_date"),
                    "Runtime": f"{m.get('runtime', 0)} min",
                    "Genre": ", ".join([g["name"] for g in m.get("genres", [])]),
                    "Director": director_str,
                    "Actors": actors_str,
                    "Plot": m.get("overview"),
                    "Poster": f"https://image.tmdb.org/t/p/w500{m.get('poster_path')}" if m.get("poster_path") else "N/A",
                    "imdbRating": str(round(m.get("vote_average", 0), 1)),
                    "imdbVotes": f"{m.get('vote_count', 0):,}",
                    "imdbID": str(m.get("id")), # Use TMDB ID as unique key
                    "Awards": "N/A" # TMDB doesn't have easy awards data
                }
                detailed_movies.append(mapped_movie)
    
    return {"results": detailed_movies}


class SwipeRequest(SQLModel):
    user_id: int
    liked: bool
    movie: dict

@app.post("/swipes/")
def create_swipe(swipe_data: SwipeRequest, session: Session = Depends(get_session)):
    # 1. Ensure Movie Exists
    m_data = swipe_data.movie
    movie_id = m_data.get("imdbID")
    
    movie = session.get(Movie, movie_id)
    if not movie:
        movie = Movie(
            imdbID=movie_id,
            title=m_data.get("Title"),
            poster=m_data.get("Poster"),
            year=m_data.get("Year"),
            genre=m_data.get("Genre"),
            director=m_data.get("Director"),
            actors=m_data.get("Actors"),
            plot=m_data.get("Plot")
        )
        session.add(movie)
        session.commit()
        session.refresh(movie)
    
    # 2. Save Swipe
    statement = select(Swipe).where(
        Swipe.user_id == swipe_data.user_id, 
        Swipe.movie_id == movie_id
    )
    existing_swipe = session.exec(statement).first()
    
    if existing_swipe:
        existing_swipe.liked = swipe_data.liked
        session.add(existing_swipe)
    else:
        new_swipe = Swipe(
            user_id=swipe_data.user_id, 
            movie_id=movie_id, 
            liked=swipe_data.liked
        )
        session.add(new_swipe)
    
    session.commit()
    return {"status": "success"}


@app.get("/users/{user_id}/swipes")
def read_user_swipes(user_id: int, session: Session = Depends(get_session)):
    # Join Swipe with Movie to return full details
    # We want to return list of movies that user swiped on, with the 'liked' status.
    
    statement = select(Swipe, Movie).where(Swipe.user_id == user_id).join(Movie)
    results = session.exec(statement).all()
    
    # Format
    swipes_data = []
    for swipe, movie in results:
        swipes_data.append({
            "movie": movie,
            "liked": swipe.liked,
            "timestamp": swipe.id # using ID as rough sort order
        })
    
    # Return most recent first
    swipes_data.sort(key=lambda x: x["timestamp"], reverse=True)
    return swipes_data

@app.post("/users/")
def create_user(user: User, session: Session = Depends(get_session)):
    session.add(user)
    session.commit()
    session.refresh(user)
    return user

@app.get("/users/")
def read_users(session: Session = Depends(get_session)):
    users = session.exec(select(User)).all()
    return users

@app.get("/matches")
def get_matches(user_ids: str = Query(...), session: Session = Depends(get_session)):
    # user_ids is comma separated string, e.g. "1,2"
    try:
        ids = [int(id) for id in user_ids.split(",")]
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid user_ids format")
        
    if len(ids) < 2:
        raise HTTPException(status_code=400, detail="Need at least 2 users to match")
    
    # Get sets of movie_ids for each user where liked=True
    user_likes = []
    for uid in ids:
        statement = select(Swipe.movie_id).where(Swipe.user_id == uid).where(Swipe.liked == True)
        liked_movies = set(session.exec(statement).all())
        user_likes.append(liked_movies)
    
    # Find intersection
    if not user_likes:
        return []
        
    common_movie_ids = set.intersection(*user_likes)
    
    if not common_movie_ids:
        return []

    # Fetch movie details
    statement = select(Movie).where(Movie.imdbID.in_(common_movie_ids))
    movies = session.exec(statement).all()
    
    return movies
