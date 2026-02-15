import { useState, useEffect } from 'react'
import axios from 'axios'
import { X, Check } from 'lucide-react'

function DebugSwipes({ user, onClose }) {
  const [swipes, setSwipes] = useState([])
  const API_URL = 'http://127.0.0.1:8000'

  useEffect(() => {
    fetchSwipes()
  }, [])

  const fetchSwipes = async () => {
    try {
      const res = await axios.get(`${API_URL}/users/${user.id}/swipes`)
      setSwipes(res.data)
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex justify-end">
      <div className="w-full max-w-md bg-white h-full shadow-2xl p-6 overflow-y-auto animate-in slide-in-from-right duration-300">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Your Swipes</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full">
            <X />
          </button>
        </div>

        <div className="space-y-4">
          {swipes.map((item, idx) => (
            <div key={idx} className="flex gap-4 p-4 border border-gray-100 rounded-xl hover:shadow-md transition bg-white">
              <img 
                src={item.movie.poster} 
                alt={item.movie.title} 
                className="w-16 h-24 object-cover rounded bg-gray-200"
              />
              <div className="flex-1">
                 <h3 className="font-bold text-gray-800 leading-tight mb-1">{item.movie.title}</h3>
                 <p className="text-xs text-gray-500 mb-2">{item.movie.year} • {item.movie.genre && item.movie.genre.split(', ')[0]}</p>
                 <div className={`inline-flex items-center gap-1 text-sm font-bold px-2 py-1 rounded-full ${item.liked ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {item.liked ? <Check size={14} /> : <X size={14} />}
                    {item.liked ? 'Liked' : 'Passed'}
                 </div>
              </div>
            </div>
          ))}
          {swipes.length === 0 && (
              <p className="text-center text-gray-400 py-10">No swipes yet. Start swiping!</p>
          )}
        </div>
      </div>
    </div>
  )
}

export default DebugSwipes