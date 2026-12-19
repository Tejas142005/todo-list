const STORAGE_KEY = "todo-list.tasks";

const form = document.querySelector("#todo-form");
const input = document.querySelector("#todo-input");
const list = document.querySelector("#todo-list");
const template = document.querySelector("#todo-template");
const count = document.querySelector("#task-count");
const emptyState = document.querySelector("#empty-state");
const filters = document.querySelectorAll(".filter");
const today = document.querySelector("#today");

let tasks = loadTasks();
let activeFilter = "all";

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function visibleTasks() {
  if (activeFilter === "active") return tasks.filter((task) => !task.completed);
  if (activeFilter === "completed") return tasks.filter((task) => task.completed);
  return tasks;
}

function render() {
  list.replaceChildren();

  for (const task of visibleTasks()) {
    const item = template.content.firstElementChild.cloneNode(true);
    item.dataset.id = task.id;
    item.classList.toggle("completed", task.completed);

    const checkbox = item.querySelector(".todo-check");
    const text = item.querySelector(".todo-text");
    checkbox.checked = task.completed;
    text.textContent = task.text;

    checkbox.addEventListener("change", () => toggleTask(task.id));
    item.querySelector(".delete-button").addEventListener("click", () => deleteTask(task.id));
    item.querySelector(".edit-button").addEventListener("click", () => editTask(item, task));

    list.append(item);
  }

  const remaining = tasks.filter((task) => !task.completed).length;
  count.textContent = `${remaining} ${remaining === 1 ? "task" : "tasks"} left`;
  emptyState.hidden = visibleTasks().length > 0;

  if (visibleTasks().length === 0) {
    const messages = {
      all: "No tasks yet. Add one above.",
      active: "Nothing active. You're all caught up!",
      completed: "No completed tasks yet.",
    };
    emptyState.textContent = messages[activeFilter];
  }
}

function addTask(text) {
  tasks.unshift({
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    text,
    completed: false,
  });
  saveTasks();
  render();
}

function toggleTask(id) {
  tasks = tasks.map((task) =>
    task.id === id ? { ...task, completed: !task.completed } : task,
  );
  saveTasks();
  render();
}

function deleteTask(id) {
  const item = list.querySelector(`[data-id="${CSS.escape(id)}"]`);
  if (item) {
    item.classList.add("removing");
    item.addEventListener("animationend", () => {
      tasks = tasks.filter((task) => task.id !== id);
      saveTasks();
      render();
    }, { once: true });
  } else {
    tasks = tasks.filter((task) => task.id !== id);
    saveTasks();
    render();
  }
}

function editTask(item, task) {
  const text = item.querySelector(".todo-text");
  const editButton = item.querySelector(".edit-button");
  const input = document.createElement("input");
  input.className = "todo-edit-input";
  input.value = task.text;
  input.maxLength = 200;
  input.setAttribute("aria-label", "Edit task text");
  text.replaceWith(input);
  editButton.hidden = true;
  input.focus();
  input.select();

  const finish = () => {
    const nextText = input.value.trim();
    if (nextText) {
      tasks = tasks.map((current) =>
        current.id === task.id ? { ...current, text: nextText } : current,
      );
      saveTasks();
    }
    render();
  };

  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") finish();
    if (event.key === "Escape") render();
  });
  input.addEventListener("blur", finish);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  addTask(text);
  input.value = "";
  input.focus();
});

for (const filter of filters) {
  filter.addEventListener("click", () => {
    activeFilter = filter.dataset.filter;
    filters.forEach((button) => button.classList.toggle("active", button === filter));
    render();
  });
}

today.textContent = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
}).format(new Date());

render();
