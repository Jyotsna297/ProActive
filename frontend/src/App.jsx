import { useState, useEffect } from "react";

import {
  LayoutDashboard, CheckSquare, CalendarDays, BarChart3,
  Settings, Bell, Plus, Clock, CircleCheck, Circle,
  Zap, Trash2, X, Target, Search, CalendarClock, Menu,
  Pencil, AlertTriangle, TrendingUp, LogOut, User,
  Mail, Lock, Save
} from "lucide-react";

import Auth from "./auth.jsx";
import API from "./api/api";

const navigation = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "My Tasks", icon: CheckSquare },
  { name: "Calendar", icon: CalendarDays },
  { name: "Analytics", icon: BarChart3 }
];

function formatTask(task) {
  return {
    id: task._id,
    title: task.title,
    description: task.description || "",
    category: task.category || "General",
    deadline: task.deadline
      ? new Date(task.deadline).toISOString().slice(0, 10)
      : "",
    priority: task.priority || "Medium",
    done: task.completed
  };
}

function Dashboard({ user, onLogout }) {

  const [tasks, setTasks] = useState([]);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [apiError, setApiError] = useState("");

  const [page, setPage] = useState("Dashboard");
  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  const [settingsMode, setSettingsMode] = useState("");

  const [profileForm, setProfileForm] = useState({
    name: user?.name || "",
    email: user?.email || ""
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: ""
  });

  const [deletePassword, setDeletePassword] = useState("");

  const [settingsMessage, setSettingsMessage] = useState("");
  const [settingsError, setSettingsError] = useState("");

  const [settingsLoading, setSettingsLoading] = useState(false);

  const emptyForm = {
    title: "",
    description: "",
    category: "Personal",
    deadline: "",
    priority: "Medium"
  };

  const [form, setForm] = useState(emptyForm);

  // LOAD TASKS FROM MONGODB

  useEffect(() => {
    const fetchTasks = async () => {
      try {
        const response = await API.get("/tasks");

        setTasks(response.data.map(formatTask));
      } catch (error) {
        setApiError(
          error.response?.data?.message ||
          "Unable to load tasks."
        );
      } finally {
        setTasksLoading(false);
      }
    };

    fetchTasks();
  }, []);

  // TASK STATISTICS

  const total = tasks.length;

  const completed = tasks.filter(t => t.done).length;

  const pending = total - completed;

  const progress = total
    ? Math.round(completed / total * 100)
    : 0;

  const today = new Date();

  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
  ].join("-");

  const overdue = tasks.filter(t =>
    !t.done && t.deadline && t.deadline < todayString
  );

  const todayLabel = today.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric"
  });

  const filteredTasks = tasks.filter(t => {

    const matchesSearch = t.title
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesFilter =
      filter === "All" ||
      (filter === "Completed" && t.done) ||
      (filter === "Pending" && !t.done);

    return matchesSearch && matchesFilter;
  });

  // ADD TASK

  function openAddForm() {
    setEditingTask(null);
    setForm(emptyForm);
    setApiError("");
    setShowForm(true);
  }

  // EDIT TASK

  function openEditForm(task) {
    setEditingTask(task.id);

    setForm({
      title: task.title,
      description: task.description,
      category: task.category,
      deadline: task.deadline,
      priority: task.priority
    });

    setApiError("");
    setShowForm(true);
  }

  // SAVE TASK TO MONGODB

  async function saveTask(e) {
    e.preventDefault();

    if (!form.title.trim()) return;

    try {
      const existingTask = tasks.find(
        t => t.id === editingTask
      );

      const payload = {
        ...form,
        completed: existingTask
          ? existingTask.done
          : false
      };

      if (editingTask) {

        const response = await API.put(
          `/tasks/${editingTask}`,
          payload
        );

        setTasks(prev => prev.map(t =>
          t.id === editingTask
            ? formatTask(response.data)
            : t
        ));

      } else {

        const response = await API.post(
          "/tasks",
          payload
        );

        setTasks(prev => [
          formatTask(response.data),
          ...prev
        ]);
      }

      setForm(emptyForm);
      setShowForm(false);
      setEditingTask(null);
      setApiError("");

    } catch (error) {
      setApiError(
        error.response?.data?.message ||
        "Unable to save task."
      );
    }
  }

  // COMPLETE TASK

  async function toggleTask(id) {
    const task = tasks.find(t => t.id === id);

    if (!task) return;

    try {
      const response = await API.put(
        `/tasks/${id}`,
        {
          completed: !task.done
        }
      );

      setTasks(prev => prev.map(t =>
        t.id === id
          ? { ...t, done: response.data.completed }
          : t
      ));

      setApiError("");

    } catch (error) {
      setApiError("Unable to update task.");
    }
  }

  // DELETE TASK

  async function deleteTask(id) {

    if (!window.confirm("Delete this task?")) return;

    try {
      await API.delete(`/tasks/${id}`);

      setTasks(prev => prev.filter(t => t.id !== id));

      setApiError("");

    } catch (error) {
      setApiError("Unable to delete task.");
    }
  }

  // NAVIGATION

  function navigate(name) {
    setPage(name);
    setSidebarOpen(false);
    setSearch("");
    setFilter("All");
    setShowNotifications(false);
    setShowProfile(false);
    setSettingsMode("");
  }

  // UPDATE PROFILE

  async function updateProfile(e) {
    e.preventDefault();

    setSettingsLoading(true);
    setSettingsError("");
    setSettingsMessage("");

    try {
      const response = await API.put(
        "/auth/profile",
        profileForm
      );

      const updatedUser = response.data.user || response.data;

      if (updatedUser.token) {
        localStorage.setItem(
          "proactive_token",
          updatedUser.token
        );
      }

      window.location.reload();

    } catch (error) {
      setSettingsError(
        error.response?.data?.message ||
        "Unable to update profile."
      );
    } finally {
      setSettingsLoading(false);
    }
  }

  // CHANGE PASSWORD

  async function changePassword(e) {
    e.preventDefault();

    setSettingsLoading(true);
    setSettingsError("");
    setSettingsMessage("");

    try {
      await API.put(
        "/auth/change-password",
        passwordForm
      );

      setPasswordForm({
        currentPassword: "",
        newPassword: ""
      });

      setSettingsMessage("Password changed successfully!");

    } catch (error) {
      setSettingsError(
        error.response?.data?.message ||
        "Unable to change password."
      );
    } finally {
      setSettingsLoading(false);
    }
  }

  // DELETE ACCOUNT

  async function deleteAccount(e) {
    e.preventDefault();

    if (!window.confirm(
      "Are you sure? Your account and all your tasks will be permanently deleted."
    )) return;

    setSettingsLoading(true);
    setSettingsError("");

    try {
      await API.delete("/auth/delete-account", {
        data: {
          password: deletePassword
        }
      });

      onLogout();

    } catch (error) {
      setSettingsError(
        error.response?.data?.message ||
        "Unable to delete account."
      );
    } finally {
      setSettingsLoading(false);
    }
  }

  const userInitial =
    user?.name?.charAt(0).toUpperCase() || "U";

  return (

    <div className="app-layout">

      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR */}

      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>

        <div className="brand">
          <div className="brand-icon">
            <Zap size={23} fill="currentColor" />
          </div>

          <span>
            Pro<span className="brand-light">Active</span>
          </span>
        </div>

        <p className="nav-heading">WORKSPACE</p>

        <nav className="nav-menu">

          {navigation.map(item => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                onClick={() => navigate(item.name)}
                className={`nav-item ${
                  page === item.name ? "nav-active" : ""
                }`}
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </button>
            );
          })}

        </nav>

        <div className="sidebar-bottom">

          <button
            onClick={() => navigate("Settings")}
            className={`nav-item ${
              page === "Settings" ? "nav-active" : ""
            }`}
          >
            <Settings size={19} />
            <span>Settings</span>
          </button>

          <button
            className="sidebar-profile"
            onClick={() => navigate("Settings")}
            style={{
              width: "100%",
              border: 0,
              textAlign: "left",
              cursor: "pointer",
              color: "inherit",
              font: "inherit"
            }}
          >

            <div className="avatar">
              {userInitial}
            </div>

            <div>
              <strong>{user?.name || "My Workspace"}</strong>
              <span>{user?.email || "Personal Account"}</span>
            </div>

          </button>

          <p className="sidebar-footer">
            PROACTIVE © 2026
          </p>

        </div>

      </aside>

      {/* MAIN CONTENT */}

      <main className="main-area">

        <div className="content-wrapper">

          <header className="top-header">

            <button
              className="mobile-menu"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={22} />
            </button>

            <div>

              <p className="date-text">
                {todayLabel}
              </p>

              <h1 className="page-title">
                {page === "Dashboard"
                  ? `Welcome back, ${user?.name || "there"}! 👋`
                  : page}
              </h1>

              <p className="subtitle">
                {page === "Dashboard"
                  ? "Make every moment count. Let's get things done."
                  : "Stay organized. Stay focused. Stay ProActive."}
              </p>

            </div>

            <div
              className="header-actions"
              style={{ position: "relative" }}
            >

              {/* NOTIFICATIONS */}

              <button
                className="notification-icon"
                title="Notifications"
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  setShowProfile(false);
                }}
              >
                <Bell size={20} />

                {overdue.length > 0 && (
                  <span className="notification-dot" />
                )}
              </button>

              {/* PROFILE */}

              <button
                className="avatar"
                title="My Profile"
                onClick={() => {
                  setShowProfile(!showProfile);
                  setShowNotifications(false);
                }}
              >
                {userInitial}
              </button>

              {/* NOTIFICATION PANEL */}

              {showNotifications && (

                <div style={popupStyle}>

                  <div style={popupHeaderStyle}>
                    <strong>Notifications</strong>

                    <button
                      onClick={() => setShowNotifications(false)}
                      style={closeStyle}
                    >
                      <X size={18} />
                    </button>
                  </div>

                  {overdue.length > 0 ? (
                    <p style={{ color: "#fb923c" }}>
                      ⚠ You have {overdue.length} overdue tasks!
                    </p>
                  ) : (
                    <p style={{ color: "#aebbd0", fontSize: "13px" }}>
                      No overdue tasks. You're doing great!
                    </p>
                  )}

                  {tasks.filter(t => !t.done).map(task => (
                    <div
                      key={task.id}
                      style={{
                        padding: "11px 0",
                        borderTop: "1px solid #293951",
                        fontSize: "13px"
                      }}
                    >
                      <strong>{task.title}</strong>

                      <p style={{ color: "#aebbd0" }}>
                        {task.deadline
                          ? `Deadline: ${task.deadline}`
                          : "No deadline"}
                      </p>

                    </div>
                  ))}

                  <button
                    onClick={() => navigate("My Tasks")}
                    style={blueButtonStyle}
                  >
                    View All Tasks
                  </button>

                </div>
              )}

              {/* PROFILE MENU */}

              {showProfile && (

                <div style={profilePopupStyle}>

                  <div style={{
                    display: "flex",
                    gap: "10px",
                    alignItems: "center",
                    marginBottom: "15px"
                  }}>

                    <div className="avatar">
                      {userInitial}
                    </div>

                    <div>
                      <strong>{user?.name}</strong>

                      <p style={{
                        color: "#94a3b8",
                        fontSize: "12px"
                      }}>
                        {user?.email}
                      </p>
                    </div>

                  </div>

                  <button
                    onClick={() => navigate("Settings")}
                    style={blueButtonStyle}
                  >
                    <Settings size={15} />
                    Account Settings
                  </button>

                  <button
                    onClick={onLogout}
                    style={{
                      ...blueButtonStyle,
                      marginTop: "8px",
                      background: "#451d2a",
                      color: "#fca5a5"
                    }}
                  >
                    <LogOut size={15} />
                    Logout
                  </button>

                </div>
              )}

            </div>

          </header>

          {apiError && (
            <div className="warning-banner">
              <AlertTriangle size={18} />
              {apiError}
              <button
                onClick={() => setApiError("")}
                style={closeStyle}
              >
                <X size={16} />
              </button>
            </div>
          )}

          {/* LOADING */}

          {tasksLoading && (
            <div className="panel">
              Loading your tasks...
            </div>
          )}

          {/* DASHBOARD */}

          {!tasksLoading && page === "Dashboard" && (
            <>

              <div className="welcome-banner">

                <div>
                  <span className="banner-label">
                    YOUR PRODUCTIVITY SPACE
                  </span>

                  <h2>Plan smarter. Achieve more.</h2>

                  <p>
                    Every completed task takes you one step closer to your goals.
                  </p>

                  <button
                    onClick={openAddForm}
                    className="banner-button"
                  >
                    <Plus size={17} />
                    Create a task
                  </button>
                </div>

                <div className="banner-decoration">
                  <Target size={100} strokeWidth={1} />
                </div>

              </div>

              <section className="stats-grid">

                <StatCard
                  icon={<CheckSquare />}
                  label="Total Tasks"
                  value={total}
                  color="blue"
                />

                <StatCard
                  icon={<CircleCheck />}
                  label="Completed"
                  value={completed}
                  color="green"
                />

                <StatCard
                  icon={<Clock />}
                  label="Pending"
                  value={pending}
                  color="orange"
                />

                <StatCard
                  icon={<AlertTriangle />}
                  label="Overdue"
                  value={overdue.length}
                  color="red"
                />

              </section>

              {overdue.length > 0 && (
                <div className="warning-banner">
                  <AlertTriangle size={20} />
                  You have {overdue.length} overdue task(s).
                  Let's get them completed!
                </div>
              )}

              <div className="dashboard-grid">

                <section className="panel">

                  <div className="panel-header">

                    <div>
                      <h2>Today's Focus</h2>
                      <p>Your tasks, your progress, your success.</p>
                    </div>

                    <button
                      className="primary-button"
                      onClick={openAddForm}
                    >
                      <Plus size={18} />
                      Add Task
                    </button>

                  </div>

                  <TaskList
                    tasks={tasks}
                    onToggle={toggleTask}
                    onDelete={deleteTask}
                    onEdit={openEditForm}
                  />

                  <button
                    className="text-button"
                    onClick={() => navigate("My Tasks")}
                  >
                    Explore all tasks →
                  </button>

                </section>

                <section className="panel progress-panel">

                  <h2>Daily Progress</h2>

                  <p className="panel-description">
                    Your current completion rate
                  </p>

                  <div
                    className="progress-circle"
                    style={{
                      background: `conic-gradient(#3b82f6 ${progress}%, #25324b ${progress}% 100%)`
                    }}
                  >
                    <div className="progress-inner">
                      <strong>{progress}%</strong>
                      <span>Completed</span>
                    </div>
                  </div>

                  <div className="motivation-box">

                    <Target size={23} />

                    <h3>
                      {progress === 100 && total > 0
                        ? "Outstanding work!"
                        : "Keep pushing!"}
                    </h3>

                    <p>
                      {completed} of {total} tasks completed.
                      Small steps create big results.
                    </p>

                  </div>

                </section>

              </div>

            </>
          )}

          {/* MY TASKS */}

          {!tasksLoading && page === "My Tasks" && (

            <section className="panel">

              <div className="panel-header">

                <div>
                  <h2>All Tasks</h2>
                  <p>Everything you need to accomplish.</p>
                </div>

                <button
                  className="primary-button"
                  onClick={openAddForm}
                >
                  <Plus size={18} />
                  Add Task
                </button>

              </div>

              <TaskFilters
                search={search}
                setSearch={setSearch}
                filter={filter}
                setFilter={setFilter}
              />

              <TaskList
                tasks={filteredTasks}
                onToggle={toggleTask}
                onDelete={deleteTask}
                onEdit={openEditForm}
              />

            </section>
          )}

          {/* CALENDAR */}

          {!tasksLoading && page === "Calendar" && (

            <section className="panel">

              <div className="panel-header">

                <div>
                  <h2>Upcoming Deadlines</h2>
                  <p>Never lose track of an important deadline.</p>
                </div>

                <button
                  className="primary-button"
                  onClick={openAddForm}
                >
                  <Plus size={18} />
                  Add Task
                </button>

              </div>

              <div className="calendar-list">

                {tasks
                  .filter(t => t.deadline)
                  .sort((a, b) => a.deadline.localeCompare(b.deadline))
                  .map(task => (

                    <div className="calendar-item" key={task.id}>

                      <div className="calendar-date">
                        <CalendarDays size={21} />

                        {new Date(
                          task.deadline + "T00:00:00"
                        ).toLocaleDateString()}
                      </div>

                      <div className="calendar-task">
                        <strong>{task.title}</strong>
                        <span>{task.category}</span>
                      </div>

                      <span className={`priority ${task.priority.toLowerCase()}`}>
                        {task.priority}
                      </span>

                    </div>

                  ))}

                {!tasks.some(t => t.deadline) && (
                  <EmptyState message="No deadlines scheduled. Add a task with a deadline." />
                )}

              </div>

            </section>
          )}

          {/* ANALYTICS */}

          {!tasksLoading && page === "Analytics" && (

            <>

              <section className="stats-grid">

                <StatCard
                  icon={<CheckSquare />}
                  label="Total Tasks"
                  value={total}
                  color="blue"
                />

                <StatCard
                  icon={<CircleCheck />}
                  label="Completed"
                  value={completed}
                  color="green"
                />

                <StatCard
                  icon={<Clock />}
                  label="Pending"
                  value={pending}
                  color="orange"
                />

                <StatCard
                  icon={<TrendingUp />}
                  label="Completion Rate"
                  value={`${progress}%`}
                  color="purple"
                />

              </section>

              <section className="panel analytics-panel">

                <h2>Productivity Overview</h2>

                <p className="panel-description">
                  Your current task performance.
                </p>

                <AnalyticsBar
                  label="Completed Tasks"
                  value={completed}
                  percentage={progress}
                  color="blue"
                />

                <AnalyticsBar
                  label="Pending Tasks"
                  value={pending}
                  percentage={total ? pending / total * 100 : 0}
                  color="orange"
                />

                <div className="analytics-summary">

                  <div>
                    <span>High Priority Tasks</span>

                    <strong>
                      {tasks.filter(t =>
                        t.priority === "High" && !t.done
                      ).length}
                    </strong>
                  </div>

                  <div>
                    <span>Overdue Tasks</span>
                    <strong>{overdue.length}</strong>
                  </div>

                </div>

              </section>

            </>
          )}

          {/* SETTINGS */}

          {page === "Settings" && (

            <section className="panel settings-panel">

              <h2>Account Settings</h2>

              <p className="panel-description">
                Manage your ProActive account.
              </p>

              {settingsMessage && (
                <div className="success-message">
                  {settingsMessage}
                </div>
              )}

              {settingsError && (
                <div className="warning-banner">
                  {settingsError}
                </div>
              )}

              <div className="setting-row">

                <div>
                  <strong>Profile</strong>
                  <p>{user?.name}</p>
                </div>

                <span className="setting-tag">
                  {user?.email}
                </span>

              </div>

              <div className="setting-row">

                <div>
                  <strong>Total Tasks</strong>
                  <p>Your tasks stored in MongoDB.</p>
                </div>

                <strong>{total}</strong>

              </div>

              <div style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "12px",
                marginTop: "24px"
              }}>

                <button
                  className="primary-button"
                  onClick={() => {
                    setSettingsMode("profile");
                    setSettingsError("");
                    setSettingsMessage("");
                  }}
                >
                  <User size={17} />
                  Edit Profile
                </button>

                <button
                  className="primary-button"
                  onClick={() => {
                    setSettingsMode("password");
                    setSettingsError("");
                    setSettingsMessage("");
                  }}
                >
                  <Lock size={17} />
                  Change Password
                </button>

                <button
                  className="danger-button"
                  onClick={() => {
                    setSettingsMode("delete");
                    setSettingsError("");
                    setSettingsMessage("");
                  }}
                >
                  <Trash2 size={17} />
                  Delete Account
                </button>

              </div>

              {settingsMode === "profile" && (

                <form
                  onSubmit={updateProfile}
                  className="task-form"
                  style={{ marginTop: "25px" }}
                >

                  <h3>Edit Profile</h3>

                  <label>
                    Full Name

                    <input
                      required
                      value={profileForm.name}
                      onChange={e => setProfileForm({
                        ...profileForm,
                        name: e.target.value
                      })}
                    />
                  </label>

                  <label>
                    Email Address

                    <input
                      type="email"
                      required
                      value={profileForm.email}
                      onChange={e => setProfileForm({
                        ...profileForm,
                        email: e.target.value
                      })}
                    />
                  </label>

                  <button
                    className="primary-button"
                    disabled={settingsLoading}
                  >
                    <Save size={16} />
                    {settingsLoading ? "Saving..." : "Save Profile"}
                  </button>

                </form>
              )}

              {settingsMode === "password" && (

                <form
                  onSubmit={changePassword}
                  className="task-form"
                  style={{ marginTop: "25px" }}
                >

                  <h3>Change Password</h3>

                  <label>
                    Current Password

                    <input
                      type="password"
                      required
                      value={passwordForm.currentPassword}
                      onChange={e => setPasswordForm({
                        ...passwordForm,
                        currentPassword: e.target.value
                      })}
                    />
                  </label>

                  <label>
                    New Password

                    <input
                      type="password"
                      required
                      minLength={8}
                      value={passwordForm.newPassword}
                      onChange={e => setPasswordForm({
                        ...passwordForm,
                        newPassword: e.target.value
                      })}
                    />
                  </label>

                  <button
                    className="primary-button"
                    disabled={settingsLoading}
                  >
                    {settingsLoading ? "Updating..." : "Update Password"}
                  </button>

                </form>
              )}

              {settingsMode === "delete" && (

                <form
                  onSubmit={deleteAccount}
                  className="task-form"
                  style={{ marginTop: "25px" }}
                >

                  <h3>Delete Account</h3>

                  <p>
                    This permanently deletes your account and all associated tasks.
                  </p>

                  <label>
                    Confirm Your Password

                    <input
                      type="password"
                      required
                      value={deletePassword}
                      onChange={e => setDeletePassword(e.target.value)}
                    />
                  </label>

                  <button
                    className="danger-button"
                    disabled={settingsLoading}
                  >
                    {settingsLoading ? "Deleting..." : "Permanently Delete Account"}
                  </button>

                </form>
              )}

              <div style={{ marginTop: "30px" }}>

                <button
                  className="danger-button"
                  onClick={onLogout}
                >
                  <LogOut size={17} />
                  Logout
                </button>

              </div>

            </section>
          )}

        </div>

      </main>

      {/* TASK MODAL */}

      {showForm && (

        <div
          className="modal-overlay"
          onClick={() => setShowForm(false)}
        >

          <div
            className="modal"
            onClick={e => e.stopPropagation()}
          >

            <div className="modal-header">

              <div>
                <h2>
                  {editingTask ? "Edit Task" : "Create New Task"}
                </h2>

                <p>
                  Give your next goal a name and a deadline.
                </p>
              </div>

              <button
                className="close-button"
                onClick={() => setShowForm(false)}
              >
                <X />
              </button>

            </div>

            <form onSubmit={saveTask} className="task-form">

              <label>
                Task Title *

                <input
                  required
                  value={form.title}
                  placeholder="What needs to be done?"
                  onChange={e => setForm({
                    ...form,
                    title: e.target.value
                  })}
                />
              </label>

              <label>
                Description

                <textarea
                  value={form.description}
                  placeholder="Add some details..."
                  onChange={e => setForm({
                    ...form,
                    description: e.target.value
                  })}
                />
              </label>

              <label>
                Category

                <select
                  value={form.category}
                  onChange={e => setForm({
                    ...form,
                    category: e.target.value
                  })}
                >
                  <option>Personal</option>
                  <option>Learning</option>
                  <option>Project</option>
                  <option>Work</option>
                  <option>Other</option>
                </select>
              </label>

              <label>
                Deadline

                <input
                  type="date"
                  value={form.deadline}
                  onChange={e => setForm({
                    ...form,
                    deadline: e.target.value
                  })}
                />
              </label>

              <label>
                Priority

                <select
                  value={form.priority}
                  onChange={e => setForm({
                    ...form,
                    priority: e.target.value
                  })}
                >
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                </select>
              </label>

              <button
                className="primary-button submit-button"
                type="submit"
              >
                {editingTask ? "Save Changes" : "Create Task"}
              </button>

            </form>

          </div>

        </div>
      )}

    </div>
  );
}

/* TASK LIST */

function TaskList({ tasks, onToggle, onDelete, onEdit }) {

  if (!tasks.length) {
    return (
      <EmptyState message="No tasks found. Add your first task!" />
    );
  }

  return (

    <div className="task-list">

      {tasks.map(task => (

        <div className="task-item" key={task.id}>

          <button
            className="complete-button"
            onClick={() => onToggle(task.id)}
          >
            {task.done
              ? <CircleCheck className="completed-icon" size={23} />
              : <Circle className="pending-icon" size={23} />}
          </button>

          <div className="task-details">

            <h3 className={task.done ? "task-done" : ""}>
              {task.title}
            </h3>

            <p>{task.description || task.category}</p>

            <span>
              <CalendarClock size={13} />

              {task.deadline
                ? new Date(
                    task.deadline + "T00:00:00"
                  ).toLocaleDateString()
                : "No deadline"}
            </span>

          </div>

          <span className={`priority ${task.priority.toLowerCase()}`}>
            {task.priority}
          </span>

          <div className="task-actions">

            <button
              onClick={() => onEdit(task)}
              title="Edit"
            >
              <Pencil size={16} />
            </button>

            <button
              className="delete-action"
              onClick={() => onDelete(task.id)}
              title="Delete"
            >
              <Trash2 size={16} />
            </button>

          </div>

        </div>

      ))}

    </div>
  );
}

/* TASK FILTERS */

function TaskFilters({ search, setSearch, filter, setFilter }) {

  return (

    <div className="task-filters">

      <div className="search-box">
        <Search size={18} />

        <input
          placeholder="Search your tasks..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <select
        value={filter}
        onChange={e => setFilter(e.target.value)}
      >
        <option>All</option>
        <option>Pending</option>
        <option>Completed</option>
      </select>

    </div>
  );
}

/* STAT CARD */

function StatCard({ icon, label, value, color }) {

  return (

    <div className="stat-card">

      <div className={`stat-icon ${color}`}>
        {icon}
      </div>

      <p>{label}</p>

      <h2>{value}</h2>

    </div>
  );
}

/* ANALYTICS BAR */

function AnalyticsBar({ label, value, percentage, color }) {

  return (

    <div className="analytics-bar">

      <div>
        <span>{label}</span>
        <strong>{value}</strong>
      </div>

      <div className="bar-track">
        <div
          className={`bar-fill ${color}-fill`}
          style={{ width: `${percentage}%` }}
        />
      </div>

    </div>
  );
}

/* EMPTY STATE */

function EmptyState({ message }) {

  return (

    <div className="empty-state">
      <CheckSquare size={34} />
      <p>{message}</p>
    </div>
  );
}

/* POPUP STYLES */

const popupStyle = {
  position: "absolute",
  top: "60px",
  right: "50px",
  width: "310px",
  maxWidth: "85vw",
  padding: "18px",
  background: "#111c30",
  border: "1px solid #293951",
  borderRadius: "14px",
  zIndex: 100,
  boxShadow: "0 10px 30px rgba(0,0,0,.4)",
  maxHeight: "400px",
  overflowY: "auto"
};

const profilePopupStyle = {
  position: "absolute",
  top: "60px",
  right: 0,
  width: "250px",
  padding: "16px",
  background: "#111c30",
  border: "1px solid #293951",
  borderRadius: "12px",
  zIndex: 100,
  boxShadow: "0 10px 30px rgba(0,0,0,.4)"
};

const popupHeaderStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: "15px"
};

const closeStyle = {
  background: "none",
  border: 0,
  color: "white",
  cursor: "pointer"
};

const blueButtonStyle = {
  width: "100%",
  padding: "11px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "8px",
  background: "#1e293b",
  color: "white",
  border: 0,
  borderRadius: "8px",
  cursor: "pointer"
};

/* MAIN APP */

function App() {

  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {

    const verifyUser = async () => {

      const token = localStorage.getItem("proactive_token");

      if (!token) {
        setChecking(false);
        return;
      }

      try {

        const response = await API.get("/auth/profile");

        setUser(response.data.user || response.data);

      } catch (error) {

        localStorage.removeItem("proactive_token");
        setUser(null);

      } finally {

        setChecking(false);

      }
    };

    verifyUser();

  }, []);

  function handleLogout() {

    localStorage.removeItem("proactive_token");

    setUser(null);

  }

  if (checking) {

    return (
      <div className="auth-page">
        <h2 style={{ color: "white" }}>
          Loading ProActive...
        </h2>
      </div>
    );
  }

  if (!user) {

    return (
      <Auth onAuthSuccess={setUser} />
    );
  }

  return (
    <Dashboard
      user={user}
      onLogout={handleLogout}
    />
  );
}

export default App;