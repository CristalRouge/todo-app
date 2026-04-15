package com.example.todo.data

import kotlinx.coroutines.flow.Flow

/**
 * Todo 仓库类
 * 作为 ViewModel 和数据源（Room数据库）之间的中介层
 * 负责数据的缓存和同步逻辑
 */
class TodoRepository(private val todoDao: TodoDao) {

    // 所有待办事项的 Flow
    val allTodos: Flow<List<Todo>> = todoDao.getAllTodos()

    // 未完成的待办事项
    val activeTodos: Flow<List<Todo>> = todoDao.getActiveTodos()

    // 已完成的待办事项
    val completedTodos: Flow<List<Todo>> = todoDao.getCompletedTodos()

    // 添加新的待办事项
    suspend fun insertTodo(text: String, dueDate: Long? = null) {
        val todo = Todo(
            text = text,
            isCompleted = false,
            createdAt = System.currentTimeMillis(),
            dueDate = dueDate
        )
        todoDao.insertTodo(todo)
    }

    // 更新待办事项
    suspend fun updateTodo(todo: Todo) {
        todoDao.updateTodo(todo)
    }

    // 删除待办事项
    suspend fun deleteTodo(todo: Todo) {
        todoDao.deleteTodo(todo)
    }

    // 切换完成状态
    suspend fun toggleCompletion(todoId: Long) {
        todoDao.toggleTodoCompletion(todoId)
    }

    // 删除所有已完成的项目
    suspend fun deleteCompleted() {
        todoDao.deleteCompletedTodos()
    }
}
