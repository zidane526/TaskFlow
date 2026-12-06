// ===== TaskFlow =====
const STORAGE_KEY = "taskflow.tasks";

// 1. Elements
const taskList = document.querySelector("#taskList");
const taskForm = document.querySelector("#taskForm");
const taskInput = document.querySelector("#taskInput");
const emptyState = document.querySelector("#emptyState");
const clearDoneBtn = document.querySelector("#clearDone");
const navLinks = document.querySelectorAll(".nav-link");

const el = {
    total: document.querySelector("#totalCount"),
    done: document.querySelector("#doneCount"),
    pending: document.querySelector("#pendingCount"),
    navAll: document.querySelector("#navAll"),
    navActive: document.querySelector("#navActive"),
    navDone: document.querySelector("#navDone"),
    progressBar: document.querySelector("#progressBar"),
    progressText: document.querySelector("#progressText"),
    footerCount: document.querySelector("#footerCount"),
    pageTitle: document.querySelector("#pageTitle"),
    today: document.querySelector("#todayLabel")
};

const TITLES = { all: "All tasks", active: "Active tasks", completed: "Completed tasks" };
const EMPTY = {
    all: "No tasks yet. Add your first one above.",
    active: "Nothing pending. You're all caught up.",
    completed: "No completed tasks yet."
};

// 2. State
const defaultTasks = [
    { id: 1, title: "Learn JavaScript", completed: false },
    { id: 2, title: "Learn Git", completed: false },
    { id: 3, title: "Learn HTML", completed: true }
];

function loadTasks() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (Array.isArray(saved)) return saved;
    } catch (e) { /* ignore corrupted or blocked storage */ }
    return defaultTasks;
}

function saveTasks() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); }
    catch (e) { /* storage unavailable */ }
}

let tasks = loadTasks();
let filter = "all";
let editingId = null;

// 3. Helpers
function nextId() {
    return Math.max(0, ...tasks.map(t => t.id)) + 1;
}

function update() {
    saveTasks();
    render();
}

// 4. Rendering
function render() {
    const total = tasks.length;
    const done = tasks.filter(t => t.completed).length;
    const pending = total - done;
    const percent = total ? Math.round((done / total) * 100) : 0;

    el.total.textContent = total;
    el.done.textContent = done;
    el.pending.textContent = pending;
    el.navAll.textContent = total;
    el.navActive.textContent = pending;
    el.navDone.textContent = done;
    el.progressBar.style.width = percent + "%";
    el.progressText.textContent = percent + "%";
    el.pageTitle.textContent = TITLES[filter];
    el.footerCount.textContent = pending === 1 ? "1 task left" : pending + " tasks left";
    clearDoneBtn.disabled = done === 0;

    const visible = tasks.filter(t =>
        filter === "all" ? true : filter === "active" ? !t.completed : t.completed
    );

    taskList.innerHTML = "";
    visible.forEach(task => taskList.appendChild(createTaskItem(task)));

    emptyState.hidden = visible.length > 0;
    emptyState.textContent = EMPTY[filter];

    const editField = taskList.querySelector(".edit-input");
    if (editField) { editField.focus(); editField.select(); }
}

function createTaskItem(task) {
    const li = document.createElement("li");
    li.className = "task" + (task.completed ? " done" : "");

    const check = document.createElement("input");
    check.type = "checkbox";
    check.className = "check";
    check.checked = task.completed;
    check.setAttribute("aria-label", (task.completed ? "Mark as active: " : "Mark as completed: ") + task.title);
    check.addEventListener("change", () => {
        task.completed = check.checked;
        update();
    });
    li.appendChild(check);

    if (editingId === task.id) {
        const input = document.createElement("input");
        input.type = "text";
        input.className = "edit-input";
        input.value = task.title;
        input.maxLength = 120;
        input.setAttribute("aria-label", "Edit task");

        let finished = false;
        const finish = save => {
            if (finished) return;
            finished = true;
            const value = input.value.trim();
            if (save && value) task.title = value;
            editingId = null;
            update();
        };

        input.addEventListener("keydown", e => {
            if (e.key === "Enter") finish(true);
            if (e.key === "Escape") finish(false);
        });
        input.addEventListener("blur", () => finish(true));
        li.appendChild(input);
        return li;
    }

    const title = document.createElement("span");
    title.className = "task-title";
    title.textContent = task.title;
    title.title = "Double-click to edit";
    title.addEventListener("dblclick", () => startEdit(task.id));
    li.appendChild(title);

    const actions = document.createElement("div");
    actions.className = "actions";

    const editBtn = document.createElement("button");
    editBtn.className = "icon-btn";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => startEdit(task.id));

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "icon-btn danger";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", () => {
        tasks = tasks.filter(t => t.id !== task.id);
        update();
    });

    actions.append(editBtn, deleteBtn);
    li.appendChild(actions);
    return li;
}

function startEdit(id) {
    editingId = id;
    render();
}

// 5. Events
taskForm.addEventListener("submit", e => {
    e.preventDefault();
    const name = taskInput.value.trim();
    if (!name) { taskInput.focus(); return; }

    tasks.push({ id: nextId(), title: name, completed: false });
    taskInput.value = "";
    if (filter === "completed") filter = "all", syncNav();
    update();
    taskInput.focus();
});

navLinks.forEach(btn => {
    btn.addEventListener("click", () => {
        filter = btn.dataset.filter;
        syncNav();
        render();
    });
});

function syncNav() {
    navLinks.forEach(b => b.classList.toggle("active", b.dataset.filter === filter));
}

clearDoneBtn.addEventListener("click", () => {
    tasks = tasks.filter(t => !t.completed);
    update();
});

// 6. Start
el.today.textContent = new Date().toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric"
});
render();
