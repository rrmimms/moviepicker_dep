# Why switch to TMDB?

The user asked: *"Would it be better to switch to TMDB...?"*

**Yes, absolutely.** Here is why:

### 1. Discovery vs. Lookup
*   **OMDB** is designed for **Lookup**. You give it a title ("Batman"), it gives you details. It accepts simple searches, but it has no concept of "Popularity" or "Trending". Using it for discovery requires "tricks" like searching for random words, which results in title mismatches.
*   **TMDB** is designed for **Discovery**. It has dedicated endpoints for `GET /movie/popular`, `GET /genre/movie/list`, and `GET /discover/movie` where you can sort by popularity, release date, revenue, and filter by multiple genres nativey.

### 2. Data Quality
*   **OMDB** relies on scraping/crowdsourcing and often misses metadata for newer or obscure films.
*   **TMDB** is a community-curated database (like Wikipedia for movies) with high-quality posters, backdrops, trailers, and cast info.

### 3. Efficiency
*   with OMDB, to show 20 "Horror" movies, we might have to search for "ghost", fetch 10 movies, fetch their details individually, check if they are actually Horror (since we searched title), discard 8 of them, and repeat. Use LOTS of API calls.
*   With TMDB, we make **1 API call**: `discover/movie?with_genres=Horror&sort_by=popularity.desc`. We get 20 perfect matches instantly.

## Recommendation
Switch to TMDB. It is free and standard for this type of app.

**How to get a key:**
1.  Go to [themoviedb.org](https://www.themoviedb.org/signup) and create an account.
2.  Go to Settings -> API.
3.  Create an API Key (Developer).
4.  Paste it below.
