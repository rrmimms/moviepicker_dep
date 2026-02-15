import { useState, useEffect } from 'react'
import axios from 'axios'
import { Check, X, Info, LogOut, History, Users } from 'lucide-react'
import UserLogin from './UserLogin'
import DebugSwipes from './DebugSwipes'
import Matches from './Matches'

function App() {
  const GENRES = ['Action', 'Comedy', 'Drama', 'Fantasy', 'Horror', 'Mystery', 'Romance', 'Sci-Fi', 'Thriller', 'Western']
  
  const [user, setUser] = useState(null)
  const [showDebug, setShowDebug] = useState(false)
  const [showMatches, setShowMatches] = useState(false)
  const [selectedGenres, setSelectedGenres] = useState([])
  const [movies, setMovies] = useState([])

  const [currentIndex, setCurrentIndex] = useState(0)
  const [page, setPage] = useState(1)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showInfo, setShowInfo] = useState(false)

  // NOTE: In production, URL should be in .env
  const API_URL = 'http://127.0.0.1:8000'

  useEffect(() => {
     // Check for stored user
     const storedUser = localStorage.getItem('moviePickerUser')
     if (storedUser) {
         setUser(JSON.parse(storedUser))
     }
  }, [])

  const handleLogin = (u) => {
      setUser(u)
      localStorage.setItem('moviePickerUser', JSON.stringify(u))
  }

  const handleLogout = () => {
      setUser(null)
      localStorage.removeItem('moviePickerUser')
  }

  const fetchMovies = async (genres, pageNum, append = false) => {
    // Deleted the check for empty genres
    setLoading(true)
    if (!append) setError('')
    
    try {
      // If genres is empty array, join returns "", which is sent as ?genres= 
      const genreString = genres.join(',')
      let url = `${API_URL}/movies/search?genres=${genreString}&page=${pageNum}`
      if (user?.id) {
          url += `&user_id=${user.id}`
      }
      const res = await axios.get(url)
      if (res.data.error) {
        if (!append) {
           setError(res.data.error)
           setMovies([])
        }
      } else {
        const newMovies = res.data.results || []
        // Filter duplicates based on imdbID
        setMovies(prev => {
            if (append) {
                const currentIds = new Set(prev.map(m => m.imdbID))
                const uniqueNew = newMovies.filter(m => !currentIds.has(m.imdbID))
                return [...prev, ...uniqueNew]
            } else {
                return newMovies
            }
        })

        if (newMovies.length === 0 && !append) {
           setError('No movies found for this selection.')
        }
      }
    } catch (err) {
      console.error(err)
      if (!append) setError('Failed to fetch movies')
    } finally {
      setLoading(false)
    }
  }

  // Load popular movies on startup or when user changes
  useEffect(() => {
    fetchMovies(selectedGenres, 1) // Refresh movies when user logs in/out
  }, [user])

  const toggleGenre = (genre) => {
      let newGenres
      if (selectedGenres.includes(genre)) {
          newGenres = selectedGenres.filter(g => g !== genre)
      } else {
          newGenres = [...selectedGenres, genre]
      }
      setSelectedGenres(newGenres)
      
      // Reset and fetch
      setPage(1)
      setCurrentIndex(0)
      fetchMovies(newGenres, 1, false)
  }

  const handleSwipe = async (direction) => {
    const movie = movies[currentIndex]
    if (movie && user) {
        // Save swipe to DB
        const liked = direction === 'right'
        try {
            await axios.post(`${API_URL}/swipes/`, {
                user_id: user.id,
                liked: liked,
                movie: movie
            })
        } catch (err) {
            console.error("Failed to save swipe", err)
        }
    }
    
    const nextIndex = currentIndex + 1
    setCurrentIndex(nextIndex)
    setShowInfo(false) // Close info on swipe

    // Preload next page
    if (movies.length > 0 && nextIndex >= movies.length - 3 && !loading) {
       const nextPage = page + 1
       setPage(nextPage)
       fetchMovies(selectedGenres, nextPage, true)
    }
  }

  const currentMovie = movies[currentIndex]

  if (!user) {
      return <UserLogin onLogin={handleLogin} />
  }

  return (
    <div className="min-h-screen flex flex-col items-center p-4 bg-gray-50 text-gray-900 font-sans">
      <div className="w-full max-w-6xl flex justify-between items-center mb-6">
        <h1 className="text-4xl font-extrabold text-red-600 tracking-tight">Movie Picker</h1>
        <div className="flex items-center gap-4">
            <span className="font-semibold text-gray-700 hidden md:block">Hi, {user.username}</span>
            <button 
                onClick={() => setShowMatches(true)}
                className="p-2 text-gray-400 hover:text-red-500 bg-white rounded-full border border-gray-200 shadow-sm transition"
                title="Find Matches"
            >
                <Users size={20} />
            </button>
            <button 
                onClick={() => setShowDebug(true)}
                className="p-2 text-gray-400 hover:text-gray-900 bg-white rounded-full border border-gray-200 shadow-sm transition"
                title="View History"
            >
                <History size={20} />
            </button>
            <button onClick={handleLogout} className="text-gray-400 hover:text-red-500">
                <LogOut size={20} />
            </button>
        </div>
      </div>
      
      {showDebug && <DebugSwipes user={user} onClose={() => setShowDebug(false)} />}
      
      {showMatches && <Matches currentUser={user} onClose={() => setShowMatches(false)} />}
      
      {/* Genres */}
      <div className="w-full max-w-4xl mb-8">
        <div className="flex flex-wrap gap-2 justify-center">
          {GENRES.map(g => (
            <button 
                key={g} 
                onClick={() => toggleGenre(g)}
                className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                    selectedGenres.includes(g) 
                    ? 'bg-red-500 text-white' 
                    : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-100'
                }`}
            >
                {g}
            </button>
          ))}
        </div>
        {selectedGenres.length === 0 && (
            <p className="text-center text-gray-400 mt-2 text-xs italic">Showing random popular movies</p>
        )}
      </div>

      {error && (
        <div className="text-red-500 mb-4 font-medium">{error}</div>
      )}

      {loading && movies.length === 0 && (
         <div className="text-gray-500 animate-pulse">Loading popular movies...</div>
      )}

      {/* Main Content: Row on Desktop, Col on Mobile */}
      <div className="flex-1 w-full max-w-6xl flex flex-col md:flex-row items-center md:items-start justify-center gap-8 md:gap-12 pl-0 md:pl-8">
        
        {/* Left Column: Card + Swipe */}
        <div className="flex flex-col items-center w-full max-w-md md:w-1/3">
            {currentMovie ? (
                <div className="w-full aspect-[2/3] relative rounded-2xl shadow-2xl overflow-hidden bg-white group">
                    <img 
                    src={currentMovie.Poster !== "N/A" ? currentMovie.Poster : "https://via.placeholder.com/300x450?text=No+Poster"} 
                    alt={currentMovie.Title} 
                    className="w-full h-full object-cover"
                    />
                    
                    {/* Mobile-only Overlay (Gradient + Text) - Hidden on desktop since we have side panel */}
                    <div className="md:hidden absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex flex-col justify-end p-6 text-white">
                        <h2 className="text-2xl font-bold leading-tight">{currentMovie.Title}</h2>
                        <p className="text-gray-300">{currentMovie.Year} • {currentMovie.Rated}</p>
                        <div className="flex items-center gap-2 mt-1">
                            <span className="bg-yellow-500 text-black text-xs font-bold px-2 py-0.5 rounded">IMDb {currentMovie.imdbRating}</span>
                        </div>
                    </div>

                    {/* Mobile Info Button */}
                    <button 
                        onClick={() => setShowInfo(!showInfo)}
                        className="md:hidden absolute top-4 right-4 bg-white/20 backdrop-blur-md p-2 rounded-full text-white hover:bg-white/30 transition"
                    >
                        <Info size={24} />
                    </button>

                    {/* Mobile Info Sheet */}
                    {showInfo && (
                        <div className="md:hidden absolute inset-0 z-20 bg-black/90 text-white p-6 overflow-y-auto animate-in fade-in slide-in-from-bottom-4 duration-200">
                            <div className="flex justify-between items-start mb-4">
                                <h2 className="text-2xl font-bold w-4/5">{currentMovie.Title}</h2>
                                <button onClick={() => setShowInfo(false)}><X /></button>
                            </div>
                            <p className="italic text-gray-300 mb-4">"{currentMovie.Plot}"</p>
                            <div className="space-y-2 text-sm text-gray-400">
                                <div><span className="text-gray-500 uppercase tracking-wide">Director</span> {currentMovie.Director}</div>
                                <div><span className="text-gray-500 uppercase tracking-wide">Cast</span> {currentMovie.Actors}</div>
                            </div>
                        </div>
                    )}
                </div>
            ) : (
                <div className="text-gray-400 text-center py-20">
                    {movies.length > 0 && currentIndex >= movies.length ? "No more movies!" : ""}
                </div>
            )}

            {/* Swipe Buttons */}
            {currentMovie && (
                <div className="mt-8 flex gap-8 z-30">
                <button 
                    onClick={() => handleSwipe('left')}
                    className="bg-white p-4 rounded-full shadow-lg text-red-500 hover:bg-red-50 transition transform hover:scale-110"
                >
                    <X size={32} />
                </button>
                <button 
                    onClick={() => handleSwipe('right')}
                    className="bg-white p-4 rounded-full shadow-lg text-green-500 hover:bg-green-50 transition transform hover:scale-110"
                >
                    <Check size={32} />
                </button>
                </div>
            )}
        </div>

        {/* Right Column: Metadata (Desktop Only) */}
        {currentMovie && (
           <div className="hidden md:flex flex-col flex-1 max-w-lg bg-white p-8 rounded-2xl shadow-lg h-auto border border-gray-100">
               <h2 className="text-4xl font-bold text-gray-900 mb-2">{currentMovie.Title}</h2>
               
               <div className="flex items-center gap-3 mb-6 text-sm text-gray-600 font-medium">
                  <span className="bg-gray-100 px-2 py-1 rounded">{currentMovie.Year}</span>
                  <span className="border border-gray-300 px-2 py-1 rounded">{currentMovie.Rated}</span>
                  <span className="flex items-center gap-1 text-yellow-600 font-bold">
                     IMDb {currentMovie.imdbRating}
                     <span className="text-gray-400 font-normal">({currentMovie.imdbVotes})</span>
                  </span>
                  <span>{currentMovie.Runtime}</span>
               </div>
               
               <div className="prose prose-lg text-gray-700 mb-8 leading-relaxed">
                  <p>{currentMovie.Plot}</p>
               </div>

               <div className="grid grid-cols-1 gap-4 text-sm border-t border-gray-200 pt-6 mt-auto">
                    <div>
                        <span className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Director</span> 
                        <span className="text-lg text-gray-900">{currentMovie.Director}</span>
                    </div>
                    <div>
                        <span className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Cast</span> 
                        <span className="text-lg text-gray-900">{currentMovie.Actors}</span>
                    </div>
                    <div className="flex gap-8">
                        <div>
                            <span className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Genre</span> 
                            <span className="text-gray-800">{currentMovie.Genre}</span>
                        </div>
                    </div>
               </div>
           </div>
        )}

      </div>
    </div>
  )
}

export default App
