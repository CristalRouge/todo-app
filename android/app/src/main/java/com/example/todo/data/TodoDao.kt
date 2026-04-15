package com.example.todo.data

import androidx.room.*
import kotlinx.coroutines.flow.Flow

/**
 * Todo 数据访问对象 (DAO)
 * 定义对 todos 表的所有数据库操作
 */
@Dao
interface TodoDao {

    // 查询所有待办事项，按创建时间倒序排列
    @Query("SELECT * FROM todos ORDER BY createdAt DESC")
    fun getAllTodos(): Flow<List<Todo>>

    // 查询未完成的待办事项
    @Query("SELECT * FROM todos WHERE isCompleted = 0 ORDER BY createdAt DESC")
    fun getActiveTodos(): Flow<List<Todo>>

    // 查询已完成的待办事项
    @Query("SELECT * FROM todos WHERE isCompleted = 1 ORDER BY createdAt DESC")
    fun getCompletedTodos(): Flow<List<Todo>>

    // 插入新的待办事项
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertTodo(todo: Todo): Long

    // 更新待办事项
    @Update
    suspend fun updateTodo(todo: Todo)

    // 删除待办事项
    @Delete
    suspend fun deleteTodo(todo: Todo)

    // 根据 ID 删除待办事项
    @Query("DELETE FROM todos WHERE id = :todoId")
    suspend fun deleteTodoById(todoId: Long)

    // 切换待办事项的完成状态
    @Query("UPDATE todos SET isCompleted = NOT isCompleted WHERE id = :todoId")
    suspend fun toggleTodoCompletion(todoId: Long)

    // 删除所有已完成的待办事项
    @Query("DELETE FROM todos WHERE isCompleted = 1")
    suspend fun deleteCompletedTodos()
}
