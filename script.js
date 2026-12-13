(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const STORAGE_KEY = "daylight_tasks_v1";
  let tasks = [];
  let currentFilter = "All";
  let toastTimer;

  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (Array.isArray(stored)) tasks = stored.filter(t => t && typeof t.id === "string" && typeof t.name === "string" && typeof t.done === "boolean");
  } catch (error) { console.warn("Could not read saved tasks:", error); }

  const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  function showToast(message) {
    const el = $("toast"); el.textContent = message; el.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
  }
  function persistAndRender() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); }
    catch (error) { showToast("Unable to save. Check your browser storage settings."); }
    render();
  }
  function render() {
    const completed = tasks.filter(t => t.done).length;
    const active = tasks.length - completed;
    const percent = tasks.length ? Math.round(completed / tasks.length * 100) : 0;
    $("total").textContent = tasks.length;
    $("completed").textContent = completed;
    $("remaining").textContent = active;
    $("percent").textContent = percent + "%";
    $("progress").style.width = percent + "%";
    $("progressText").textContent = tasks.length ? (percent === 100 ? "All tasks completed." : `${active} task${active === 1 ? "" : "s"} remaining`) : "Your progress will appear here.";
    $("navTaskCount").textContent = tasks.length;
    $("allCount").textContent = tasks.length;
    $("activeCount").textContent = active;
    $("doneCount").textContent = completed;
    $("listSummary").textContent = `Showing ${tasks.filter(t => currentFilter === "All" || (currentFilter === "Active" && !t.done) || (currentFilter === "Completed" && t.done)).length} tasks`;

    $("filters").querySelectorAll("[data-filter]").forEach(button => {
      const selected = button.dataset.filter === currentFilter;
      button.classList.toggle("active", selected);
      button.setAttribute("aria-pressed", String(selected));
    });

    const visible = tasks.filter(t => currentFilter === "All" || (currentFilter === "Active" && !t.done) || (currentFilter === "Completed" && t.done));
    if (!visible.length) {
      const message = currentFilter === "Completed" ? "No completed tasks" : currentFilter === "Active" ? "No tasks in progress" : "No tasks yet";
      $("taskList").innerHTML = `<div class="empty"><div class="empty-icon">☷</div><strong>${message}</strong><p>Create a task to get started.</p></div>`;
      return;
    }
    $("taskList").innerHTML = visible.map(task => `
      <article class="task ${task.done ? "done" : ""}" data-id="${escapeHTML(task.id)}">
        <button class="check ${task.done ? "done" : ""}" data-action="toggle" aria-label="${task.done ? "Mark as in progress" : "Mark as completed"}" aria-pressed="${task.done}">${task.done ? "✓" : ""}</button>
        <div class="task-main">
          <div class="task-name">${escapeHTML(task.name)}</div>
          <div class="task-meta"><span>${escapeHTML(task.category || "Other")}</span><span class="priority priority-${String(task.priority || "Medium").toLowerCase()}">${escapeHTML(task.priority || "Medium")} priority</span></div>
        </div>
        <button class="delete" data-action="delete" aria-label="Delete task">×</button>
      </article>`).join("");
  }

  $("today").textContent = new Date().toLocaleDateString(undefined, {weekday:"short",month:"short",day:"numeric",year:"numeric"});
  $("taskForm").addEventListener("submit", event => {
    event.preventDefault();
    const name = $("taskInput").value.trim();
    if (!name) { showToast("Please enter a task name."); $("taskInput").focus(); return; }
    tasks.unshift({
      id: window.crypto && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
      name, category: $("category").value, priority: $("priority").value,
      done: false, createdAt: new Date().toISOString()
    });
    $("taskInput").value = "";
    persistAndRender();
    showToast("Task created successfully.");
    $("taskInput").focus();
  });

  $("taskList").addEventListener("click", event => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const row = button.closest("[data-id]");
    const index = tasks.findIndex(t => t.id === row?.dataset.id);
    if (index < 0) return;
    if (button.dataset.action === "toggle") {
      tasks[index].done = !tasks[index].done;
      persistAndRender();
      showToast(tasks[index].done ? "Task marked as completed." : "Task moved to in progress.");
    } else if (button.dataset.action === "delete") {
      tasks.splice(index, 1);
      persistAndRender();
      showToast("Task deleted.");
    }
  });

  $("filters").addEventListener("click", event => {
    const button = event.target.closest("[data-filter]");
    if (!button) return;
    currentFilter = button.dataset.filter;
    render();
  });

  $("clearDone").addEventListener("click", () => {
    const count = tasks.filter(t => t.done).length;
    if (!count) { showToast("There are no completed tasks to clear."); return; }
    tasks = tasks.filter(t => !t.done);
    persistAndRender();
    showToast(`${count} completed task${count === 1 ? "" : "s"} cleared.`);
  });

  render();
})();
