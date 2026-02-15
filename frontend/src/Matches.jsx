import { useState, useEffect } from 'react'
import axios from 'axios'
import { X, UserPlus, Film, Users } from 'lucide-react'

function Matches({ currentUser, onClose }) {
    const [users, setUsers] = useState([])
    const [selectedUsers, setSelectedUsers] = useState([currentUser.id])
    const [matches, setMatches] = useState([])
    const [loading, setLoading] = useState(false)

    const API_URL = 'http://127.0.0.1:8000'

    useEffect(() => {
        const fetchUsers = async () => {
            try {
                const res = await axios.get(`${API_URL}/users/`)
                // Filter out current user from the list to display (since they are always selected implicitly)
                setUsers(res.data.filter(u => u.id !== currentUser.id))
            } catch (err) {
                console.error("Failed to fetch users", err)
            }
        }
        fetchUsers()
    }, [currentUser])

    const toggleUser = (userId) => {
        let newSelection
        if (selectedUsers.includes(userId)) {
            newSelection = selectedUsers.filter(id => id !== userId)
        } else {
            newSelection = [...selectedUsers, userId]
        }
        setSelectedUsers(newSelection)
    }

    const findMatches = async () => {
        if (selectedUsers.length < 2) return
        
        setLoading(true)
        try {
            const ids = selectedUsers.join(',')
            const res = await axios.get(`${API_URL}/matches?user_ids=${ids}`)
            setMatches(res.data)
        } catch (err) {
            console.error("Failed to fetch matches", err)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-end">
            <div className="bg-white w-full max-w-md h-full shadow-2xl overflow-y-auto p-6 flex flex-col">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                        <Users className="text-red-500" />
                        Match Friends
                    </h2>
                    <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full">
                        <X size={24} />
                    </button>
                </div>

                {/* Match Selection */}
                <div className="mb-8">
                    <p className="text-sm uppercase tracking-wide font-bold text-gray-400 mb-3">Include in match:</p>
                    <div className="flex flex-wrap gap-2">
                        {/* Current User (Always selected/visible) */}
                        <div className="bg-red-100 text-red-800 px-3 py-1 rounded-full font-medium border border-red-200 flex items-center gap-1">
                            {currentUser.username}
                        </div>
                        
                        {users.map(u => {
                            const isSelected = selectedUsers.includes(u.id)
                            return (
                                <button
                                    key={u.id}
                                    onClick={() => toggleUser(u.id)}
                                    className={`px-3 py-1 rounded-full font-medium border transition flex items-center gap-1 ${
                                        isSelected 
                                        ? 'bg-red-50 overflow-hidden border-red-500 text-red-700' 
                                        : 'bg-white border-gray-300 text-gray-600 hover:border-gray-400'
                                    }`}
                                >
                                    {isSelected && <UserPlus size={14} />}
                                    {u.username}
                                </button>
                            )
                        })}
                    </div>
                    
                    <button 
                        onClick={findMatches}
                        disabled={selectedUsers.length < 2 || loading}
                        className={`w-full mt-4 py-3 rounded-xl font-bold shadow-sm transition ${
                            selectedUsers.length < 2 
                            ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                            : 'bg-red-500 text-white hover:bg-red-600'
                        }`}
                    >
                        {loading ? 'Searching...' : 'Find Matches'}
                    </button>
                </div>

                {/* Results */}
                {matches.length > 0 ? (
                    <div className="flex-1">
                         <p className="text-sm uppercase tracking-wide font-bold text-gray-400 mb-3">
                             {matches.length} Matches Found
                         </p>
                         <div className="space-y-4">
                             {matches.map(movie => (
                                 <div key={movie.imdbID} className="flex gap-4 p-3 rounded-xl border border-gray-100 hover:shadow-md transition">
                                     <img src={movie.poster} alt={movie.title} className="w-16 h-24 object-cover rounded-lg bg-gray-200" />
                                     <div>
                                         <h3 className="font-bold text-gray-900 leading-tight">{movie.title}</h3>
                                         <span className="text-xs text-gray-500">{movie.year} • {movie.genre}</span>
                                         <div className="mt-2 text-sm text-yellow-600 font-semibold">
                                             IMDb {movie.imdbRating}
                                         </div>
                                     </div>
                                 </div>
                             ))}
                         </div>
                    </div>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
                        {selectedUsers.length > 1 && !loading && <p>No common likes yet!</p>}
                        {selectedUsers.length < 2 && <Film size={48} className="opacity-20 mb-2" />}
                    </div>
                )}
            </div>
        </div>
    )
}

export default Matches
