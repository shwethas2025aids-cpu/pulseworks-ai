import { z } from 'zod'
import type { Task, TaskFormData } from '../types/task'

// Existing external API
const TodoSchema = z.object({
  id: z.number(),
  todo: z.string(),
  completed: z.boolean(),
  userId: z.number(),
})

const ApiResponseSchema = z.object({
  todos: z.array(TodoSchema),
  total: z.number(),
  skip: z.number(),
  limit: z.number(),
})

export type ExternalTodo = z.infer<typeof TodoSchema>

const API_URL =
  import.meta.env.VITE_API_BASE_URL || 'https://dummyjson.com'

export async function fetchExternalTodos(): Promise<ExternalTodo[]> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 10000)

  try {
    const response = await fetch(`${API_URL}/todos`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })

    if (!response.ok) {
      throw new Error(`API request failed: ${response.status}`)
    }

    const result = ApiResponseSchema.safeParse(await response.json())

    if (!result.success) {
      throw new Error('Invalid API response format')
    }

    return result.data.todos
  } finally {
    clearTimeout(timeout)
  }
}

// Backend configuration
const BACKEND_URL =
  import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'

// Authentication API
export async function logoutUser(): Promise<void> {
  const response = await fetch(`${BACKEND_URL}/api/auth/logout`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      Accept: 'application/json',
    },
  })

  if (!response.ok) {
    throw new Error('Logout failed')
  }
}


type AuthCredentials = {
  email: string
  password: string
}

type RegisterData = AuthCredentials & {
  name: string
}

async function authRequest(
  endpoint: string,
  data: AuthCredentials | RegisterData
): Promise<unknown> {
  const response = await fetch(
    `${BACKEND_URL}/api/auth/${endpoint}`,
    {
      method: 'POST',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    }
  )

  const result = await response.json()

  if (!response.ok) {
    throw new Error(result.message || 'Authentication failed')
  }

  return result
}

export async function loginUser(
  data: AuthCredentials
): Promise<unknown> {
  return authRequest('login', data)
}

export async function registerUser(
  data: RegisterData
): Promise<unknown> {
  return authRequest('register', data)
}


// Task API
const TaskSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  priority: z.enum(['Low', 'Medium', 'High']),
  status: z.enum(['Todo', 'In Progress', 'Completed']),
  dueDate: z.string(),
  assignedTo: z.string(),
  createdAt: z.string(),
})

const TasksResponseSchema = z.object({
  success: z.boolean(),
  count: z.number(),
  data: z.array(TaskSchema),
})

const TaskResponseSchema = z.object({
  success: z.boolean(),
  data: TaskSchema,
})

async function taskRequest(
  endpoint: string,
  options: RequestInit = {}
): Promise<unknown> {
  const response = await fetch(`${BACKEND_URL}/api/tasks${endpoint}`, {
  credentials: 'include',
  ...options,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })

  const result: unknown = await response.json()

  if (!response.ok) {
    const message =
      typeof result === 'object' &&
      result !== null &&
      'message' in result &&
      typeof result.message === 'string'
        ? result.message
        : `Request failed: ${response.status}`

    throw new Error(message)
  }

  return result
}

export async function fetchTasks(): Promise<Task[]> {
  const result = TasksResponseSchema.parse(
    await taskRequest('')
  )

  return result.data
}

export async function createTask(
  data: TaskFormData
): Promise<Task> {
  const result = TaskResponseSchema.parse(
    await taskRequest('', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  )

  return result.data
}

export async function updateTask(
  id: string,
  data: Partial<TaskFormData>
): Promise<Task> {
  const result = TaskResponseSchema.parse(
    await taskRequest(`/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  )

  return result.data
}

export async function deleteTask(id: string): Promise<void> {
  await taskRequest(`/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

// Existing backend health check
const BackendHealthSchema = z.object({
  success: z.boolean(),
  message: z.string(),
})

export type BackendHealth = z.infer<typeof BackendHealthSchema>

export async function fetchBackendHealth(): Promise<BackendHealth> {
  const response = await fetch(`${BACKEND_URL}/`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  })

  if (!response.ok) {
    throw new Error(`Backend request failed: ${response.status}`)
  }

  return BackendHealthSchema.parse(await response.json())
}
export async function summarizeTaskWithAI(
  title: string,
  description: string
): Promise<string> {
  const response = await fetch(`${BACKEND_URL}/api/ai/summarize`, {
    method: "POST",
    credentials: "include",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ title, description }),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "AI summarization failed");
  }

  return result.summary;
}

// Document Q&A API
export async function uploadDocument(file: File) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${BACKEND_URL}/api/documents/upload`, {
    method: "POST",
    credentials: "include",
    body: formData,
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Document upload failed");
  }

  return result;
}

export async function askDocumentQuestion(
  question: string,
  documentId: string
) {
  const response = await fetch(`${BACKEND_URL}/api/documents/ask`, {
    method: "POST",
    credentials: "include",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ question, documentId }),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Failed to answer question");
  }

  return result;
}
