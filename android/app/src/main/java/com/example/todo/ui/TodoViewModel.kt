package com.example.todo.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.example.todo.data.Todo
import com.example.todo.data.TodoRepository
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch

/**
 * 筛选类型枚举
 */
enum class FilterType {
    ALL, ACTIVE, COMPLETED
}

/**
 * Todo ViewModel
 * 负责管理 UI 状态和处理用户交互
 */
class TodoViewModel(private val repository: TodoRepository) : ViewModel() {

    // 筛选状态
    private val _filter = MutableStateFlow(FilterType.ALL)
    val filter: StateFlow<FilterType> = _filter.asStateFlow()

    // 根据筛选类型获取对应的 Flow
    val todos: StateFlow<List<Todo>> = _filter.flatMapLatest { filterType ->
        when (filterType) {
            FilterType.ALL -> repository.allTodos
            FilterType.ACTIVE -> repository.activeTodos
            FilterType.COMPLETED -> repository.completedTodos
        }
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000),
        initialValue = emptyList()
    )

    // 统计数据
    val activeCount: StateFlow<Int> = repository.activeTodos
        .map { it.size }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), 0)

    val completedCount: StateFlow<Int> = repository.completedTodos
        .map { it.size }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), 0)

    // 添加新待办事项
    fun addTodo(text: String, dueDate: Long? = null) {
        if (text.isBlank()) return
        viewModelScope.launch {
            repository.insertTodo(text.trim(), dueDate)
        }
    }

    // 切换完成状态
    fun toggleCompletion(todo: Todo) {
        viewModelScope.launch {
            repository.toggleCompletion(todo.id)
        }
    }

    // 删除待办事项
    fun deleteTodo(todo: Todo) {
        viewModelScope.launch {
            repository.deleteTodo(todo)
        }
    }

    // 设置筛选类型
    fun setFilter(filterType: FilterType) {
        _filter.value = filterType
    }

    // 清除所有已完成
    fun clearCompleted() {
        viewModelScope.launch {
            repository.deleteCompleted()
        }
    }
}

/**
 * ViewModel 工厂类
 * 用于创建带参数的 ViewModel
 */
class TodoViewModelFactory(private val repository: TodoRepository) : ViewModelProvider.Factory {
    override fun <T : ViewModel> create(modelClass: Class<T>): T {
        if (modelClass.isAssignableFrom(TodoViewModel::class.java)) {
            @Suppress("UNCHECKED_CAST")
            return TodoViewModel(repository) as T
        }
        throw IllegalArgumentException("Unknown ViewModel class")
    }
}
