import { useState, useEffect } from 'react'
import axios from 'axios'
import { Plus, User as UserIcon } from 'lucide-react'

function UserLogin({ onLogin }) {
  const [users, setUsers] = useState([])
  const [newUser, setNewUser] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const API_URL = 'http://127.0.0.1:8000'

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    setLoading(true)
    try {
      console.log("Fetching users from", `${API_URL}/users/`)
      const res = await axios.get(`${API_URL}/users/`)
      console.log("Got users:", res.data)
      setUsers(res.data)
    } catch (err) {
      console.error(err)
      setError('Failed to load users. Is backend running?')
    } finally {
      setLoading(false)
    }
  }

  const handleCreateUser = async (e) => {
    e.preventDefault()
    if (!newUser.trim()) return

    setLoading(true)
    setError('')
    try {
      const res = await axios.post(`${API_URL}/users/`, { username: newUser })
      // Add to local list immediately if we want to stay on this screen? No which just login
      onLogin(res.data)
    } catch (err) {
      console.error(err)
      if (err.response && err.response.status === 500) {
          setError('User might already exist?')
      } else {
          setError('Failed to create user')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gray-50">
      <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md">
        <h1 className="text-3xl font-bold text-center mb-8 text-red-600">Who is swiping?</h1>
        
        {/* Existing Users List */}
        <div>
            <p className="text-sm font-bold text-gray-400 uppercase tracking-wide mb-3 flex justify-between items-center">
                Select Profile 
                <button onClick={fetchUsers} className="text-xs text-red-400 hover:text-red-600">Refresh</button>
            </p>
            
            {loading && users.length === 0 && <p className="text-gray-400 italic">Loading users...</p>}
            
            {!loading && users.length === 0 && (
                <p className="text-gray-400 italic mb-4">No users found. Create one below.</p>
            )}

            {users.length > 0 && (
                <div className="space-y-2 mb-8">
                    {users.map(u => (
                        <button 
                            key={u.id}
                            onClick={() => onLogin(u)}
                            className="w-full flex items-center p-4 bg-gray-50 border border-gray-100 rounded-xl hover:bg-red-50 hover:border-red-200 transition group"
                        >
                            <div className="bg-white p-2 rounded-full shadow-sm text-gray-400 group-hover:text-red-500 mr-4">
                                <UserIcon size={20} />
                            </div>
                            <span className="text-lg font-semibold text-gray-700 group-hover:text-red-700">{u.username}</span>
                        </button>
                    ))}
                </div>
            )}
        </div>

        {/* Create New User */}
        <div>
            <p className="text-sm font-bold text-gray-400 uppercase tracking-wide mb-3">Or Create New</p>
            <form onSubmit={handleCreateUser} className="flex gap-2">
                <input 
                    type="text" 
                    value={newUser}
                    onChange={(e) => setNewUser(e.target.value)}
                    placeholder="Enter your name"
                    className="flex-1 p-3 rounded-xl border border-gray-300 focus:border-red-500 focus:ring-2 focus:ring-red-200 outline-none transition"
                />
                <button 
                    type="submit" 
                    disabled={loading}
                    className="bg-red-500 text-white p-3 rounded-xl hover:bg-red-600 transition flex items-center justify-center min-w-[3rem]"
                >
                    {loading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Plus />}
                </button>
            </form>
            {error && <p className="text-red-500 mt-2 text-sm">{error}</p>}
        </div>

      </div>
    </div>
  )
}

export default UserLogin
