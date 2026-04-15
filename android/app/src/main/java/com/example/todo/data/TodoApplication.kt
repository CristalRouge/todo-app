package com.example.todo

import android.app.Application
import com.example.todo.data.TodoDatabase
import com.example.todo.data.TodoRepository

/**
 * Application 类
 * 用于初始化全局单例（如数据库）
 */
class TodoApplication : Application() {

    // 延迟初始化数据库和仓库
    val database: TodoDatabase by lazy {
        TodoDatabase.getDatabase(this)
    }

    val repository: TodoRepository by lazy {
        TodoRepository(database.todoDao())
    }
}
