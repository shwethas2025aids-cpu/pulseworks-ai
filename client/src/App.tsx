
import { useEffect, useState } from 'react'
import { Routes, Route, useLocation, useNavigate } from 'react-router-dom'
import Auth from './pages/Auth'

import Navbar from './components/Navbar'
import Sidebar from './components/Sidebar'
import SystemBanner from './components/SystemBanner'

import Dashboard from './pages/Dashboard'
import Tasks from './pages/Tasks'
import Analytics from './pages/Analytics'
import Settings from './pages/Settings'
import Documents from './pages/Documents'

import type { Task, TaskFormData } from './types/task'

import {
  fetchTasks,
  createTask,
  updateTask,
  deleteTask,
} from './services/api'

import WorkspaceLive from './components/WorkspaceLive'


function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [openCreateForm, setOpenCreateForm] = useState(false)
  const [tasks, setTasks] = useState<Task[]>([])

  const navigate = useNavigate()
  const location = useLocation()

  // Load tasks from MongoDB when the application starts
  useEffect(() => {
    const loadTasks = async () => {
      try {
        const data = await fetchTasks()
        setTasks(data)
      } catch (error) {
        console.error('Failed to load tasks:', error)
        alert('Unable to load tasks. Please check whether the backend is running.')
      }
    }

    loadTasks()
  }, [])

  const handleCreateNew = () => {
    navigate('/tasks')
    setOpenCreateForm(true)
  }

  // Create a new task or update an existing task
  const handleSaveTask = async (task: Task) => {
    try {
      const existingTask = tasks.some(
        (item) => item.id === task.id
      )

      const { id, createdAt, ...taskData } = task

      let savedTask: Task

      if (existingTask) {
        savedTask = await updateTask(
          id,
          taskData as TaskFormData
        )

        setTasks((currentTasks) =>
          currentTasks.map((item) =>
            item.id === savedTask.id ? savedTask : item
          )
        )
      } else {
        savedTask = await createTask(taskData as TaskFormData)

        setTasks((currentTasks) => [
          savedTask,
          ...currentTasks,
        ])
      }
    } catch (error) {
      console.error('Failed to save task:', error)
      alert('Unable to save task. Please try again.')
    }
  }

  // Update task status in MongoDB
  const handleStatusChange = async (
    id: string,
    status: Task['status']
  ) => {
    try {
      const updatedTask = await updateTask(id, { status })

      setTasks((currentTasks) =>
        currentTasks.map((task) =>
          task.id === id ? updatedTask : task
        )
      )
    } catch (error) {
      console.error('Failed to update task status:', error)
      alert('Unable to update task status.')
    }
  }

  // Delete task from MongoDB
  const handleDeleteTask = async (id: string) => {
    try {
      await deleteTask(id)

      setTasks((currentTasks) =>
        currentTasks.filter((task) => task.id !== id)
      )
    } catch (error) {
      console.error('Failed to delete task:', error)
      alert('Unable to delete task.')
    }
  }

  const activeItem = location.pathname

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <div className="flex">
        <Sidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          activeItem={activeItem}
          onNavigate={navigate}
        />

        <main className="min-w-0 flex-1 px-4 py-8 md:px-8">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="mb-6 rounded-lg bg-[#101B31] px-4 py-2 text-sm text-white md:hidden"
          >
            Open Workspace Menu
          </button>

          <div className="mb-8">
            <SystemBanner />
          </div>

          <Routes>
            <Route path="/login" element={<Auth />} />
            <Route path="/register" element={<Auth />} />
            <Route
              path="/"
              element={<Dashboard onCreateNew={handleCreateNew} />}
            />
             
            <Route
              path="/tasks"
              element={
                <Tasks
                  tasks={tasks}
                  onSaveTask={handleSaveTask}
                  onStatusChange={handleStatusChange}
                  onDelete={handleDeleteTask}
                  openCreateForm={openCreateForm}
                  onCreateFormOpened={() => setOpenCreateForm(false)}
                />
              }
            />

            <Route
              path="/analytics"
              element={<Analytics tasks={tasks} />}
            />

            <Route
              path="/settings"
              element={<Settings />}
            />

            <Route
  path="/documents"
  element={<Documents />}
/>

            <Route
  path="/workspace-live"
  element={<WorkspaceLive />}
/>

            <Route
              path="*"
              element={
                <div className="rounded-2xl border bg-white p-8 text-center">
                  <h1 className="text-2xl font-bold">Page not found</h1>
                  <button
                    onClick={() => navigate('/')}
                    className="mt-4 rounded-lg bg-blue-600 px-5 py-2 text-white"
                  >
                    Back to Dashboard
                  </button>
                </div>
              }
            />
          </Routes>
        </main>
      </div>
    </div>
  )
}

export default App
