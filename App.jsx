import { useEffect, useState, useRef } from "react";
import axios from "axios";
import "./App.css";

const API = "http://localhost:5001/api/todos";

function App() {
  const [todos, setTodos] = useState([]);
  const [text, setText] = useState("");
  const [filter, setFilter] = useState("all"); // all | active | completed
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editId, setEditId] = useState(null);
  const [editText, setEditText] = useState("");
  const inputRef = useRef(null);
  const editRef = useRef(null);

  // Fetch todos from API
  const fetchTodos = async () => {
    try {
      const res = await axios.get(API);
      setTodos(res.data);
    } catch (err) {
      showError("Failed to fetch todos. Is the server running?");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTodos();
    inputRef.current?.focus();
  }, []);

  // Focus edit input when editing
  useEffect(() => {
    if (editId && editRef.current) {
      editRef.current.focus();
      editRef.current.select();
    }
  }, [editId]);

  const showError = (msg) => {
    setError(msg);
    setTimeout(() => setError(""), 3500);
  };

  // CREATE
  const addTodo = async () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    try {
      await axios.post(API, { title: trimmed });
      setText("");
      fetchTodos();
      inputRef.current?.focus();
    } catch (err) {
      showError("Failed to add todo.");
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") addTodo();
  };

  // UPDATE — toggle completed
  const toggleTodo = async (todo) => {
    try {
      await axios.put(`${API}/${todo._id}`, {
        completed: !todo.completed,
      });
      fetchTodos();
    } catch (err) {
      showError("Failed to update todo.");
    }
  };

  // UPDATE — edit title
  const startEdit = (todo) => {
    setEditId(todo._id);
    setEditText(todo.title);
  };

  const saveEdit = async () => {
    const trimmed = editText.trim();
    if (!trimmed) {
      cancelEdit();
      return;
    }
    try {
      await axios.put(`${API}/${editId}`, { title: trimmed });
      setEditId(null);
      setEditText("");
      fetchTodos();
    } catch (err) {
      showError("Failed to save changes.");
    }
  };

  const cancelEdit = () => {
    setEditId(null);
    setEditText("");
  };

  const handleEditKeyDown = (e) => {
    if (e.key === "Enter") saveEdit();
    if (e.key === "Escape") cancelEdit();
  };

  // DELETE
  const deleteTodo = async (id) => {
    try {
      await axios.delete(`${API}/${id}`);
      if (editId === id) cancelEdit();
      fetchTodos();
    } catch (err) {
      showError("Failed to delete todo.");
    }
  };

  // Computed
  const filtered = todos.filter((t) => {
    if (filter === "active") return !t.completed;
    if (filter === "completed") return t.completed;
    return true;
  });

  const totalCount = todos.length;
  const completedCount = todos.filter((t) => t.completed).length;
  const activeCount = totalCount - completedCount;

  const formatDate = (iso) => {
    const d = new Date(iso);
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <>
      {/* Header */}
      <header className="app-header">
        <div className="app-logo">✦</div>
        <h1 className="app-title">TaskFlow</h1>
        <p className="app-subtitle">Stay organized, get things done</p>
      </header>

      {/* Stats */}
      <div className="stats-bar" id="stats-bar">
        <div className="stat-card">
          <span className="stat-number primary">{totalCount}</span>
          <span className="stat-label">Total</span>
        </div>
        <div className="stat-card">
          <span className="stat-number warning">{activeCount}</span>
          <span className="stat-label">Active</span>
        </div>
        <div className="stat-card">
          <span className="stat-number accent">{completedCount}</span>
          <span className="stat-label">Done</span>
        </div>
      </div>

      {/* Input Area */}
      <div className="input-area" id="input-area">
        <div className="input-wrapper">
          <span className="icon">✏️</span>
          <input
            ref={inputRef}
            id="todo-input"
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="What needs to be done?"
            autoComplete="off"
          />
        </div>
        <button
          id="btn-add-todo"
          className="btn-add"
          onClick={addTodo}
          disabled={!text.trim()}
        >
          <span>＋</span> Add Task
        </button>
      </div>

      {/* Filters */}
      <div className="filter-tabs" id="filter-tabs">
        {["all", "active", "completed"].map((f) => (
          <button
            key={f}
            id={`filter-${f}`}
            className={`filter-tab ${filter === f ? "active" : ""}`}
            onClick={() => setFilter(f)}
          >
            {f === "all" ? `All (${totalCount})` : f === "active" ? `Active (${activeCount})` : `Done (${completedCount})`}
          </button>
        ))}
      </div>

      {/* Todo List */}
      <div className="todo-list" id="todo-list">
        {loading ? (
          <div className="loading">
            <div className="spinner" />
            <p className="loading-text">Loading your tasks…</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              {filter === "completed" ? "🏆" : filter === "active" ? "🎉" : "📋"}
            </div>
            <p className="empty-title">
              {filter === "completed"
                ? "No completed tasks yet"
                : filter === "active"
                ? "All caught up!"
                : "No tasks yet"}
            </p>
            <p className="empty-text">
              {filter === "all"
                ? "Add your first task above to get started."
                : filter === "active"
                ? "All your tasks are completed. Nice work!"
                : "Complete a task to see it here."}
            </p>
          </div>
        ) : (
          filtered.map((todo, index) => (
            <div
              key={todo._id}
              className={`todo-item ${todo.completed ? "completed" : ""}`}
              style={{ animationDelay: `${index * 0.04}s` }}
              id={`todo-${todo._id}`}
            >
              {/* Checkbox */}
              <div
                className="todo-checkbox"
                onClick={() => toggleTodo(todo)}
                role="checkbox"
                aria-checked={todo.completed}
                tabIndex={0}
              >
                <span className="check-icon">✓</span>
              </div>

              {/* Content */}
              <div className="todo-content">
                {editId === todo._id ? (
                  <input
                    ref={editRef}
                    className="edit-input"
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    onKeyDown={handleEditKeyDown}
                    onBlur={saveEdit}
                  />
                ) : (
                  <>
                    <div className="todo-text">{todo.title}</div>
                    <div className="todo-date">{formatDate(todo.createdAt)}</div>
                  </>
                )}
              </div>

              {/* Actions */}
              <div className="todo-actions">
                {editId === todo._id ? (
                  <>
                    <button
                      className="btn-action btn-save"
                      onClick={saveEdit}
                      title="Save"
                    >
                      ✓
                    </button>
                    <button
                      className="btn-action btn-cancel"
                      onClick={cancelEdit}
                      title="Cancel"
                    >
                      ✕
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      className="btn-action btn-edit"
                      onClick={() => startEdit(todo)}
                      title="Edit"
                    >
                      ✎
                    </button>
                    <button
                      className="btn-action btn-delete"
                      onClick={() => deleteTodo(todo._id)}
                      title="Delete"
                    >
                      🗑
                    </button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Error Toast */}
      <div className={`error-toast ${error ? "visible" : ""}`} role="alert">
        {error}
      </div>
    </>
  );
}

export default App;