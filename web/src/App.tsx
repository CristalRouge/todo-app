import { useState, useEffect } from 'react'
import { Plus, Check, Trash2, Filter, Moon, Sun, Calendar, AlertTriangle, X } from 'lucide-react'

interface Todo {
  id: string
  text: string
  completed: boolean
  createdAt: number  // timestamp
  dueDate: number | null  // timestamp, null for long-term tasks
}

type FilterType = 'all' | 'active' | 'completed'

// IndexedDB for SQLite-like storage
const DB_NAME = 'todo_database'
const STORE_NAME = 'todos'
const DB_VERSION = 1

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result)
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' })
        store.createIndex('createdAt', 'createdAt', { unique: false })
        store.createIndex('completed', 'completed', { unique: false })
      }
    }
  })
}

async function getAllTodos(): Promise<Todo[]> {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly')
    const store = tx.objectStore(STORE_NAME)
    const request = store.getAll()
    request.onsuccess = () => {
      const todos = request.result.sort((a, b) => b.createdAt - a.createdAt)
      resolve(todos)
    }
    request.onerror = () => reject(request.error)
  })
}

async function addTodo(todo: Todo): Promise<void> {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    const request = store.add(todo)
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
  })
}

async function updateTodo(todo: Todo): Promise<void> {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    const request = store.put(todo)
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
  })
}

async function deleteTodoById(id: string): Promise<void> {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    const request = store.delete(id)
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
  })
}

async function deleteCompletedTodos(): Promise<void> {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    const index = store.index('completed')
    const request = index.openCursor(IDBKeyRange.only(true))
    request.onsuccess = () => {
      const cursor = request.result
      if (cursor) {
        cursor.delete()
        cursor.continue()
      } else {
        resolve()
      }
    }
    request.onerror = () => reject(request.error)
  })
}

function formatDateTime(timestamp: number): string {
  const date = new Date(timestamp)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${month}-${day} ${hours}:${minutes}`
}

function formatDate(timestamp: number): string {
  const date = new Date(timestamp)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function App() {
  const [todos, setTodos] = useState<Todo[]>([])
  const [inputValue, setInputValue] = useState('')
  const [filter, setFilter] = useState<FilterType>('all')
  const [darkMode, setDarkMode] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [newTodoText, setNewTodoText] = useState('')
  const [selectedDueDate, setSelectedDueDate] = useState<number | null>(null)
  const [isLongTerm, setIsLongTerm] = useState(true)

  // Load data from IndexedDB
  useEffect(() => {
    setMounted(true)
    loadTodos()
    const savedDarkMode = localStorage.getItem('darkMode')
    if (savedDarkMode) {
      setDarkMode(JSON.parse(savedDarkMode))
    }
  }, [])

  // Save dark mode preference
  useEffect(() => {
    if (mounted) {
      localStorage.setItem('darkMode', JSON.stringify(darkMode))
      if (darkMode) {
        document.documentElement.classList.add('dark')
      } else {
        document.documentElement.classList.remove('dark')
      }
    }
  }, [darkMode, mounted])

  const loadTodos = async () => {
    try {
      const loadedTodos = await getAllTodos()
      setTodos(loadedTodos)
    } catch (error) {
      console.error('Failed to load todos:', error)
    }
  }

  const addTodoItem = async () => {
    if (newTodoText.trim() === '') return
    const newTodo: Todo = {
      id: Date.now().toString(),
      text: newTodoText.trim(),
      completed: false,
      createdAt: Date.now(),
      dueDate: isLongTerm ? null : selectedDueDate
    }
    try {
      await addTodo(newTodo)
      setTodos([newTodo, ...todos])
      setShowAddDialog(false)
      setNewTodoText('')
      setSelectedDueDate(null)
      setIsLongTerm(true)
    } catch (error) {
      console.error('Failed to add todo:', error)
    }
  }

  const toggleTodo = async (todo: Todo) => {
    const updatedTodo = { ...todo, completed: !todo.completed }
    try {
      await updateTodo(updatedTodo)
      setTodos(todos.map(t => t.id === todo.id ? updatedTodo : t))
    } catch (error) {
      console.error('Failed to toggle todo:', error)
    }
  }

  const deleteTodo = async (id: string) => {
    try {
      await deleteTodoById(id)
      setTodos(todos.filter(t => t.id !== id))
    } catch (error) {
      console.error('Failed to delete todo:', error)
    }
  }

  const clearCompleted = async () => {
    try {
      await deleteCompletedTodos()
      setTodos(todos.filter(t => !t.completed))
    } catch (error) {
      console.error('Failed to clear completed:', error)
    }
  }

  const filteredTodos = todos.filter(todo => {
    if (filter === 'active') return !todo.completed
    if (filter === 'completed') return todo.completed
    return true
  })

  const activeCount = todos.filter(t => !t.completed).length
  const completedCount = todos.filter(t => t.completed).length
  const currentTime = Date.now()

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      addTodoItem()
    }
  }

  return (
    <div className={`min-h-screen transition-colors duration-300 ${darkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50'}`}>
      <div className="max-w-lg mx-auto px-4 py-8 min-h-screen">
        {/* Header */}
        <div className={`text-center mb-6 ${mounted ? 'animate-fade-in' : 'opacity-0'}`}>
          <div className="flex items-center justify-center gap-3 mb-2">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${darkMode ? 'bg-indigo-600' : 'bg-indigo-500'}`}>
              <Calendar className="w-6 h-6 text-white" />
            </div>
            <h1 className={`text-3xl font-bold ${darkMode ? 'text-white' : 'text-gray-800'}`}>
              我的待办
            </h1>
          </div>
          <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
            {activeCount} 项待完成 · {completedCount} 项已完成
          </p>
        </div>

        {/* Add Todo Button */}
        <div className={`mb-6 ${mounted ? 'animate-slide-up' : 'opacity-0'}`} style={{ animationDelay: '100ms' }}>
          <button
            onClick={() => setShowAddDialog(true)}
            className={`w-full py-4 rounded-2xl shadow-lg flex items-center justify-center gap-2 transition-all ${
              darkMode
                ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                : 'bg-indigo-500 hover:bg-indigo-600 text-white'
            }`}
          >
            <Plus className="w-5 h-5" />
            <span className="font-medium">添加新任务</span>
          </button>
        </div>

        {/* Filter Tabs */}
        <div className={`flex gap-2 mb-6 ${mounted ? 'animate-slide-up' : 'opacity-0'}`} style={{ animationDelay: '150ms' }}>
          <button
            onClick={() => setFilter('all')}
            className={`flex-1 py-2.5 px-4 rounded-xl text-sm font-medium transition-all ${
              filter === 'all'
                ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-200'
                : darkMode
                  ? 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                  : 'bg-white text-gray-500 hover:bg-gray-50 shadow-sm'
            }`}
          >
            全部
          </button>
          <button
            onClick={() => setFilter('active')}
            className={`flex-1 py-2.5 px-4 rounded-xl text-sm font-medium transition-all ${
              filter === 'active'
                ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-200'
                : darkMode
                  ? 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                  : 'bg-white text-gray-500 hover:bg-gray-50 shadow-sm'
            }`}
          >
            待完成
          </button>
          <button
            onClick={() => setFilter('completed')}
            className={`flex-1 py-2.5 px-4 rounded-xl text-sm font-medium transition-all ${
              filter === 'completed'
                ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-200'
                : darkMode
                  ? 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                  : 'bg-white text-gray-500 hover:bg-gray-50 shadow-sm'
            }`}
          >
            已完成
          </button>
        </div>

        {/* Todo List */}
        <div className="space-y-3">
          {filteredTodos.length === 0 ? (
            <div className={`text-center py-16 ${mounted ? 'animate-slide-up' : 'opacity-0'}`} style={{ animationDelay: '200ms' }}>
              <div className={`w-20 h-20 mx-auto mb-4 rounded-full flex items-center justify-center ${darkMode ? 'bg-gray-800' : 'bg-gray-100'}`}>
                <Filter className={`w-8 h-8 ${darkMode ? 'text-gray-600' : 'text-gray-400'}`} />
              </div>
              <p className={`text-base ${darkMode ? 'text-gray-500' : 'text-gray-400'}`}>
                {filter === 'all' ? '还没有任务，添加一个吧' :
                 filter === 'active' ? '太棒了，所有任务都完成啦！' : '还没有已完成的任务'}
              </p>
            </div>
          ) : (
            filteredTodos.map((todo, index) => {
              const isOverdue = todo.dueDate !== null && todo.dueDate < currentTime && !todo.completed
              return (
                <div
                  key={todo.id}
                  className={`group relative rounded-2xl shadow-sm overflow-hidden transition-all ${
                    mounted ? 'animate-slide-up' : 'opacity-0'
                  } ${darkMode ? 'bg-gray-800' : 'bg-white'} ${
                    isOverdue ? (darkMode ? 'ring-2 ring-red-500/50' : 'ring-2 ring-red-400/50') : ''
                  }`}
                  style={{ animationDelay: `${200 + index * 50}ms` }}
                >
                  <div className={`p-4 ${isOverdue ? (darkMode ? 'bg-red-900/20' : 'bg-red-50') : ''}`}>
                    <div className="flex items-start">
                      <button
                        onClick={() => toggleTodo(todo)}
                        className={`w-6 h-6 rounded border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-all ${
                          todo.completed
                            ? 'bg-green-500 border-green-500'
                            : darkMode
                              ? 'border-gray-600 hover:border-indigo-400'
                              : 'border-gray-300 hover:border-indigo-400'
                        }`}
                      >
                        {todo.completed && <Check className="w-4 h-4 text-white" />}
                      </button>
                      <div className="ml-4 flex-1">
                        <span
                          className={`block text-base transition-all ${
                            todo.completed
                              ? darkMode
                                ? 'text-gray-500 line-through'
                                : 'text-gray-400 line-through'
                              : darkMode
                                ? 'text-white'
                                : 'text-gray-700'
                          }`}
                        >
                          {todo.text}
                        </span>
                        {/* Time info */}
                        <div className={`mt-2 flex flex-wrap gap-3 text-xs ${
                          darkMode ? 'text-gray-500' : 'text-gray-400'
                        }`}>
                          <span>添加: {formatDateTime(todo.createdAt)}</span>
                          {todo.dueDate !== null && (
                            <span className={isOverdue ? 'text-red-500 font-semibold' : ''}>
                              计划: {formatDateTime(todo.dueDate)}
                            </span>
                          )}
                        </div>
                        {/* Overdue warning */}
                        {isOverdue && (
                          <div className="mt-2 flex items-center gap-1 text-red-500 text-xs font-semibold">
                            <AlertTriangle className="w-3 h-3" />
                            <span>已过期</span>
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => deleteTodo(todo.id)}
                        className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-all opacity-0 group-hover:opacity-100 ${
                          darkMode
                            ? 'hover:bg-red-900/50 text-gray-500 hover:text-red-400'
                            : 'hover:bg-red-50 text-gray-400 hover:text-red-500'
                        }`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  {todo.completed && (
                    <div className="absolute bottom-0 left-0 h-0.5 bg-green-500 opacity-30 w-full" />
                  )}
                </div>
              )
            })
          )}
        </div>

        {/* Theme Toggle */}
        <button
          onClick={() => setDarkMode(!darkMode)}
          className={`fixed bottom-6 right-6 w-14 h-14 rounded-full shadow-lg flex items-center justify-center transition-all hover:scale-105 active:scale-95 ${
            darkMode
              ? 'bg-gray-800 text-yellow-400 hover:bg-gray-700'
              : 'bg-white text-indigo-500 hover:bg-gray-50'
          }`}
        >
          {darkMode ? <Sun className="w-6 h-6" /> : <Moon className="w-6 h-6" />}
        </button>

        {/* Clear Completed Button */}
        {completedCount > 0 && (
          <button
            onClick={clearCompleted}
            className={`fixed bottom-6 left-6 px-4 py-2 rounded-full shadow-lg text-sm font-medium transition-all hover:scale-105 active:scale-95 ${
              darkMode
                ? 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                : 'bg-white text-gray-500 hover:bg-gray-50'
            }`}
          >
            清除已完成
          </button>
        )}
      </div>

      {/* Add Todo Dialog */}
      {showAddDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className={`w-full max-w-md rounded-2xl shadow-xl overflow-hidden ${darkMode ? 'bg-gray-800' : 'bg-white'}`}>
            {/* Dialog Header */}
            <div className={`flex items-center justify-between px-6 py-4 border-b ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
              <h2 className={`text-lg font-semibold ${darkMode ? 'text-white' : 'text-gray-800'}`}>
                添加新任务
              </h2>
              <button
                onClick={() => {
                  setShowAddDialog(false)
                  setNewTodoText('')
                  setSelectedDueDate(null)
                  setIsLongTerm(true)
                }}
                className={`p-2 rounded-lg transition-colors ${darkMode ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Dialog Content */}
            <div className="p-6 space-y-4">
              <div>
                <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                  任务内容
                </label>
                <input
                  type="text"
                  value={newTodoText}
                  onChange={(e) => setNewTodoText(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="输入任务内容..."
                  autoFocus
                  className={`w-full px-4 py-3 rounded-xl border transition-colors outline-none ${
                    darkMode
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400 focus:border-indigo-500'
                      : 'bg-gray-50 border-gray-200 text-gray-800 placeholder-gray-400 focus:border-indigo-500'
                  }`}
                />
              </div>

              {/* Long-term task checkbox */}
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="longTerm"
                  checked={isLongTerm}
                  onChange={(e) => {
                    setIsLongTerm(e.target.checked)
                    if (e.target.checked) setSelectedDueDate(null)
                  }}
                  className="w-5 h-5 rounded border-gray-300 text-indigo-500 focus:ring-indigo-500"
                />
                <label htmlFor="longTerm" className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                  长期任务（无截止日期）
                </label>
              </div>

              {/* Due date picker */}
              {!isLongTerm && (
                <div>
                  <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    计划完成日期
                  </label>
                  <input
                    type="datetime-local"
                    value={selectedDueDate ? new Date(selectedDueDate).toISOString().slice(0, 16) : ''}
                    onChange={(e) => setSelectedDueDate(e.target.value ? new Date(e.target.value).getTime() : null)}
                    className={`w-full px-4 py-3 rounded-xl border transition-colors outline-none ${
                      darkMode
                        ? 'bg-gray-700 border-gray-600 text-white focus:border-indigo-500'
                        : 'bg-gray-50 border-gray-200 text-gray-800 focus:border-indigo-500'
                    }`}
                  />
                </div>
              )}
            </div>

            {/* Dialog Actions */}
            <div className={`flex gap-3 px-6 py-4 border-t ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
              <button
                onClick={() => {
                  setShowAddDialog(false)
                  setNewTodoText('')
                  setSelectedDueDate(null)
                  setIsLongTerm(true)
                }}
                className={`flex-1 py-3 rounded-xl font-medium transition-colors ${
                  darkMode
                    ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                取消
              </button>
              <button
                onClick={addTodoItem}
                disabled={!newTodoText.trim()}
                className={`flex-1 py-3 rounded-xl font-medium transition-colors ${
                  newTodoText.trim()
                    ? 'bg-indigo-500 text-white hover:bg-indigo-600'
                    : darkMode
                      ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                      : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                }`}
              >
                添加
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slide-up {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fade-in 0.5s ease-out forwards;
        }
        .animate-slide-up {
          animation: slide-up 0.5s ease-out forwards;
        }
      `}</style>
    </div>
  )
}

export default App
