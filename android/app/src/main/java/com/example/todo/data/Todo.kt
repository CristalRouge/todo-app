package com.example.todo.data

import androidx.room.Entity
import androidx.room.PrimaryKey

/**
 * Todo 实体类 - 对应 SQLite 数据库中的 todos 表
 */
@Entity(tableName = "todos")
data class Todo(
    @PrimaryKey(autoGenerate = true)
    val id: Long = 0,
    val text: String,
    val isCompleted: Boolean = false,
    val createdAt: Long = System.currentTimeMillis(),
    // 计划完成时间，-1 表示未设置（长期任务）
    val dueDate: Long? = null
)
