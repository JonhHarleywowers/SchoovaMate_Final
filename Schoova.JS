"use strict";






const $ = (id) => document.getElementById(id);

const $$ = (selector) => [...document.querySelectorAll(selector)];



const STORAGE = {

  users: "schoovaAccounts",

  tasks: "schoovaTasks",

  announcements: "schoovaAnnouncements",

  currentUser: "schoovaCurrentUser",

  rememberedId: "schoovaRememberedId"

};



const SECTIONS = ["ICT Honesty", "ICT Fidelity"];



const TASK_TYPES = [

  "Assignment",

  "Project",

  "Quiz",

  "Activity",

  "Research",

  "Other"

];



let currentUser = null;
let currentView = "overview";

let selectedStudentSection = "";
let selectedTeacherSection = "ICT Honesty";

let editingTaskId = null;
let toastTimer = null;


function readStorage(key, fallback = []) {

  try {

    const value = localStorage.getItem(key);

    return value ? JSON.parse(value) : fallback;

  } catch (error) {

    console.error("Storage read error:", key, error);

    return fallback;

  }

}



function writeStorage(key, value) {

  try {

    localStorage.setItem(key, JSON.stringify(value));

    return true;

  } catch (error) {

    console.error("Storage write error:", key, error);

    showToast("Unable to save. Storage may be full.", "error");

    return false;

  }

}



function getUsers() {

  return readStorage(STORAGE.users, []);

}



function saveUsers(users) {

  return writeStorage(STORAGE.users, users);

}



function getTasks() {

  return readStorage(STORAGE.tasks, []);

}



function saveTasks(tasks) {

  return writeStorage(STORAGE.tasks, tasks);

}



function getAnnouncements() {

  return readStorage(STORAGE.announcements, []);

}



function saveAnnouncements(items) {

  return writeStorage(STORAGE.announcements, items);

}



function makeId() {

  return (

    Date.now().toString(36) +

    Math.random().toString(36).slice(2, 9)

  );

}



function escapeHTML(value) {

  return String(value ?? "").replace(/[&<>"']/g, (character) => ({

    "&": "&amp;",

    "<": "&lt;",

    ">": "&gt;",

    '"': "&quot;",

    "'": "&#39;"

  })[character]);

}



function formatDate(value) {

  if (!value) return "No date";



  const date = new Date(`${value}T00:00:00`);



  if (Number.isNaN(date.getTime())) return value;



  return date.toLocaleDateString("en-PH", {

    year: "numeric",

    month: "short",

    day: "numeric"

  });

}



function todayString() {

  const date = new Date();

  const year = date.getFullYear();

  const month = String(date.getMonth() + 1).padStart(2, "0");

  const day = String(date.getDate()).padStart(2, "0");



  return `${year}-${month}-${day}`;

}



function showToast(message, type = "success") {

  const toast = $("toast");

  if (!toast) return;



  toast.textContent = message;

  toast.className = `toast show ${type}`;



  clearTimeout(toastTimer);



  toastTimer = setTimeout(() => {

    toast.classList.remove("show");

  }, 3200);

}



function setText(id, value) {

  const element = $(id);

  if (element) element.textContent = value ?? "";

}



function setValue(id, value) {

  const element = $(id);

  if (element) element.value = value ?? "";

}



function setVisible(elementOrId, visible) {

  const element = typeof elementOrId === "string"

    ? $(elementOrId)

    : elementOrId;



  if (element) element.classList.toggle("hidden", !visible);

}



function getRoleLabel(role) {

  return role === "teacher" ? "Teacher" : "Student";

}



function initials(name) {

  return String(name || "S")

    .trim()

    .split(/\s+/)

    .slice(0, 2)

    .map((part) => part[0] || "")

    .join("")

    .toUpperCase() || "S";

}



function sameSection(user, section) {

  return user && user.section === section;

}



function taskIsCompleted(task) {

  if (currentUser?.role === "student") {

    return Array.isArray(task.completedBy)

      && task.completedBy.includes(currentUser.id);

  }



  return Boolean(task.completed);

}



function setError(id, message) {

  const element = $(id);

  if (element) element.textContent = message || "";

}



function makePasswordInputVisible(inputId, visible) {

  const input = $(inputId);

  if (input) input.type = visible ? "text" : "password";

}



function generateUsername(name) {

  const base = String(name)

    .toLowerCase()

    .trim()

    .replace(/[^a-z0-9]+/g, ".")

    .replace(/^\.+|\.+$/g, "");



  return base || `teacher${Date.now()}`;

}







function initializeStorage() {

  if (!localStorage.getItem(STORAGE.users)) {

    writeStorage(STORAGE.users, []);

  }



  if (!localStorage.getItem(STORAGE.tasks)) {

    writeStorage(STORAGE.tasks, []);

  }



  if (!localStorage.getItem(STORAGE.announcements)) {

    writeStorage(STORAGE.announcements, []);

  }

}






let selectedRole = "student";



function selectRole(role) {

  selectedRole = role === "teacher" ? "teacher" : "student";



  const studentButton = $("studentRoleBtn");

  const teacherButton = $("teacherRoleBtn");

  const label = $("identifierLabel");

  const identifier = $("loginIdentifier");



  if (studentButton) {

    studentButton.classList.toggle("active", selectedRole === "student");

    studentButton.setAttribute(

      "aria-pressed",

      String(selectedRole === "student")

    );

  }



  if (teacherButton) {

    teacherButton.classList.toggle("active", selectedRole === "teacher");

    teacherButton.setAttribute(

      "aria-pressed",

      String(selectedRole === "teacher")

    );

  }



  if (label) {

    label.textContent = selectedRole === "student"

      ? "Student LRN"

      : "Teacher ID";

  }



  if (identifier) {

    identifier.placeholder = selectedRole === "student"

      ? "Enter your 12-digit LRN"

      : "Enter your teacher ID";



    identifier.value = "";

  }



  setError("loginError", "");

}



function showAuthPanel(panel) {

  setVisible("loginPanel", panel === "login");

  setVisible("teacherRegisterPanel", panel === "teacher");

  setVisible("studentRegisterPanel", panel === "student");



  setError("loginError", "");

  setError("teacherRegisterError", "");

  setError("studentRegisterError", "");



  const authPage = $("authPage");

  if (authPage) authPage.scrollTop = 0;

}



function showDashboard() {

  setVisible("authPage", false);

  setVisible("dashboardPage", true);



  updateUserInterface();

  navigateTo("overview");

  refreshAll();

}



function logout() {

  currentUser = null;

  sessionStorage.removeItem(STORAGE.currentUser);



  setVisible("dashboardPage", false);

  setVisible("authPage", true);



  showAuthPanel("login");

  showToast("You have logged out.");



  if ($("loginPassword")) $("loginPassword").value = "";

}






function handleLogin(event) {

  event.preventDefault();



  const identifier = $("loginIdentifier")?.value.trim() || "";

  const password = $("loginPassword")?.value || "";



  setError("loginError", "");



  if (!identifier || !password) {

    setError("loginError", "Please enter your ID and password.");

    return;

  }



  if (selectedRole === "student" && !/^\d{12}$/.test(identifier)) {

    setError("loginError", "Student LRN must contain exactly 12 digits.");

    return;

  }



  const users = getUsers();



  const user = users.find((account) => {

    if (account.role !== selectedRole) return false;



    const savedIdentifier = selectedRole === "student"

      ? account.lrn

      : account.teacherId;



    return String(savedIdentifier || "").toLowerCase()

      === identifier.toLowerCase();

  });



  if (!user || user.password !== password) {

    setError("loginError", "Incorrect ID or password.");

    return;

  }



  currentUser = user;

  sessionStorage.setItem(STORAGE.currentUser, user.id);



  const remember = $("rememberLogin")?.checked;



  if (remember) {

    localStorage.setItem(STORAGE.rememberedId, identifier);

  } else {

    localStorage.removeItem(STORAGE.rememberedId);

  }



  if ($("loginPassword")) $("loginPassword").value = "";



  showDashboard();

  showToast(`Welcome, ${user.name}!`);

}



function restoreLogin() {

  const rememberedId = localStorage.getItem(STORAGE.rememberedId);



  if (rememberedId && $("loginIdentifier")) {

    $("loginIdentifier").value = rememberedId;



    if ($("rememberLogin")) {

      $("rememberLogin").checked = true;

    }

  }



  const sessionId = sessionStorage.getItem(STORAGE.currentUser);



  if (!sessionId) return;



  const user = getUsers().find((account) => account.id === sessionId);



  if (user) {

    currentUser = user;

    showDashboard();

  } else {

    sessionStorage.removeItem(STORAGE.currentUser);

  }

}
function handleTeacherRegistration(event) {

  event.preventDefault();



  const name = $("teacherName")?.value.trim() || "";

  const teacherId = $("teacherId")?.value.trim() || "";

  const email = $("teacherEmail")?.value.trim().toLowerCase() || "";

  const password = $("teacherPassword")?.value || "";

  const confirmPassword = $("teacherPasswordConfirm")?.value || "";

  const section = $("teacherSectionName")?.value || "";

  const roomPassword = $("teacherRoomPassword")?.value || "";

  const confirmRoomPassword = $("teacherRoomPasswordConfirm")?.value || "";



  setError("teacherRegisterError", "");



  if (!name || !teacherId || !email || !section) {

    setError("teacherRegisterError", "Please complete all required fields, including your email address.");

    return;

  }


  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    setError("teacherRegisterError", "Please enter a valid email address.");
    return;
  }


  if (password.length < 8) {

    setError("teacherRegisterError", "Password must be at least 8 characters.");

    return;

  }



  if (password !== confirmPassword) {

    setError("teacherRegisterError", "Your passwords do not match.");

    return;

  }



  if (roomPassword.length < 4) {

    setError("teacherRegisterError", "Room password must be at least 4 characters.");

    return;

  }



  if (roomPassword !== confirmRoomPassword) {

    setError("teacherRegisterError", "Your room passwords do not match.");

    return;

  }



  const users = getUsers();



  const duplicate = users.some((user) =>

    user.role === "teacher"

    && String(user.teacherId || "").toLowerCase() === teacherId.toLowerCase()

  );



  if (duplicate) {

    setError("teacherRegisterError", "That Teacher ID is already registered.");

    return;

  }


  if (users.some((user) => String(user.email || "").trim().toLowerCase() === email)) {
    setError("teacherRegisterError", "That email address is already registered.");
    return;
  }


  const teacher = {

    id: makeId(),

    role: "teacher",

    name,

    teacherId,

    username: teacherId,

    password,

    section,

    roomPassword,

    email,

    contact: "",

    profilePicture: "",

    createdAt: new Date().toISOString()

  };



  users.push(teacher);



  if (!saveUsers(users)) return;



  event.target.reset();

  selectRole("teacher");

  showAuthPanel("login");



  if ($("loginIdentifier")) $("loginIdentifier").value = teacherId;



  showToast("Teacher account created successfully.");

}



function ensureStudentClassroomFields() {

  const form = $("studentRegisterForm");

  const passwordLabel = form?.querySelector('label[for="studentPassword"]');

  if (!form || !passwordLabel) return;





  if (!$("studentSectionName")) {

    const sectionLabel = document.createElement("label");

    sectionLabel.htmlFor = "studentSectionName";

    sectionLabel.textContent = "Class section";



    const sectionSelect = document.createElement("select");

    sectionSelect.id = "studentSectionName";

    sectionSelect.required = true;

    sectionSelect.innerHTML = `

      <option value="">Select your section</option>

      <option value="ICT Honesty">ICT Honesty</option>

      <option value="ICT Fidelity">ICT Fidelity</option>

    `;



    form.insertBefore(sectionLabel, passwordLabel);

    form.insertBefore(sectionSelect, passwordLabel);

  }



  if (!$("studentRoomPassword")) {

    const roomLabel = document.createElement("label");

    roomLabel.htmlFor = "studentRoomPassword";

    roomLabel.textContent = "Room join password";



    const roomInput = document.createElement("input");

    roomInput.id = "studentRoomPassword";

    roomInput.type = "password";

    roomInput.placeholder = "Enter the password provided by your teacher";

    roomInput.autocomplete = "off";

    roomInput.required = true;

    roomInput.minLength = 4;



    form.insertBefore(roomLabel, passwordLabel);

    form.insertBefore(roomInput, passwordLabel);

  }

}



function handleStudentRegistration(event) {

  event.preventDefault();



  const name = $("studentName")?.value.trim() || "";

  const lrn = $("studentLrn")?.value.trim() || "";

  const email = $("studentEmail")?.value.trim().toLowerCase() || "";

  const section = $("studentSectionName")?.value || "";

  const roomPassword = $("studentRoomPassword")?.value || "";

  const password = $("studentPassword")?.value || "";

  const confirmPassword = $("studentPasswordConfirm")?.value || "";



  setError("studentRegisterError", "");



  if (!name || !lrn || !email || !section || !roomPassword || !password) {

    setError("studentRegisterError", "Please complete all required fields, including your email address.");

    return;

  }



  if (!/^\d{12}$/.test(lrn)) {

    setError("studentRegisterError", "LRN must contain exactly 12 digits.");

    return;

  }


  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    setError("studentRegisterError", "Please enter a valid email address.");
    return;
  }


  if (password.length < 8) {

    setError("studentRegisterError", "Password must be at least 8 characters.");

    return;

  }



  if (password !== confirmPassword) {

    setError("studentRegisterError", "Your passwords do not match.");

    return;

  }



  const users = getUsers();



  if (users.some((user) => user.role === "student" && user.lrn === lrn)) {

    setError("studentRegisterError", "That LRN is already registered.");

    return;

  }


  if (users.some((user) => String(user.email || "").trim().toLowerCase() === email)) {
    setError("studentRegisterError", "That email address is already registered.");
    return;
  }


  const teacher = users.find((user) =>

    user.role === "teacher"

    && user.section === section

    && user.roomPassword === roomPassword

  );



  if (!teacher) {

    setError(

      "studentRegisterError",

      "Classroom details are incorrect. Check the section and room password with your teacher."

    );

    return;

  }



  const student = {

    id: makeId(),

    role: "student",

    name,

    lrn,

    password,

    section,

    teacherId: teacher.id,

    email,

    contact: "",

    profilePicture: "",

    createdAt: new Date().toISOString()

  };



  users.push(student);



  if (!saveUsers(users)) return;



  event.target.reset();

  selectRole("student");

  showAuthPanel("login");



  if ($("loginIdentifier")) $("loginIdentifier").value = lrn;



  showToast("Student account created successfully.");

}







function updateUserInterface() {

  if (!currentUser) return;



  const user = currentUser;

  const roleLabel = getRoleLabel(user.role);

  const avatarText = initials(user.name);



  setText("sidebarUserName", user.name);

  setText("sidebarUserRole", roleLabel);

  setText("headerUserName", user.name);

  setText("headerUserRole", `${roleLabel} account`);

  setText("welcomeHeading", `Welcome back, ${user.name.split(" ")[0]}!`);



  setText("profileDisplayName", user.name);

  setText("profileDisplayRole", roleLabel);

  setText("profileDisplaySection", user.section || "No section");



  setText(

    "currentDate",

    new Date().toLocaleDateString("en-PH", {

      weekday: "long",

      year: "numeric",

      month: "long",

      day: "numeric"

    })

  );



  ["userAvatar", "headerAvatar"].forEach((id) => {

    setText(id, avatarText);

  });



  const picture = user.profilePicture || "";



  const avatarPairs = [

    ["userAvatarImage", "userAvatar"],

    ["headerAvatarImage", "headerAvatar"],

    ["profileAvatarPreview", "profileAvatarPlaceholder"]

  ];



  avatarPairs.forEach(([imageId, placeholderId]) => {

    const image = $(imageId);

    const placeholder = $(placeholderId);



    if (image) {

      if (picture) {

        image.src = picture;

        setVisible(image, true);

      } else {

        image.removeAttribute("src");

        setVisible(image, false);

      }

    }



    if (placeholder) {

      setVisible(placeholder, !picture);

    }

  });



  if ($("profileFullName")) $("profileFullName").value = user.name || "";

  if ($("profileEmail")) $("profileEmail").value = user.email || "";

  if ($("profileContact")) $("profileContact").value = user.contact || "";



  const isTeacher = user.role === "teacher";

  ensureSectionFeature();

  setVisible("teacherCapacityPanel", isTeacher);

  setVisible("teacherProgressPanel", isTeacher);

  setVisible("roomSetupForm", isTeacher && (!user.section || !user.roomPassword));



  setVisible("taskAssignmentGroup", isTeacher);

  setVisible("announcementTargetGroup", isTeacher);

  setVisible("addStudentForm", isTeacher);



  setVisible("addTaskBtn", isTeacher);

  setVisible("addAnnouncementBtn", isTeacher);



  $$(".nav-btn[data-view='students']").forEach((button) => {

    setVisible(button, isTeacher);

  });



  $$(".nav-btn[data-view='section']").forEach((button) => {

    setVisible(button, true);

  });



  setText("tasksPageDescription", isTeacher

    ? "Create tasks and assign them to your classroom sections."

    : "View teacher-assigned tasks, personal tasks, and deadlines.");



  setText("totalTasksLabel", isTeacher ? "Created tasks" : "Assigned tasks");

  setText("roomSectionHeading", user.section || "Your classroom");

  setText(

    "roomSectionDescription",

    `Share the classroom section ${user.section || ""} with your students.`

  );



  if ($("roomSetupSection") && user.section) {

    $("roomSetupSection").value = user.section;

  }

}



function handleProfileSave(event) {

  event.preventDefault();



  if (!currentUser) return;



  const name = $("profileFullName")?.value.trim() || "";

  const email = $("profileEmail")?.value.trim() || "";

  const contact = $("profileContact")?.value.trim() || "";

  const file = $("profilePicture")?.files?.[0];



  setError("profileError", "");

  setText("profileSuccess", "");



  if (!name) {

    setError("profileError", "Please enter your full name.");

    return;

  }



  const saveProfile = (picture) => {

    const users = getUsers();

    const index = users.findIndex((user) => user.id === currentUser.id);



    if (index < 0) {

      setError("profileError", "Your account could not be found.");

      return;

    }



    users[index] = {

      ...users[index],

      name,

      email,

      contact,

      profilePicture: picture

    };



    if (!saveUsers(users)) return;



    currentUser = users[index];

    updateUserInterface();

    refreshAll();



    setText("profileSuccess", "Profile saved successfully!");

    showToast("Profile updated.");

  };



  if (file) {

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];



    if (!allowedTypes.includes(file.type)) {

      setError("profileError", "Please choose a JPG, PNG, or WebP image.");

      return;

    }



    if (file.size > 500 * 1024) {

      setError("profileError", "Please choose an image smaller than 500 KB.");

      return;

    }



    const reader = new FileReader();



    reader.onload = () => saveProfile(String(reader.result || ""));

    reader.onerror = () => setError("profileError", "Unable to read this image.");



    reader.readAsDataURL(file);

  } else {

    saveProfile(currentUser.profilePicture || "");

  }

}
function removeProfilePicture() {

  if (!currentUser) return;



  const users = getUsers();

  const index = users.findIndex((user) => user.id === currentUser.id);



  if (index < 0) return;



  users[index].profilePicture = "";



  if (!saveUsers(users)) return;



  currentUser = users[index];



  if ($("profilePicture")) $("profilePicture").value = "";



  updateUserInterface();

  showToast("Profile picture removed.");

}






function navigateTo(view) {
  const allowedViews = [
    "overview",
    "tasks",
    "announcements",
    "students",
    "section",
    "profile"
  ];

  if (!allowedViews.includes(view)) {
    view = "overview";
  }

  if (!currentUser) {
    return;
  }

  if (view === "students" && currentUser.role !== "teacher") {
    view = "overview";
  }

  // Both teachers and students may open the Section page.
  if (view === "section") {
    if (currentUser.role === "student") {
      // Always use the section saved in the student's account.
      selectedStudentSection = currentUser.section || "";
    } else {
      // Teachers can select either supported section.
      if (!SECTIONS.includes(selectedTeacherSection)) {
        selectedTeacherSection = SECTIONS[0];
      }
    }
  }

  currentView = view;

  const viewIds = {
    overview: "overviewView",
    tasks: "tasksView",
    announcements: "announcementsView",
    students: "studentsView",
    section: "sectionView",
    profile: "profileView"
  };

  Object.entries(viewIds).forEach(([name, id]) => {
    setVisible(id, name === view);
  });

  $$(".nav-btn").forEach((button) => {
    button.classList.toggle(
      "active",
      button.dataset.view === view
    );
  });

  const titles = {
    overview: "Overview",
    tasks: "My Tasks",
    announcements: "Announcements",
    students: "Students",
    section: "Section",
    profile: "My Profile"
  };

  setText("headerPageTitle", titles[view]);

  if (view === "section") {
    renderSectionView();
  }
}




function navigateFromButton(button) {

  const view = button.dataset.view || button.dataset.go;

  if (view) navigateTo(view);

}







function visibleTasks() {
  const tasks = getTasks();

  if (!currentUser) return [];

  // Teachers see only tasks they created.
  if (currentUser.role === "teacher") {
    return tasks.filter((task) => task.teacherId === currentUser.id);
  }

  // Students can always see a task specifically owned by their account.
  // Classroom tasks are matched by the section they were assigned to,
  // not only by teacherId. This prevents tasks from disappearing when a
  // student joined the same section under a different teacher account.
  const teachersById = new Map(
    getUsers()
      .filter((user) => user.role === "teacher")
      .map((teacher) => [String(teacher.id), teacher])
  );

  return tasks.filter((task) => {
    if (task.ownerId) {
      return String(task.ownerId) === String(currentUser.id);
    }

    const taskTeacher = teachersById.get(String(task.teacherId));
    const targetSection = task.targetSection || taskTeacher?.section || "";

    // Ignore tasks whose teacher account no longer exists, unless they are
    // legacy student-owned tasks handled above.
    if (!taskTeacher) return false;

    return targetSection === "both"
      || targetSection === currentUser.section;
  });
}



function isTaskCompletedForUser(task, userId) {

  return Array.isArray(task.completedBy)

    && task.completedBy.includes(userId);

}



function getTaskStatus(task) {
  if (currentUser?.role === "student") {
    const submission = (Array.isArray(task.submissions) ? task.submissions : [])
      .find((item) => item.studentId === currentUser.id);
    return submission?.status === "approved" ? "completed" : "pending";
  }
  return task.completed ? "completed" : "pending";
} 
/* =========================================================
   DEADLINE TRACKER — OVERDUE AND UPCOMING TASKS
========================================================= */

/* =========================================================
   SUBMISSION ACCESS — AUTOMATIC DEADLINE + TEACHER OVERRIDE
========================================================= */

function isTaskSubmissionOpen(task) {
  if (!task) return false;

  // Teachers can explicitly close or reopen submissions.
  if (task.submissionAccess === "closed") return false;
  if (task.submissionAccess === "open") return true;

  // Existing tasks default to automatic deadline enforcement.
  const dueDate = String(task.dueDate || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) return true;

  const [year, month, day] = dueDate.split("-").map(Number);
  const closesAt = new Date(year, month - 1, day + 1, 0, 0, 0, 0);
  return Date.now() < closesAt.getTime();
}

function getSubmissionClosedMessage(task) {
  if (task?.submissionAccess === "closed") {
    return "Your teacher has closed submissions for this task. Please contact your teacher if you need assistance.";
  }
  return "The deadline has passed, so submissions are now closed. You can no longer upload or change your work. Please contact your teacher if you need assistance.";
}

function toggleTaskSubmissionAccess(taskId) {
  if (currentUser?.role !== "teacher") return;

  const tasks = getTasks();
  const task = tasks.find(item =>
    item.id === taskId && item.teacherId === currentUser.id
  );

  if (!task) {
    showToast("You can only manage submissions for your own tasks.", "error");
    return;
  }

  const currentlyOpen = isTaskSubmissionOpen(task);
  task.submissionAccess = currentlyOpen ? "closed" : "open";
  task.submissionAccessUpdatedAt = new Date().toISOString();
  task.submissionAccessUpdatedBy = currentUser.id;

  if (!saveTasks(tasks)) return;
  refreshAll();
  showToast(currentlyOpen
    ? "Submissions closed. Students can no longer upload or edit work."
    : "Submissions reopened. Students can submit or update their work again.");
}

function getDeadlineStatus(task) {
  if (!task || getTaskStatus(task) === "completed") {
    return null;
  }

  const dueDate = String(task.dueDate || "");

  // Ignore missing or incorrectly formatted dates.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
    return null;
  }

  const today = todayString();

  if (dueDate < today) {
    return {
      type: "overdue",
      label: "Overdue",
      className: "overdue-badge"
    };
  }

  if (dueDate === today) {
    return {
      type: "today",
      label: "Due Today",
      className: "today-badge"
    };
  }

  const todayDate = new Date(`${today}T00:00:00`);
  const deadlineDate = new Date(`${dueDate}T00:00:00`);
  const daysUntilDue = Math.round(
    (deadlineDate.getTime() - todayDate.getTime()) / 86400000
  );

  if (daysUntilDue >= 1 && daysUntilDue <= 7) {
    return {
      type: "upcoming",
      label: daysUntilDue === 1 ? "Due Tomorrow" : "Due Soon",
      className: "soon-badge"
    };
  }

  return null;
}

function renderDeadlineSummary(tasks = visibleTasks()) {
  const pendingTasks = tasks.filter(
    (task) => getTaskStatus(task) === "pending"
  );

  const overdueTasks = pendingTasks
    .filter((task) => getDeadlineStatus(task)?.type === "overdue")
    .sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)));

  const dueTodayTasks = pendingTasks
    .filter((task) => getDeadlineStatus(task)?.type === "today");

  const upcomingTasks = pendingTasks
    .filter((task) => getDeadlineStatus(task)?.type === "upcoming")
    .sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)));

  // Update the summary counters if their HTML elements exist.
  setText("overdueTaskCount", overdueTasks.length);
  setText("dueTodayTaskCount", dueTodayTasks.length);
  setText("upcomingTaskCount", upcomingTasks.length);

  // Render the upcoming-deadline list.
  const list = $("upcomingDeadlineTasks");

  if (!list) return;

  const deadlineTasks = [...overdueTasks, ...dueTodayTasks, ...upcomingTasks]
    .sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)));
      list.innerHTML = deadlineTasks.length
    ? deadlineTasks.map((task) => {
        const deadline = getDeadlineStatus(task);

        return `
          <div class="deadline-task-row">
            <div class="deadline-task-label">
              <strong>${escapeHTML(task.title || "Untitled task")}</strong>
              <span>${escapeHTML(task.subject || "No subject")}</span>
              <small>Due: ${escapeHTML(formatDate(task.dueDate))}</small>
            </div>
            <span class="deadline-badge ${deadline.className}">
              ${escapeHTML(deadline.label)}
            </span>
          </div>
        `;
      }).join("")
    : `
      <div class="deadline-empty">
        <strong>You're all caught up!</strong>
        <p>No overdue or upcoming deadlines in the next seven days.</p>
      </div>
    `;
}







function openTaskForm(task = null) {

  if (!currentUser) return;



  if (currentUser.role !== "teacher") {

    showToast("Only teachers can create classroom tasks.", "error");

    return;

  }



  editingTaskId = task?.id || null;



  if ($("taskForm")) $("taskForm").reset();



  setText("taskFormHeading", task ? "Edit task" : "Create a new task");

  setText("taskSubmitBtn", task ? "Save Changes" : "Send Task");



  if (task) {

    setValue("taskTitle", task.title);

    setValue("taskType", task.type);

    setValue("taskSubject", task.subject);

    setValue("taskDescription", task.description);

    setValue("taskDueDate", task.dueDate);

    setValue("taskPriority", task.priority || "Normal");

    setValue("taskTargetSection", task.targetSection || "both");

  } else {

    setValue("taskTargetSection", "both");

    setValue("taskDueDate", todayString());

  }



  setVisible("taskForm", true);

  $("taskForm")?.scrollIntoView({ behavior: "smooth", block: "start" });

}



function handleTaskSubmit(event) {

  event.preventDefault();



  if (!currentUser || currentUser.role !== "teacher") {

    showToast("Only teachers can send classroom tasks.", "error");

    return;

  }



  const title = $("taskTitle")?.value.trim() || "";

  const type = $("taskType")?.value || "Assignment";

  const subject = $("taskSubject")?.value.trim() || "";

  const description = $("taskDescription")?.value.trim() || "";

  const dueDate = $("taskDueDate")?.value || "";

  const priority = $("taskPriority")?.value || "Normal";

  const targetSection = $("taskTargetSection")?.value || "both";



  if (!title || !subject || !description || !dueDate) {

    showToast("Please complete all task fields.", "error");

    return;

  }



  if (!["both", ...SECTIONS].includes(targetSection)) {

    showToast("Please choose a valid target section.", "error");

    return;

  }



  const tasks = getTasks();



  if (editingTaskId) {

    const index = tasks.findIndex((task) =>

      task.id === editingTaskId && task.teacherId === currentUser.id

    );



    if (index < 0) {

      showToast("Task not found.", "error");

      return;

    }



    tasks[index] = {

      ...tasks[index],

      title,

      type,

      subject,

      description,

      dueDate,

      priority,

      targetSection,

      updatedAt: new Date().toISOString()

    };

  } else {

    tasks.unshift({

      id: makeId(),

      teacherId: currentUser.id,

      ownerId: null,

      title,

      type,

      subject,

      description,

      dueDate,

      priority,

      targetSection,

      completedBy: [],
      submissions: [],

      comments: [],

      createdAt: new Date().toISOString()

    });

  }



  if (!saveTasks(tasks)) return;



  $("taskForm")?.reset();

  setVisible("taskForm", false);

  editingTaskId = null;



  refreshAll();

  showToast("Task saved successfully.");

}
function cancelTaskForm() {

  editingTaskId = null;



  if ($("taskForm")) $("taskForm").reset();



  setVisible("taskForm", false);

  setText("taskFormHeading", "Create a new task");

  setText("taskSubmitBtn", "Send Task");

}



function toggleTaskCompletion(taskId) {
  if (currentUser?.role !== "teacher") {
    showToast("Only a teacher can approve submitted work.", "error");
    return;
  }
  showToast("Use the submission review controls to approve each student's work.", "error");
}

function deleteTask(taskId) {

  if (currentUser?.role !== "teacher") return;



  const tasks = getTasks();

  const task = tasks.find((item) => item.id === taskId);



  if (!task || task.teacherId !== currentUser.id) return;



  if (!confirm(`Delete "${task.title}"?`)) return;



  saveTasks(tasks.filter((item) => item.id !== taskId));

  refreshAll();

  showToast("Task deleted.");

}



function addTaskComment(taskId, sourceInput = null) {

  if (!currentUser) return;



  const input = sourceInput || document.querySelector(

    `.task-card [data-task-comment-input][data-task-id="${CSS.escape(taskId)}"]`

  );



  const message = input?.value.trim() || "";



  if (!message) {

    showToast("Please write a comment first.", "error");

    return;

  }



  const tasks = getTasks();

  const task = tasks.find((item) => item.id === taskId);



  if (!task) return;



  if (!Array.isArray(task.comments)) task.comments = [];



  task.comments.push({

    id: makeId(),

    userId: currentUser.id,

    userName: currentUser.name,

    role: currentUser.role,

    message,

    createdAt: new Date().toISOString()

  });



  if (!saveTasks(tasks)) return;



  refreshAll();

  showToast("Comment added.");

}






function submissionStatusLabel(status) {
  if (status === "approved") return "Approved";
  if (status === "revision") return "Revision requested";
  if (status === "incomplete") return "Incomplete";
  return "Awaiting review";
}

function renderSubmissionHistory(submission) {
  const history = Array.isArray(submission?.submissionHistory)
    ? submission.submissionHistory
    : [];

  if (!history.length) return "";

  const historyItems = [...history].reverse().map((version, index) => {
    const versionNumber = Number(version.version) || (history.length - index);
    const status = submissionStatusLabel(version.status);
    const fileLink = version.fileData
      ? `<a class="submission-file-link" href="${version.fileData}" download="${escapeHTML(version.fileName || `submission-version-${versionNumber}`)}">Open / Download</a>`
      : "";

    return `<div class="submission-history-item">
      <strong>Version ${versionNumber} — ${escapeHTML(status)}</strong>
      <span>${escapeHTML(version.fileName || "File unavailable")}</span>
      <small>Submitted: ${escapeHTML(version.submittedAt ? new Date(version.submittedAt).toLocaleString("en-PH") : "Unknown")}</small>
      ${version.note ? `<p>Student note: ${escapeHTML(version.note)}</p>` : ""}
      ${version.reviewNote ? `<p class="submission-review-feedback">Teacher feedback: ${escapeHTML(version.reviewNote)}</p>` : ""}
      ${fileLink}
    </div>`;
  }).join("");

  return `<details class="submission-history">
    <summary>Submission history (${history.length} previous ${history.length === 1 ? "version" : "versions"})</summary>
    <div class="submission-history-list">${historyItems}</div>
  </details>`;
}


function renderTaskSubmissionMonitor(task) {
  if (currentUser?.role !== "teacher" || task.teacherId !== currentUser.id) {
    return "";
  }

  const users = getUsers();
  const sections = task.targetSection === "both"
    ? ["ICT Honesty", "ICT Fidelity"]
    : [task.targetSection || currentUser.section];

  const students = users
    .filter(user =>
      user.role === "student" && sections.includes(user.section)
    )
    .sort((a, b) =>
      String(a.name || "").localeCompare(String(b.name || ""))
    );

  const submissions = Array.isArray(task.submissions)
    ? task.submissions
    : [];

  const submittedCount = submissions.filter(
    item => item && item.studentId
  ).length;

  const completedCount = submissions.filter(
    item => item.status === "approved"
  ).length;

  const safeTaskId = escapeHTML(task.id);

  const studentRows = students.map(student => {
    const submission = submissions.find(
      item => item.studentId === student.id
    );

    if (!submission) {
      return `
        <div class="submission-review-row">
          <div class="submission-review-info">
            <strong>${escapeHTML(student.name || "Student")}</strong>
            <span class="submission-status-pill pending">Not submitted</span>
          </div>
          <span class="form-help">Waiting for student work.</span>
        </div>`;
    }

    const status = submission.status || "submitted";
    const safeStudentId = escapeHTML(student.id);
    const fileUrl = typeof submission.fileData === "string"
      ? submission.fileData
      : "";

    const isImage = /^image\//i.test(submission.fileType || "");
    const isPdf =
      (submission.fileType || "").toLowerCase() === "application/pdf" ||
      /\.pdf$/i.test(submission.fileName || "");

    let preview = '<span class="form-help">No file available.</span>';

    if (fileUrl && isImage) {
      preview = `
        <a class="submission-file-link"
           href="${fileUrl}" target="_blank"
           rel="noopener noreferrer">Inspect submitted image</a>
        <img class="submission-proof-preview"
             src="${fileUrl}"
             alt="Student work"
             style="display:block;max-width:100%;max-height:320px;object-fit:contain;margin-top:10px;border-radius:8px">`;
    } else if (fileUrl && isPdf) {
      preview = `
        <a class="submission-file-link"
           href="${fileUrl}" target="_blank"
           rel="noopener noreferrer">Inspect submitted PDF</a>`;
    } else if (fileUrl) {
      preview = `
        <a class="submission-file-link"
           href="${fileUrl}" target="_blank"
           rel="noopener noreferrer">Open submitted file</a>`;
    }

    const actions = status === "approved"
      ? `
        <strong class="approved-label">✓ Completed</strong>
        <button type="button" class="small-btn danger-btn"
          data-action="mark-incomplete"
          data-id="${safeTaskId}"
          data-student-id="${safeStudentId}">
          Mark as Not Completed
        </button>`
      : `
        <button type="button" class="small-btn"
          data-action="approve-submission"
          data-id="${safeTaskId}"
          data-student-id="${safeStudentId}">
          Mark as Completed
        </button>
        <button type="button" class="small-btn danger-btn"
          data-action="mark-incomplete"
          data-id="${safeTaskId}"
          data-student-id="${safeStudentId}">
          Mark as Not Completed
        </button>`;

    return `
      <div class="submission-review-row">
        <div class="submission-review-info">
          <strong>${escapeHTML(student.name || submission.studentName || "Student")}</strong>
          <span class="submission-status-pill ${escapeHTML(status)}">
            ${escapeHTML(submissionStatusLabel(status))}
          </span>
          <span class="submission-file-name">
            ${escapeHTML(submission.fileName || "Uploaded file")}
          </span>
          ${submission.submittedAt
            ? `<small>Submitted: ${escapeHTML(
                new Date(submission.submittedAt).toLocaleString("en-PH")
              )}</small>`
            : ""}
          ${submission.note
            ? `<p>Student note: ${escapeHTML(submission.note)}</p>`
            : ""}
          ${submission.reviewNote
            ? `<p class="submission-review-feedback">
                <strong>Teacher feedback:</strong>
                ${escapeHTML(submission.reviewNote)}
              </p>`
            : ""}
          ${preview}
          ${renderSubmissionHistory(submission)}
        </div>
        <div class="submission-review-actions">
          ${actions}
        </div>
      </div>`;
  }).join("");

  return `
    <section class="task-submission-monitor">
      <div class="submission-monitor-heading">
        <strong>Student submissions</strong>
        <span>
          ${submittedCount} submitted ·
          ${completedCount} completed ·
          ${students.length} students
        </span>
      </div>
      <div class="submission-review-list">
        ${studentRows ||
          '<p class="form-help">No students are assigned to this task yet.</p>'}
      </div>
    </section>`;
}


function openStudentSubmission(taskId) {
  if (currentUser?.role !== "student") return;
  const task = getTasks().find((item) => item.id === taskId);
  if (!task) {
    showToast("Task not found. Please refresh and try again.", "error");
    return;
  }
  if (!isTaskSubmissionOpen(task)) {
    showToast(getSubmissionClosedMessage(task), "error");
    refreshAll();
    return;
  }

  const existing = (Array.isArray(task.submissions) ? task.submissions : [])
    .find((item) => item.studentId === currentUser.id);
  const isRevision = existing?.status === "revision" || existing?.status === "incomplete";

  let modal = $("submissionModal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "submissionModal";
    modal.className = "submission-modal-backdrop";
    modal.innerHTML = `<section class="submission-modal" role="dialog" aria-modal="true" aria-labelledby="submissionModalTitle">
      <button type="button" class="submission-modal-close" data-action="close-submission" aria-label="Close">×</button>
            <h2 id="submissionModalTitle">Submit your work</h2>
      <p id="submissionTaskName"></p>
      <p id="submissionRevisionFeedback" class="submission-review-feedback hidden"></p>
      <form id="studentSubmissionForm">
        <label for="submissionFile">Proof of work</label>
        <input id="submissionFile" type="file" accept="image/*,.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt" required>
        <p class="form-help">Images and common school documents are accepted. Maximum file size: 2 MB for this browser-only prototype.</p>
        <label for="submissionNote">Comment (optional)</label>
        <textarea id="submissionNote" rows="3" maxlength="500" placeholder="Add a note for your teacher"></textarea>
        <p id="submissionError" class="error-message" role="alert"></p>
        <div class="submission-modal-actions">
          <button type="button" class="secondary-btn" data-action="close-submission">Cancel</button>
          <button type="submit" class="primary-btn" id="submissionSubmitBtn">Submit for review</button>
        </div>
      </form>
    </section>`;
    document.body.appendChild(modal);

    modal.addEventListener("click", (event) => {
      if (event.target === modal || event.target.closest('[data-action="close-submission"]')) {
        modal.remove();
      }
    });

    modal.querySelector("#studentSubmissionForm").addEventListener("submit", (event) => {
      event.preventDefault();
      const fileInput = modal.querySelector("#submissionFile");
      const file = fileInput.files?.[0];
      const error = modal.querySelector("#submissionError");
      error.textContent = "";
      if (!file) {
        error.textContent = "Choose a new file to submit. Previous versions will be kept in the history.";
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        error.textContent = "This browser-only version accepts files up to 2 MB. A shared cloud-storage backend is needed for larger files.";
        return;
      }
      const allowed = file.type.startsWith("image/") || /\.(pdf|doc|docx|ppt|pptx|xls|xlsx|txt)$/i.test(file.name);
      if (!allowed) {
        error.textContent = "Please choose an image or a supported school document.";
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const activeTaskId = modal.dataset.taskId;
        const allTasks = getTasks();
        const targetTask = allTasks.find((item) => item.id === activeTaskId);
        if (!targetTask) {
          error.textContent = "Task not found. Please refresh and try again.";
          return;
        }
        if (!isTaskSubmissionOpen(targetTask)) {
          error.textContent = getSubmissionClosedMessage(targetTask);
          refreshAll();
          return;
        }
        if (!Array.isArray(targetTask.submissions)) targetTask.submissions = [];
        const priorIndex = targetTask.submissions.findIndex((item) => item.studentId === currentUser.id);
        const previous = priorIndex >= 0 ? targetTask.submissions[priorIndex] : null;
        const history = Array.isArray(previous?.submissionHistory)
          ? [...previous.submissionHistory]
          : [];
        const submittedAt = new Date().toISOString();

        // Archive the entire previous active submission before replacing it.
        // Keep the archived snapshot flat so histories do not recursively nest.
        if (previous) {
          history.push({
            version: history.length + 1,
            studentId: previous.studentId,
            studentName: previous.studentName || currentUser.name,
            fileName: previous.fileName || "Previous submission",
            fileType: previous.fileType || "application/octet-stream",
            fileSize: Number(previous.fileSize) || 0,
            fileData: previous.fileData || "",
            note: previous.note || "",
            status: previous.status || "submitted",
            submittedAt: previous.submittedAt || "",
            reviewedAt: previous.reviewedAt || null,
            reviewNote: previous.reviewNote || "",
            archivedAt: submittedAt
          });
        }

        const record = {
          studentId: currentUser.id,
          studentName: currentUser.name,
          fileName: file.name,
          fileType: file.type || "application/octet-stream",
          fileSize: file.size,
          fileData: String(reader.result || ""),
          note: modal.querySelector("#submissionNote").value.trim(),
          status: "submitted",
          submittedAt,
          reviewedAt: null,
          reviewNote: "",
          submissionHistory: history
        };

        if (priorIndex >= 0) targetTask.submissions[priorIndex] = record;
        else targetTask.submissions.push(record);

        // A new version is pending teacher approval, so remove the old completion mark.
        if (!Array.isArray(targetTask.completedBy)) targetTask.completedBy = [];
        targetTask.completedBy = targetTask.completedBy.filter((id) => id !== currentUser.id);

        if (!saveTasks(allTasks)) return;
        modal.remove();
        refreshAll();
        showToast(previous
          ? `Resubmission saved as version ${history.length + 1}. Previous versions and feedback were preserved.`
          : "Task submitted. Your teacher must approve it before it counts as completed.");
      };
      reader.onerror = () => {
        error.textContent = "The file could not be read. Please try again.";
      };
      reader.readAsDataURL(file);
    });
  }

  modal.dataset.taskId = taskId;
  modal.querySelector("#submissionTaskName").textContent = task.title || "Task submission";
  modal.querySelector("#submissionNote").value = "";
  modal.querySelector("#submissionFile").value = "";
  modal.querySelector("#submissionFile").required = true;
  modal.querySelector("#submissionModalTitle").textContent = isRevision ? "Resubmit your work" : "Submit your work";
  modal.querySelector("#submissionSubmitBtn").textContent = isRevision ? "Resubmit for review" : (existing ? "Submit new version" : "Submit for review");

  const feedback = modal.querySelector("#submissionRevisionFeedback");
  if (existing?.status === "revision" && existing.reviewNote) {
    feedback.textContent = `Teacher feedback: ${existing.reviewNote}`;
    feedback.classList.remove("hidden");
  } else if (isRevision) {
    feedback.textContent = "Your teacher requested a revision. Upload your corrected work for another review.";
    feedback.classList.remove("hidden");
  } else {
    feedback.textContent = "";
    feedback.classList.add("hidden");
  }

  modal.classList.remove("hidden");
}


function openEditStudentSubmission(taskId) {
  if (currentUser?.role !== "student") return;

  const tasks = getTasks();
  const task = tasks.find(item => item.id === taskId);

  if (!task) {
    showToast("Task not found.", "error");
    return;
  }
  if (!isTaskSubmissionOpen(task)) {
    showToast(getSubmissionClosedMessage(task), "error");
    return;
  }

  const submission = (task.submissions || [])
    .find(item => item.studentId === currentUser.id);

  if (!submission) {
    showToast("No submitted work was found.", "error");
    return;
  }

  const modal = document.createElement("div");
  modal.className = "submission-modal-backdrop";

  modal.innerHTML = `
    <section class="submission-modal"
      role="dialog"
      aria-modal="true">

      <button type="button"
        class="submission-modal-close"
        id="editSubmissionClose">×</button>

      <h2>Edit My Submission</h2>

      <p><strong>${escapeHTML(task.title || "School Task")}</strong></p>

      <div class="student-submission-preview">
        <strong>Currently Submitted:</strong>
        <p>${escapeHTML(submission.fileName || "Uploaded file")}</p>
      </div>

      <form id="editSubmissionForm">

        <label for="editSubmissionFile">
          Replace Submitted Work (Optional)
        </label>

        <input
          type="file"
          id="editSubmissionFile"
          accept="image/*,.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt">

        <p class="form-help">
          Leave this empty if you only want to edit your description.
        </p>

        <label for="editSubmissionNote">
          Description / Comment
        </label>

        <textarea
          id="editSubmissionNote"
          rows="5"
          maxlength="500"
          placeholder="Describe your submitted work...">${escapeHTML(submission.note || "")}</textarea>

        <p id="editSubmissionError"
          class="error-message"
          role="alert"></p>

        <div class="submission-modal-actions">
          <button type="button"
            class="secondary-btn"
            id="cancelEditSubmission">
            Cancel
          </button>

          <button type="submit" class="primary-btn">
            Save Changes
          </button>
        </div>

      </form>
    </section>
  `;

  document.body.appendChild(modal);

  const closeModal = () => modal.remove();

  modal.querySelector("#editSubmissionClose")
    .addEventListener("click", closeModal);

  modal.querySelector("#cancelEditSubmission")
    .addEventListener("click", closeModal);

  modal.addEventListener("click", event => {
    if (event.target === modal) closeModal();
  });

  modal.querySelector("#editSubmissionForm")
    .addEventListener("submit", event => {

      event.preventDefault();

      const file = modal.querySelector("#editSubmissionFile")
        .files?.[0];

      const note = modal.querySelector("#editSubmissionNote")
        .value.trim();

      const error = modal.querySelector("#editSubmissionError");
      error.textContent = "";

      if (file && file.size > 2 * 1024 * 1024) {
        error.textContent = "Maximum file size is 2 MB.";
        return;
      }

      if (file) {
        const allowed =
          file.type.startsWith("image/") ||
          /\.(pdf|doc|docx|ppt|pptx|xls|xlsx|txt)$/i.test(file.name);

        if (!allowed) {
          error.textContent = "Unsupported file type.";
          return;
        }

        const reader = new FileReader();

        reader.onload = () => {
          saveEditedSubmission(
            taskId,
            note,
            {
              fileName: file.name,
              fileType: file.type || "application/octet-stream",
              fileSize: file.size,
              fileData: String(reader.result || "")
            }
          );

          closeModal();
        };

        reader.onerror = () => {
          error.textContent = "Unable to read the selected file.";
        };

        reader.readAsDataURL(file);

      } else {
        saveEditedSubmission(taskId, note, null);
        closeModal();
      }
    });
}


function saveEditedSubmission(taskId, note, replacementFile) {
  if (currentUser?.role !== "student") return;

  const tasks = getTasks();
  const task = tasks.find(item => item.id === taskId);

  if (!task) return;
  if (!isTaskSubmissionOpen(task)) {
    showToast(getSubmissionClosedMessage(task), "error");
    refreshAll();
    return;
  }

  if (!Array.isArray(task.submissions)) {
    task.submissions = [];
  }

  const index = task.submissions.findIndex(
    item => item.studentId === currentUser.id
  );

  if (index < 0) return;

  const previous = task.submissions[index];

  // Description-only editing preserves the existing file and approval.
  if (!replacementFile) {
    previous.note = note;

    if (!saveTasks(tasks)) return;

    refreshAll();
    showToast("Submission description updated.");
    return;
  }

  // Archive the previous file before replacing it.
  const history = Array.isArray(previous.submissionHistory)
    ? [...previous.submissionHistory]
    : [];

  const submittedAt = new Date().toISOString();

  history.push({
    version: history.length + 1,
    studentId: previous.studentId,
    studentName: previous.studentName || currentUser.name,
    fileName: previous.fileName || "Previous submission",
    fileType: previous.fileType || "application/octet-stream",
    fileSize: Number(previous.fileSize) || 0,
    fileData: previous.fileData || "",
    note: previous.note || "",
    status: previous.status || "submitted",
    submittedAt: previous.submittedAt || "",
    reviewedAt: previous.reviewedAt || null,
    reviewNote: previous.reviewNote || "",
    archivedAt: submittedAt
  });

  task.submissions[index] = {
    ...previous,
    ...replacementFile,
    note,
    status: "submitted",
    submittedAt,
    reviewedAt: null,
    reviewNote: "",
    submissionHistory: history
  };

  // A replacement file must be reviewed again.
  if (!Array.isArray(task.completedBy)) {
    task.completedBy = [];
  }

  task.completedBy = task.completedBy.filter(
    id => id !== currentUser.id
  );

  if (!saveTasks(tasks)) return;

  refreshAll();

  showToast("New submission version saved! Awaiting teacher review.");
}



function reviewStudentSubmission(taskId, studentId, decision) {
  if (currentUser?.role !== "teacher") return;

  if (!["approved", "incomplete", "revision"].includes(decision)) {
    return;
  }

  const tasks = getTasks();
  const task = tasks.find(item =>
    item.id === taskId && item.teacherId === currentUser.id
  );

  if (!task) {
    showToast("You can only review your own tasks.", "error");
    return;
  }

  const submissions = Array.isArray(task.submissions)
    ? task.submissions
    : [];

  const submission = submissions.find(
    item => item.studentId === studentId
  );

  if (!submission) {
    showToast("No submission found for this student.", "error");
    return;
  }

  if (decision === "incomplete" || decision === "revision") {
    const message = decision === "incomplete"
      ? "Why is this work marked not completed? (Optional)"
      : "What should the student correct? (Optional)";

    const note = prompt(message, submission.reviewNote || "");

    if (note === null) return;

    submission.status = decision;
    submission.reviewNote = note.trim();
  } else {
    submission.status = "approved";
    submission.reviewNote = "";
  }

  submission.reviewedAt = new Date().toISOString();
  submission.reviewedBy = currentUser.id;

  if (!Array.isArray(task.completedBy)) {
    task.completedBy = [];
  }

  task.completedBy = task.completedBy.filter(
    id => id !== studentId
  );

  if (submission.status === "approved") {
    task.completedBy.push(studentId);
  }

  if (!saveTasks(tasks)) return;

  refreshAll();

  showToast(
    decision === "approved"
      ? "Work marked completed."
      : decision === "incomplete"
        ? "Work marked not completed. The student can resubmit."
        : "Revision requested. The student can resubmit."
  );
}


function renderTaskCard(task, context = "list") {
  const completed = getTaskStatus(task) === "completed";
  const isTeacher = currentUser?.role === "teacher";
  const comments = Array.isArray(task.comments) ? task.comments : [];
  const safeId = escapeHTML(task.id);

  const target = task.targetSection === "both"
    ? "Both sections"
    : (task.targetSection || "Personal task");

  const studentSubmission = currentUser?.role === "student"
    ? (Array.isArray(task.submissions) ? task.submissions : [])
        .find((item) => item.studentId === currentUser.id)
    : null;

  
const submissionOpen = isTaskSubmissionOpen(task);

const actions = isTeacher
  ? `
    <button type="button" class="small-btn"
      data-action="edit-task" data-id="${safeId}">Edit Deadline / Task</button>
    <button type="button" class="small-btn ${submissionOpen ? "danger-btn" : ""}"
      data-action="toggle-submissions" data-id="${safeId}">
      ${submissionOpen ? "Close Submissions" : "Reopen Submissions"}
    </button>
    <button type="button" class="small-btn danger-btn"
      data-action="delete-task" data-id="${safeId}">Delete</button>
    <span class="submission-access-label ${submissionOpen ? "is-open" : "is-closed"}">
      ${submissionOpen ? "Submissions open" : "Submissions closed"}
    </span>
  `
  : `
    ${submissionOpen ? `
      <button type="button" class="small-btn"
        data-action="submit-proof" data-id="${safeId}">
        ${!studentSubmission
          ? "Upload Task"
          : (studentSubmission.status === "revision" ||
             studentSubmission.status === "incomplete")
            ? "Resubmit Work"
            : "Submit New Version"}
      </button>
    ` : `
      <button type="button" class="small-btn" disabled aria-disabled="true">
        Submissions Closed
      </button>
      <div class="submission-closed-notice" role="status">
        <strong>Deadline / submissions closed</strong>
        <p>${escapeHTML(getSubmissionClosedMessage(task))}</p>
      </div>
    `}

    ${studentSubmission ? `
      <span class="submission-status-pill ${escapeHTML(studentSubmission.status || "submitted")}">
        ${studentSubmission.status === "approved"
          ? "✓ Teacher Approved"
          : studentSubmission.status === "revision"
            ? "Revision Requested"
            : studentSubmission.status === "incomplete"
              ? "Incomplete — Resubmission Needed"
              : "Submitted — Awaiting Review"}
      </span>

      ${studentSubmission.fileData ? `
        <div class="student-submission-preview">
          <strong>My Submitted Work</strong>

          <p>${escapeHTML(studentSubmission.fileName || "Uploaded file")}</p>

          <div class="submission-action-row">
  <a class="submission-file-link"
     href="${escapeHTML(studentSubmission.fileData)}"
     target="_blank"
     rel="noopener noreferrer">
    View Submitted Work
  </a>

  ${submissionOpen ? `
    <button type="button"
       class="small-btn"
       data-action="edit-submission"
       data-id="${safeId}">
      ✏️ Edit Submission
    </button>
  ` : ""}
</div>

          <a class="submission-file-link"
             href="${escapeHTML(studentSubmission.fileData)}"
             download="${escapeHTML(studentSubmission.fileName || "submitted-work")}">
            Download a Copy
          </a>
        </div>
      ` : ""}

      ${studentSubmission.note ? `
        <p class="form-help">
          <strong>My submission note:</strong>
          ${escapeHTML(studentSubmission.note)}
        </p>
      ` : ""}

      ${studentSubmission.submittedAt ? `
        <small>
          Submitted: ${escapeHTML(
            new Date(studentSubmission.submittedAt).toLocaleString("en-PH")
          )}
        </small>
      ` : ""}

      ${studentSubmission.reviewNote ? `
        <p class="submission-review-feedback">
          <strong>Teacher feedback:</strong>
          ${escapeHTML(studentSubmission.reviewNote)}
        </p>
      ` : ""}

      ${renderSubmissionHistory(studentSubmission)}

    ` : `
      <span class="submission-status-pill pending">
        Not submitted
      </span>
    `}
  `;


  const commentHTML = comments.map((comment) => {
    const isCommentAuthor = comment.userId === currentUser?.id;
    const canModerate = isTeacher && task.teacherId === currentUser.id;
    const controls = isCommentAuthor
      ? `
        <div class="comment-actions">
          <button type="button" class="small-btn"
            data-action="edit-task-comment" data-id="${safeId}"
            data-comment-id="${escapeHTML(comment.id || "")}">Edit</button>
          <button type="button" class="small-btn danger-btn"
            data-action="delete-task-comment" data-id="${safeId}"
            data-comment-id="${escapeHTML(comment.id || "")}">Delete</button>
        </div>
      `
      : canModerate
        ? `
          <div class="comment-actions">
            <button type="button" class="small-btn danger-btn"
              data-action="delete-task-comment" data-id="${safeId}"
              data-comment-id="${escapeHTML(comment.id || "")}">Delete</button>
          </div>
        `
        : "";

    return `
      <div class="comment-item">
        <strong><button type="button" class="profile-open-button profile-open-name"
          data-action="view-profile" data-id="${escapeHTML(comment.userId || "")}">${escapeHTML(comment.userName || "User")}</button></strong>
        <span class="comment-role">${escapeHTML(getRoleLabel(comment.role))}</span>
        <p>${escapeHTML(comment.message)}</p>
        ${controls}
      </div>
    `;
  }).join("");

  return `
      <article class="task-card ${completed ? "task-completed" : ""}">

<div class="task-card-top">
  <span class="task-type-badge">
    ${escapeHTML(task.type || "Task")}
  </span>

  <span class="task-status ${completed ? "completed" : "pending"}">
    ${completed ? "Completed" : "Pending"}
  </span>

  ${(() => {
    const deadline = getDeadlineStatus(task);

    return deadline
      ? `<span class="deadline-badge ${deadline.className}">
          ${escapeHTML(deadline.label)}
        </span>`
      : "";
  })()}
</div>

      ${!isTeacher ? `<div class="task-actions student-task-actions">${actions}</div>` : ""}

      <div class="task-card-content">
        <h3>${escapeHTML(task.title)}</h3>
        <p class="task-subject">${escapeHTML(task.subject)}</p>
        <p class="task-description">${escapeHTML(task.description)}</p>
      </div>

      <div class="task-meta">
        <span>📅 Due: ${escapeHTML(formatDate(task.dueDate))}</span>
        <span>⚑ ${escapeHTML(task.priority || "Normal")} priority</span>
        ${isTeacher ? `<span>🎓 ${escapeHTML(target)}</span>` : ""}
      </div>

      ${isTeacher ? `<div class="task-actions">${actions}</div>` : ""}

      ${isTeacher ? renderTaskSubmissionMonitor(task) : ""}

      <div class="task-comment-toggle-row">
        <button type="button" class="small-btn comment-toggle-btn"
          data-action="toggle-task-comments" data-id="${safeId}"
          data-count="${comments.length}" aria-expanded="false">
          View Comments (${comments.length})
        </button>
      </div>

      <div class="task-comments hidden">
        <h4>Comments (${comments.length})</h4>
        <div class="task-comments-list">
          ${commentHTML || '<p class="form-help">No comments yet.</p>'}
        </div>

        <div class="comment-input-row">
          <input type="text"
            id="task-comment-${escapeHTML(context)}-${safeId}"
            data-task-comment-input data-task-id="${safeId}"
            placeholder="Write a comment..." maxlength="500">
          <button type="button" class="small-btn"
            data-action="task-comment" data-id="${safeId}">Send</button>
        </div>
      </div>
    </article>
  `;
}



function renderTasks() {
  const tasks = visibleTasks();

  renderDeadlineSummary(tasks);

  const search = ($("taskSearch")?.value || "").trim().toLowerCase();
  const statusFilter = $("taskFilter")?.value || "all";
  const typeFilter = $("taskTypeFilter")?.value || "all";

  const filtered = tasks.filter((task) => {
    const matchesSearch = !search
      || `${task.title || ""} ${task.subject || ""} ${task.description || ""}`
        .toLowerCase()
        .includes(search);

    const status = getTaskStatus(task);
    const matchesStatus =
      statusFilter === "all" || status === statusFilter;
    const matchesType =
      typeFilter === "all" || task.type === typeFilter;

    return matchesSearch && matchesStatus && matchesType;
  });

  // Render the full task list.
  const allTasks = $("allTasks");

  if (allTasks) {
    allTasks.innerHTML = filtered.length
      ? filtered.map((task) => renderTaskCard(task, "all")).join("")
      : `
        <div class="empty-state">
          <strong>No tasks found</strong>
          <p>Try changing your search or filter.</p>
        </div>
      `;
  }

  // Render the three most recent tasks.
  const recentTasks = $("recentTasks");

  if (recentTasks) {
    const recent = [...tasks]
      .sort((a, b) =>
        String(b.createdAt || "").localeCompare(
          String(a.createdAt || "")
        )
      )
      .slice(0, 3);

    recentTasks.innerHTML = recent.length
      ? recent.map((task) => renderTaskCard(task, "recent")).join("")
      : `
        <div class="empty-state">
          <strong>No tasks yet</strong>
          <p>Your tasks will appear here.</p>
        </div>
      `;
  }

  // Calculate progress from the actual visible task collection.
  const completedCount = tasks.filter(
    (task) => getTaskStatus(task) === "completed"
  ).length;

  const totalCount = tasks.length;
  const pendingCount = Math.max(0, totalCount - completedCount);

  const completionRate = totalCount > 0
    ? Math.round((completedCount / totalCount) * 100)
    : 0;

  // Update overview statistics.
  setText("totalTasks", totalCount);
  setText("pendingTasks", pendingCount);
  setText("completedTasks", completedCount);
  setText("completionRate", `${completionRate}%`);

  // Update the navigation badge.
  setText("taskNavCount", pendingCount);

  // Update an optional progress bar if your HTML has these IDs.
  const progressFill = $("completionProgressFill");
  const progressTrack = $("completionProgressTrack");

  if (progressFill) {
    progressFill.style.width = `${completionRate}%`;
  }

  if (progressTrack) {
    progressTrack.setAttribute("role", "progressbar");
    progressTrack.setAttribute("aria-valuemin", "0");
    progressTrack.setAttribute("aria-valuemax", "100");
    progressTrack.setAttribute(
      "aria-valuenow",
      String(completionRate)
    );
    progressTrack.setAttribute(
      "aria-label",
      `Task completion: ${completionRate}%`
    );
  }
}







function visibleAnnouncements() {

  const announcements = getAnnouncements();



  if (!currentUser) return [];



  if (currentUser.role === "teacher") {

    return announcements.filter((item) =>

      item.teacherId === currentUser.id

    );

  }



  return announcements.filter((item) => {

    if (item.teacherId !== currentUser.teacherId) return false;



    return item.targetSection === "both"

      || item.targetSection === currentUser.section;

  });

}



function openAnnouncementForm() {

  if (currentUser?.role !== "teacher") return;



  if ($("announcementForm")) $("announcementForm").reset();



  setValue("announcementTargetSection", "both");

  setVisible("announcementForm", true);



  $("announcementForm")?.scrollIntoView({

    behavior: "smooth",

    block: "start"

  });

}



function handleAnnouncementSubmit(event) {

  event.preventDefault();
    if (currentUser?.role !== "teacher") return;



  const title = $("announcementTitle")?.value.trim() || "";

  const message = $("announcementMessage")?.value.trim() || "";

  const targetSection = $("announcementTargetSection")?.value || "both";



  if (!title || !message) {

    showToast("Please complete the announcement.", "error");

    return;

  }



  if (!["both", ...SECTIONS].includes(targetSection)) {

    showToast("Please choose a valid section.", "error");

    return;

  }



  const announcements = getAnnouncements();



  announcements.unshift({

    id: makeId(),

    teacherId: currentUser.id,

    teacherName: currentUser.name,

    title,

    message,

    targetSection,

    comments: [],

    createdAt: new Date().toISOString()

  });



  if (!saveAnnouncements(announcements)) return;



  $("announcementForm")?.reset();

  setVisible("announcementForm", false);



  refreshAll();

  showToast("Announcement published.");

}



function cancelAnnouncementForm() {

  if ($("announcementForm")) $("announcementForm").reset();

  setVisible("announcementForm", false);

}



function addAnnouncementComment(announcementId, sourceInput = null) {

  if (!currentUser) return;



  const input = sourceInput || document.querySelector(

    `.announcement-card [data-announcement-comment-input][data-announcement-id="${CSS.escape(announcementId)}"]`

  );



  const message = input?.value.trim() || "";



  if (!message) {

    showToast("Please write a comment first.", "error");

    return;

  }



  const announcements = getAnnouncements();

  const item = announcements.find((announcement) =>

    announcement.id === announcementId

  );



  if (!item) return;



  if (!Array.isArray(item.comments)) item.comments = [];



  item.comments.push({

    id: makeId(),

    userId: currentUser.id,

    userName: currentUser.name,

    role: currentUser.role,

    message,

    createdAt: new Date().toISOString()

  });



  if (!saveAnnouncements(announcements)) return;



  renderAnnouncements();

  showToast("Comment added.");

}



function toggleComments(button, selector) {
  const card = button.closest(".task-card, .announcement-card");
  const commentsBox = card?.querySelector(selector);
  if (!commentsBox) return;

  const willShow = commentsBox.classList.contains("hidden");
  commentsBox.classList.toggle("hidden", !willShow);
  button.setAttribute("aria-expanded", String(willShow));

  const count = button.dataset.count || "0";
  const label = selector === ".task-comments" ? "Comments" : "Comments";
  button.textContent = `${willShow ? "Hide" : "View"} ${label} (${count})`;
}

function editOrDeleteComment(type, parentId, commentId, action) {
  if (!currentUser || !commentId) {
    showToast("This comment cannot be edited because it has no comment ID.", "error");
    return;
  }

  const isTask = type === "task";
  const items = isTask ? getTasks() : getAnnouncements();
  const parent = items.find((item) => item.id === parentId);
  if (!parent) return;

  const comments = Array.isArray(parent.comments) ? parent.comments : [];
  const comment = comments.find((item) => item.id === commentId);
  if (!comment) {
    showToast("Comment not found. Refresh the page and try again.", "error");
    return;
  }

  const isAuthor = comment.userId === currentUser.id;
  const isOwnerTeacher = currentUser.role === "teacher" && (
    isTask ? parent.teacherId === currentUser.id : parent.teacherId === currentUser.id
  );

  if (!isAuthor && !(action === "delete" && isOwnerTeacher)) {
    showToast("You can only edit or delete your own comments.", "error");
    return;
  }

  if (action === "edit") {
    if (!isAuthor) return;
    const updatedMessage = prompt("Edit your comment:", comment.message || "");
    if (updatedMessage === null) return;

    const trimmedMessage = updatedMessage.trim();
    if (!trimmedMessage) {
      showToast("A comment cannot be empty.", "error");
      return;
    }
    if (trimmedMessage.length > 500) {
      showToast("Comments must be 500 characters or fewer.", "error");
      return;
    }

    comment.message = trimmedMessage;
    comment.editedAt = new Date().toISOString();
  } else if (action === "delete") {
    if (!confirm("Delete this comment?")) return;
    parent.comments = comments.filter((item) => item.id !== commentId);
  } else {
    return;
  }

  const saved = isTask ? saveTasks(items) : saveAnnouncements(items);
  if (!saved) return;

  refreshAll();
  showToast(action === "edit" ? "Comment updated." : "Comment deleted.");
}


function deleteAnnouncement(announcementId) {

  if (currentUser?.role !== "teacher") return;



  const announcements = getAnnouncements();

  const item = announcements.find((announcement) =>

    announcement.id === announcementId

    && announcement.teacherId === currentUser.id

      );



  if (!item) return;



  if (!confirm(`Delete announcement "${item.title}"?`)) return;



  saveAnnouncements(announcements.filter((announcement) =>

    announcement.id !== announcementId

  ));



  refreshAll();

  showToast("Announcement deleted.");

}



function renderAnnouncementCard(item) {
  const comments = Array.isArray(item.comments) ? item.comments : [];
  const isTeacher = currentUser?.role === "teacher";
  const safeId = escapeHTML(item.id);

  const commentHTML = comments.map((comment) => {
    const isCommentAuthor = comment.userId === currentUser?.id;
    const canModerate = isTeacher && item.teacherId === currentUser.id;
    const controls = isCommentAuthor
      ? `
        <div class="comment-actions">
          <button type="button" class="small-btn"
            data-action="edit-announcement-comment" data-id="${safeId}"
            data-comment-id="${escapeHTML(comment.id || "")}">Edit</button>
          <button type="button" class="small-btn danger-btn"
            data-action="delete-announcement-comment" data-id="${safeId}"
            data-comment-id="${escapeHTML(comment.id || "")}">Delete</button>
        </div>
      `
      : canModerate
        ? `
          <div class="comment-actions">
            <button type="button" class="small-btn danger-btn"
              data-action="delete-announcement-comment" data-id="${safeId}"
              data-comment-id="${escapeHTML(comment.id || "")}">Delete</button>
          </div>
        `
        : "";

    return `
      <div class="comment-item">
        <strong><button type="button" class="profile-open-button profile-open-name"
          data-action="view-profile" data-id="${escapeHTML(comment.userId || "")}">${escapeHTML(comment.userName || "User")}</button></strong>
        <span class="comment-role">${escapeHTML(getRoleLabel(comment.role))}</span>
        <p>${escapeHTML(comment.message)}</p>
        ${controls}
      </div>
    `;
  }).join("");

  return `
    <article class="announcement-card">
      <div class="announcement-card-top">
        <span class="announcement-tag">📢 Announcement</span>
        <small>${escapeHTML(new Date(item.createdAt).toLocaleDateString("en-PH"))}</small>
      </div>

      <h3>${escapeHTML(item.title)}</h3>
      <p class="announcement-author">Posted by <button type="button" class="profile-open-button profile-open-name"
        data-action="view-profile" data-id="${escapeHTML(item.teacherId || "")}">${escapeHTML(item.teacherName || "Teacher")}</button></p>
      <p class="announcement-message">${escapeHTML(item.message)}</p>

      ${isTeacher ? `
        <p class="form-help">
          Sent to: ${escapeHTML(item.targetSection === "both" ? "Both sections" : item.targetSection)}
        </p>
        <button type="button" class="small-btn danger-btn"
          data-action="delete-announcement" data-id="${safeId}">
          Delete Announcement
        </button>
      ` : ""}

      <div class="announcement-comment-toggle-row">
        <button type="button" class="small-btn comment-toggle-btn"
          data-action="toggle-announcement-comments" data-id="${safeId}"
          data-count="${comments.length}" aria-expanded="false">
          View Comments (${comments.length})
        </button>
      </div>

      <div class="announcement-comments hidden">
        <h4>Comments (${comments.length})</h4>
        <div class="announcement-comment-list">
          ${commentHTML || '<p class="form-help">No comments yet.</p>'}
        </div>

        <div class="announcement-comment-form">
          <input type="text"
            id="announcement-comment-${safeId}"
            data-announcement-comment-input data-announcement-id="${safeId}"
            placeholder="Write a comment..." maxlength="500">
          <button type="button" class="small-btn"
            data-action="announcement-comment" data-id="${safeId}">Send</button>
        </div>
      </div>
    </article>
  `;
}

function renderAnnouncements() {

  const announcements = visibleAnnouncements();



  const renderList = (id, items) => {

    const container = $(id);

    if (!container) return;



    container.innerHTML = items.length

      ? items.map(renderAnnouncementCard).join("")

      : `

        <div class="empty-state">

          <strong>No announcements yet</strong>

          <p>Check back for classroom updates.</p>

        </div>

      `;

  };



  renderList("allAnnouncements", announcements);

  renderList("recentAnnouncements", announcements.slice(0, 2));



  setText("announcementNavCount", announcements.length);

}



function ensureProfileViewer() {
  if ($("profileViewerModal")) return;
  const style = document.createElement("style");
  style.id = "profileViewerStyles";
  style.textContent = `
    .profile-viewer-backdrop { position:fixed; inset:0; z-index:9999; display:flex; align-items:center; justify-content:center; padding:18px; background:rgba(15,23,42,.72); }
    .profile-viewer-backdrop.hidden { display:none !important; }
    .profile-viewer-card { width:min(100%,430px); max-height:90vh; overflow-y:auto; position:relative; padding:28px; border-radius:18px; background:var(--card-bg,#fff); color:var(--text-color,#1f2937); box-shadow:0 20px 60px rgba(0,0,0,.28); text-align:center; }
    .profile-viewer-close { position:absolute; top:10px; right:12px; border:0; background:transparent; color:inherit; font-size:28px; cursor:pointer; line-height:1; }
    .profile-viewer-avatar { width:112px; height:112px; margin:8px auto 16px; border-radius:50%; display:flex; align-items:center; justify-content:center; overflow:hidden; background:#dbeafe; color:#1d4ed8; font-size:32px; font-weight:700; }
    .profile-viewer-avatar img,.student-avatar img { width:100%; height:100%; object-fit:cover; }
    .profile-viewer-role { margin:6px 0 18px; opacity:.75; }
    .profile-viewer-details { text-align:left; display:grid; gap:10px; margin-top:18px; }
    .profile-viewer-detail { padding:11px 12px; border-radius:10px; background:rgba(148,163,184,.13); overflow-wrap:anywhere; }
    .profile-viewer-detail strong { display:block; margin-bottom:3px; font-size:12px; opacity:.7; }
    .profile-open-button { border:0; padding:0; margin:0; background:none; color:inherit; font:inherit; text-align:inherit; cursor:pointer; }
    .profile-open-button:hover { text-decoration:underline; }
    .student-avatar.profile-open-button { display:flex; align-items:center; justify-content:center; border-radius:50%; overflow:hidden; }
    .profile-open-name { font-weight:700; }
  `;
  document.head.appendChild(style);
  const modal = document.createElement("div");
  modal.id = "profileViewerModal";
  modal.className = "profile-viewer-backdrop hidden";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-labelledby", "profileViewerName");
  modal.innerHTML = `
    <section class="profile-viewer-card">
      <button type="button" class="profile-viewer-close" data-action="close-profile" aria-label="Close profile">&times;</button>
      <div class="profile-viewer-avatar" id="profileViewerAvatar"></div>
      <h2 id="profileViewerName"></h2><p class="profile-viewer-role" id="profileViewerRole"></p>
      <div class="profile-viewer-details" id="profileViewerDetails"></div>
    </section>`;
  modal.addEventListener("click", (event) => { if (event.target === modal) closeProfileViewer(); });
  document.body.appendChild(modal);
}

function openProfileViewer(userId) {
  const user = getUsers().find((item) => item.id === userId);
  if (!user) { showToast("That user profile could not be found.", "error"); return; }
  ensureProfileViewer();
  const modal = $("profileViewerModal"), avatar = $("profileViewerAvatar");
  const name = $("profileViewerName"), role = $("profileViewerRole"), details = $("profileViewerDetails");
  if (!modal || !avatar || !name || !role || !details) return;
  avatar.innerHTML = user.profilePicture
    ? `<img src="${escapeHTML(user.profilePicture)}" alt="${escapeHTML(user.name)}'s profile picture">`
    : escapeHTML(initials(user.name));
  name.textContent = user.name || "User";
  role.textContent = getRoleLabel(user.role);
  const detailRows = [
    ["Section", user.section || "Not provided"],
    ["Email", user.email || "Not provided"],
    ["Contact", user.contact || "Not provided"]
  ];
  if (user.role === "student") {
    const teacher = getUsers().find((item) => item.id === user.teacherId);
    detailRows.push(["Teacher", teacher?.name || "Not available"]);
  }
  details.innerHTML = detailRows.map(([label, value]) =>
    `<div class="profile-viewer-detail"><strong>${escapeHTML(label)}</strong>${escapeHTML(value)}</div>`
  ).join("");
  modal.classList.remove("hidden");
  modal.querySelector('[data-action="close-profile"]')?.focus();
}

function closeProfileViewer() {
  $("profileViewerModal")?.classList.add("hidden");
}


function ensureSectionFeature() {
  const existingButton = document.querySelector(
    ".nav-btn[data-view='section']"
  );

  const profileButton = document.querySelector(
    ".nav-btn[data-view='profile']"
  );

  // Create the Section navigation button if it does not exist.
  if (!existingButton && profileButton) {
    const sectionButton = profileButton.cloneNode(true);

    sectionButton.dataset.view = "section";
    sectionButton.classList.remove("active");
    sectionButton.setAttribute("aria-label", "Section");
        sectionButton.setAttribute("title", "Section");

    const spans = sectionButton.querySelectorAll("span");

    if (spans.length) {
      spans[spans.length - 1].textContent = "Section";
    } else {
      sectionButton.textContent = "Section";
    }

    // This button is created after the normal navigation listeners,
    // so bind its click handler once here.
    sectionButton.addEventListener("click", (event) => {
      event.preventDefault();
      navigateTo("section");
    });

    profileButton.parentNode.insertBefore(
      sectionButton,
      profileButton
    );
  }

  const sectionButton = document.querySelector(
    ".nav-btn[data-view='section']"
  );

  if (sectionButton) {
    // Both students and teachers can see this navigation item.
    setVisible(sectionButton, Boolean(currentUser));

    // If the button already existed in the HTML, the normal
    // navigation listener handles its click.
  }

  // Create the Section page if the HTML does not contain one.
  if (!$("sectionView")) {
    const profileView = $("profileView");

    if (profileView?.parentNode) {
      const sectionView = document.createElement("section");

      sectionView.id = "sectionView";
      sectionView.className =
        profileView.className || "dashboard-view";

      sectionView.classList.add("hidden");

      profileView.parentNode.insertBefore(
        sectionView,
        profileView
      );
    }
  }
}


function renderSectionView() {
  if (!currentUser) return;

  ensureSectionFeature();

  const container = $("sectionView");
  if (!container) return;

  const isTeacher = currentUser.role === "teacher";

  // Determine the section from the correct source.
  const sectionName = isTeacher
    ? (
        SECTIONS.includes(selectedTeacherSection)
          ? selectedTeacherSection
          : SECTIONS[0]
      )
    : currentUser.section;

  // Never render a student view without a valid assigned section.
  if (!isTeacher && !SECTIONS.includes(sectionName)) {
    container.innerHTML = `
      <div class="empty-state">
        <strong>No valid section assigned</strong>
        <p>Please contact your teacher to correct your classroom registration.</p>
      </div>
    `;
    return;
  }

  if (isTeacher) {
    selectedTeacherSection = sectionName;
  } else {
    selectedStudentSection = sectionName;
  }

  const allUsers = getUsers();
  const allTasks = getTasks();
  const allAnnouncements = getAnnouncements();

  // Students only see classmates from their own section.
  // Teachers can view the students in either selected section.
  const students = allUsers
    .filter((user) =>
      user.role === "student" &&
      user.section === sectionName &&
      (
        isTeacher ||
        user.id === currentUser.id
          ? true
          : user.section === currentUser.section
      )
    )
    .filter((user) =>
      isTeacher || user.section === currentUser.section
    )
    .sort((a, b) =>
      String(a.name || "").localeCompare(String(b.name || ""))
    );

  // Show only teachers assigned to the section currently being viewed.
  // A teacher must never appear in another section's Class Teachers list
  // merely because a student account is linked to that teacher.
  const sectionKey = String(sectionName || "").trim().toLowerCase();

  const teachers = allUsers
    .filter((user) =>
      user.role === "teacher" &&
      String(user.section || "").trim().toLowerCase() === sectionKey
    )
    .sort((a, b) =>
      String(a.name || "").localeCompare(String(b.name || ""))
    );

  // Only classroom tasks belonging to the selected section.
  const sectionTasks = allTasks.filter((task) => {
    if (task.ownerId) return false;

    if (isTeacher) {
      return task.teacherId === currentUser.id &&
        (
          task.targetSection === "both" ||
          task.targetSection === sectionName
        );
    }

    return task.teacherId === currentUser.teacherId &&
      (
        task.targetSection === "both" ||
        task.targetSection === currentUser.section
      );
  });

  // Only announcements relevant to the selected section.
  const sectionAnnouncements = allAnnouncements.filter((item) => {
    if (isTeacher) {
      return item.teacherId === currentUser.id &&
        (
          item.targetSection === "both" ||
          item.targetSection === sectionName
        );
    }

    return item.teacherId === currentUser.teacherId &&
      (
        item.targetSection === "both" ||
        item.targetSection === currentUser.section
      );
  });

  // Calculate completion using each student's own submission status.
  const completedCount = sectionTasks.filter((task) =>
    isTeacher
      ? false
      : isTaskCompletedForUser(task, currentUser.id)
  ).length;

  const pendingCount = Math.max(
    0,
    sectionTasks.length - completedCount
  );

  const completionRate = sectionTasks.length
    ? Math.round(
        (completedCount / sectionTasks.length) * 100
      )
    : 0;

  // Teachers see section-wide student submission progress.
  const sectionCompletedSubmissions = isTeacher
    ? sectionTasks.reduce((total, task) => {
        const submittedIds = Array.isArray(task.completedBy)
          ? task.completedBy
          : [];

        return total + students.filter((student) =>
          submittedIds.includes(student.id)
        ).length;
      }, 0)
    : 0;

  const sectionPossibleSubmissions = isTeacher
    ? sectionTasks.length * students.length
    : 0;

  const teacherCompletionRate =
    sectionPossibleSubmissions > 0
      ? Math.round(
          (sectionCompletedSubmissions /
            sectionPossibleSubmissions) * 100
        )
      : 0;

  const avatarMarkup = (user) => `
    <button
      type="button"
      class="section-person-avatar profile-open-button"
      data-action="view-profile"
      data-id="${escapeHTML(user.id)}"
      aria-label="View ${escapeHTML(user.name || "user")}'s profile"
    >
      ${
        user.profilePicture
          ? `<img src="${escapeHTML(user.profilePicture)}" alt="">`
          : escapeHTML(initials(user.name))
      }
    </button>
  `;

  const personCard = (user, role) => `
    <article class="section-person-card">
      ${avatarMarkup(user)}

      <div class="section-person-info">
        <h4>
          <button
            type="button"
            class="section-person-name profile-open-button"
            data-action="view-profile"
            data-id="${escapeHTML(user.id)}"
          >
            ${escapeHTML(user.name || "Unnamed user")}
                      </button>
        </h4>

        <p>${escapeHTML(role)}</p>
        <p>${escapeHTML(user.section || "No section")}</p>
      </div>

      <button
        type="button"
        class="section-view-profile"
        data-action="view-profile"
        data-id="${escapeHTML(user.id)}"
      >
        View profile
      </button>
    </article>
  `;

  const studentMarkup = students.length
    ? students.map((student) =>
        personCard(student, "Student")
      ).join("")
    : `
        <div class="section-empty-note">
          No students have registered in ${escapeHTML(sectionName)} yet.
        </div>
      `;

  const teacherMarkup = teachers.length
    ? teachers.map((teacher) =>
        personCard(teacher, "Teacher")
      ).join("")
    : `
        <div class="section-empty-note">
          No linked teacher account was found.
        </div>
      `;

  const taskMarkup = sectionTasks.length
    ? sectionTasks.map((task) => {
        const completed = isTeacher
          ? false
          : isTaskCompletedForUser(task, currentUser.id);

        const deadline = getDeadlineStatus(task);

        return `
          <article class="section-task-row">
            <div class="section-task-main">
              <strong>${escapeHTML(task.title || "Untitled task")}</strong>
              <span>${escapeHTML(task.subject || "No subject")}</span>
              <small>
                Due: ${escapeHTML(formatDate(task.dueDate))}
              </small>
            </div>

            <div class="section-task-badges">
              <span class="section-status ${
                completed ? "is-completed" : "is-pending"
              }">
                ${completed ? "Completed" : "Pending"}
              </span>

              ${
                deadline
                  ? `<span class="section-status is-overdue">
                      ${escapeHTML(deadline.label)}
                    </span>`
                  : ""
              }
            </div>
          </article>
        `;
      }).join("")
    : `
        <div class="section-empty-note">
          No classroom tasks have been assigned to this section yet.
        </div>
      `;

  const announcementMarkup = sectionAnnouncements.length
    ? sectionAnnouncements.map((item) => `
        <article class="section-announcement">
          <h4>${escapeHTML(item.title || "Announcement")}</h4>
          <p>${escapeHTML(item.message || "")}</p>
          <small>
            Posted ${escapeHTML(
              item.createdAt
                ? new Date(item.createdAt).toLocaleDateString("en-PH")
                : "recently"
            )}
          </small>
        </article>
      `).join("")
    : `
        <div class="section-empty-note">
          No announcements for this section yet.
        </div>
      `;

  const selectorMarkup = isTeacher
    ? `
        <label class="section-selector-label" for="sectionTeacherSelector">
          Select classroom section
        </label>

        <select id="sectionTeacherSelector">
          ${SECTIONS.map((section) => `
            <option
              value="${escapeHTML(section)}"
              ${section === sectionName ? "selected" : ""}
            >
              ${escapeHTML(section)}
            </option>
          `).join("")}
        </select>
      `
    : `
        <div class="section-student-lock">
          <span>YOUR ASSIGNED SECTION</span>
          <strong>${escapeHTML(sectionName)}</strong>
          <small>Your account cannot switch to another section.</small>
        </div>
      `;

  container.innerHTML = `
    <div class="section-hero">
      <div>
        <p class="section-eyebrow">
          ${isTeacher ? "TEACHER CLASSROOM MANAGEMENT" : "YOUR CLASSROOM"}
        </p>

        <h2>${escapeHTML(sectionName)}</h2>

        <p>
          ${
            isTeacher
              ? "Review students, classroom tasks, announcements, and submission progress."
              : "View your classmates, assignments, deadlines, and classroom announcements."
          }
        </p>
      </div>

      ${selectorMarkup}
    </div>

    <div class="section-stat-grid">
      <article class="section-stat-card">
        <span>Students</span>
        <strong>${students.length}</strong>
      </article>

      <article class="section-stat-card">
        <span>Classroom Tasks</span>
        <strong>${sectionTasks.length}</strong>
      </article>

      <article class="section-stat-card">
        <span>Announcements</span>
        <strong>${sectionAnnouncements.length}</strong>
      </article>

      <article class="section-stat-card">
        <span>${isTeacher ? "Submission Progress" : "Your Progress"}</span>
        <strong>
          ${isTeacher ? teacherCompletionRate : completionRate}%
        </strong>
      </article>
    </div>

    ${
      isTeacher
        ? `
          <section class="section-panel">
            <h3>Section submission progress</h3>

            <div
              class="section-progress-track"
              role="progressbar"
              aria-label="Section submission progress"
              aria-valuemin="0"
              aria-valuemax="100"
              aria-valuenow="${teacherCompletionRate}"
            >
              <div
                class="section-progress-fill"
                style="width:${teacherCompletionRate}%"
              ></div>
            </div>

            <p>
              ${sectionCompletedSubmissions} of
              ${sectionPossibleSubmissions} possible student submissions
              completed.
            </p>
          </section>
        `
        : `
          <section class="section-panel">
            <h3>Your task progress</h3>

            <div
              class="section-progress-track"
              role="progressbar"
              aria-label="Your task completion progress"
              aria-valuemin="0"
              aria-valuemax="100"
              aria-valuenow="${completionRate}"
            >
              <div
                class="section-progress-fill"
                style="width:${completionRate}%"
              ></div>
            </div>

            <p>
              ${completedCount} completed · ${pendingCount} pending
            </p>
          </section>
        `
    }

    <div class="section-content-grid">
      <section class="section-panel">
        <h3>Class Teacher${teachers.length === 1 ? "" : "s"}</h3>
        <div class="section-people-list">${teacherMarkup}</div>
      </section>

      <section class="section-panel">
        <h3>Classmates</h3>
        <div class="section-people-list">${studentMarkup}</div>
      </section>

      <section class="section-panel">
        <h3>Classroom Tasks</h3>
        <div class="section-task-list">${taskMarkup}</div>
      </section>

      <section class="section-panel">
        <h3>Section Announcements</h3>
        <div class="section-announcement-list">
          ${announcementMarkup}
        </div>
      </section>
    </div>
  `;

  // Re-bind the selector each time the view is rendered.
  const selector = $("sectionTeacherSelector");
    if (selector && isTeacher) {
    selector.addEventListener("change", () => {
      const requestedSection = selector.value;

      if (!SECTIONS.includes(requestedSection)) {
        selectedTeacherSection = SECTIONS[0];
      } else {
        selectedTeacherSection = requestedSection;
      }

      renderSectionView();
    });
  }
}


function renderStudents() {
  if (currentUser?.role !== "teacher") return;

  const allUsers = getUsers();
  const normalize = value => String(value || "").trim().toLowerCase();
  const teacherSection = String(currentUser.section || "").trim();
  const teacherSectionKey = normalize(teacherSection);

  // The Students menu is restricted to the section assigned to this teacher.
  // Do not trust a previously selected section or a section button value.
  selectedStudentSection = teacherSection;

  // Hide and disable section buttons that do not belong to this teacher.
  $$(".student-section-btn").forEach((button) => {
    const isAllowed = normalize(button.dataset.studentSection) === teacherSectionKey;
    button.hidden = !isAllowed;
    button.style.display = isAllowed ? "" : "none";
    button.disabled = !isAllowed;
    button.classList.toggle("active", isAllowed);
    button.setAttribute("aria-pressed", String(isAllowed));
  });

  const container = $("studentDirectoryList");
  if (!container) return;

  if (!SECTIONS.some(section => normalize(section) === teacherSectionKey)) {
    setText("studentSectionHeading", "No section assigned");
    setText("studentSectionDescription", "Your teacher account does not have a valid section assigned.");
    setText("studentCapacityText", "0 student accounts registered");
    setText("capacityBadge", "0 Students");
    container.innerHTML = `
      <div class="empty-state">
        <strong>No valid section assigned</strong>
        <p>Please check your teacher account's section assignment.</p>
      </div>
    `;
    return;
  }

  const students = allUsers
    .filter((user) =>
      user.role === "student" &&
      normalize(user.section) === teacherSectionKey
    )
    .sort((a, b) =>
      String(a.name || "").localeCompare(String(b.name || ""))
    );

  const searchInput = $("studentSearchInput");
  const searchTerm = normalize(searchInput?.value);
  const filteredStudents = searchTerm
    ? students.filter((student) =>
        normalize(student.name).includes(searchTerm) ||
        normalize(student.lrn).includes(searchTerm)
      )
    : students;

  setText("studentSectionHeading", teacherSection);
  setText(
    "studentSectionDescription",
    `${students.length} student${students.length === 1 ? "" : "s"} in ${teacherSection}.`
  );

  container.innerHTML = filteredStudents.length
    ? filteredStudents.map((student) => {
        const tasks = getTasks().filter((task) =>
          task.teacherId === currentUser.id &&
          !task.ownerId &&
          (
            task.targetSection === "both" ||
            normalize(task.targetSection) === normalize(student.section)
          )
        );

        const completed = tasks.filter((task) =>
          isTaskCompletedForUser(task, student.id)
        ).length;

        return `
          <article class="student-card">
            <button type="button"
              class="student-avatar profile-open-button"
              data-action="view-profile"
              data-id="${escapeHTML(student.id)}"
              aria-label="View ${escapeHTML(student.name || "student")}'s profile">
              ${
                student.profilePicture
                  ? `<img src="${escapeHTML(student.profilePicture)}" alt="">`
                  : escapeHTML(initials(student.name))
              }
            </button>

            <div class="student-card-info">
              <h3>
                <button type="button"
                  class="profile-open-button profile-open-name"
                  data-action="view-profile"
                  data-id="${escapeHTML(student.id)}">
                  ${escapeHTML(student.name || "Unnamed student")}
                </button>
              </h3>

              <p>${escapeHTML(student.section || "No section")}</p>
              <small>${completed} of ${tasks.length} tasks completed</small>
            </div>
          </article>
        `;
      }).join("")
    : `
      <div class="empty-state">
        <strong>${students.length === 0 ? `No students in ${escapeHTML(teacherSection)} yet` : "No matching students found"}</strong>
        <p>${students.length === 0
          ? "Students registered in your assigned section will appear here."
          : "Try another name or check the LRN you entered."}</p>
      </div>
    `;

  setText(
    "studentCapacityText",
    `${students.length} student account${students.length === 1 ? "" : "s"} registered`
  );

  setText("capacityBadge", `${students.length} Students`);
}


function addStudent() {

  showToast(

    "Students should register using their LRN and your classroom details.",

    "error"

  );

}

/* =========================================================

   TEACHER PROGRESS

\========================================================= */





function renderTeacherProgress() {
  if (currentUser?.role !== "teacher") return;

  const container = $("teacherProgressTable");
  if (!container) return;

  const normalize = value =>
    String(value || "").trim().toLowerCase();

  const allUsers = getUsers();
  const allTasks = getTasks();

  // Include students connected to this teacher OR
  // students registered in this teacher's classroom section.
 const students = getUsers()
  .filter((user) =>
    user.role === "student" &&
    (
      user.teacherId === currentUser.id ||
      (
        String(user.section || "").trim().toLowerCase() ===
        String(currentUser.section || "").trim().toLowerCase()
      )
    )
  )
    
    .sort((a, b) =>
      String(a.name || "").localeCompare(String(b.name || ""))
    );

  const tasks = allTasks.filter(task =>
    task.teacherId === currentUser.id &&
    !task.ownerId
  );

  if (students.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <strong>No student accounts found</strong>
        <p>
          Check that the student registered in your classroom
          and selected the correct section.
        </p>
      </div>
    `;
    return;
  }

  const rows = students.map(student => {
    const assigned = tasks.filter(task =>
      task.targetSection === "both" ||
      normalize(task.targetSection) === normalize(student.section)
    );

    const completed = assigned.filter(task =>
      isTaskCompletedForUser(task, student.id)
    ).length;

    const total = assigned.length;
    const pending = total - completed;
    const percent = total
      ? Math.round((completed / total) * 100)
      : 0;

    return `
      <tr>
        <td>${escapeHTML(student.name || "Unnamed student")}</td>
        <td>${escapeHTML(student.section || "No section")}</td>
        <td>${total}</td>
        <td>${completed}</td>
        <td>${pending}</td>
        <td>
          <div class="progress-track"
               role="progressbar"
               aria-valuemin="0"
               aria-valuemax="100"
               aria-valuenow="${percent}">
            <div class="progress-fill"
                 style="width:${percent}%"></div>
          </div>
          <small>${percent}%</small>
        </td>
      </tr>
    `;
  }).join("");

  container.innerHTML = `
    <div class="progress-table-wrapper">
      <table class="progress-table">
        <thead>
          <tr>
            <th>Student</th>
            <th>Section</th>
            <th>Total</th>
            <th>Completed</th>
            <th>Pending</th>
            <th>Progress</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}





/* =========================================================

   CLASSROOM SETTINGS

\========================================================= */



function handleRoomSetup(event) {

  event.preventDefault();
    if (currentUser?.role !== "teacher") return;



  const section = $("roomSetupSection")?.value || "";

  const password = $("roomSetupPassword")?.value || "";

  const confirmPassword = $("roomSetupPasswordConfirm")?.value || "";



  setError("roomSetupError", "");



  if (!section || !password) {

    setError("roomSetupError", "Please complete all fields.");

    return;

  }



  if (password.length < 4) {

    setError("roomSetupError", "Room password must be at least 4 characters.");

    return;

  }



  if (password !== confirmPassword) {

    setError("roomSetupError", "Room passwords do not match.");

    return;

  }



  const users = getUsers();

  const index = users.findIndex((user) => user.id === currentUser.id);



  if (index < 0) return;



  users[index].section = section;

  users[index].roomPassword = password;



  if (!saveUsers(users)) return;



  currentUser = users[index];



  if ($("roomSetupForm")) $("roomSetupForm").reset();



  setError("roomSetupError", "");

  updateUserInterface();

  refreshAll();



  showToast("Classroom settings saved.");

}



/* =========================================================

   EVENT DELEGATION FOR DYNAMIC CARDS

\========================================================= */



function handleDynamicActions(event) {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const action = button.dataset.action;
  const id = button.dataset.id;
  if (action === "close-profile") { closeProfileViewer(); return; }
  if (action === "view-profile") { if (id) openProfileViewer(id); return; }
  if (!id) return;
  switch (action) {
    case "edit-task": {
      const task = getTasks().find((item) =>
        item.id === id && item.teacherId === currentUser?.id
      );
      if (task) openTaskForm(task);
      break;
    }

    case "delete-task":
      deleteTask(id);
      break;

    case "toggle-submissions":
      toggleTaskSubmissionAccess(id);
      break;

    case "toggle-task":
      toggleTaskCompletion(id);
      break;

    case "submit-proof":
      openStudentSubmission(id);
      break;
    case "edit-submission":
      openEditStudentSubmission(id);
      break;

    case "approve-submission":
      reviewStudentSubmission(id, button.dataset.studentId, "approved");
      break;

    case "request-revision":
      reviewStudentSubmission(id, button.dataset.studentId, "revision");
      break;

    case "task-comment": {
      const input = button.closest(".task-card")?.querySelector("[data-task-comment-input]");
      addTaskComment(id, input);
      break;
    }

    case "toggle-task-comments":
      toggleComments(button, ".task-comments");
      break;

    case "edit-task-comment":
      editOrDeleteComment("task", id, button.dataset.commentId, "edit");
      break;

    case "delete-task-comment":
      editOrDeleteComment("task", id, button.dataset.commentId, "delete");
      break;

    case "announcement-comment": {
      const input = button.closest(".announcement-card")?.querySelector("[data-announcement-comment-input]");
      addAnnouncementComment(id, input);
      break;
    }

    case "toggle-announcement-comments":
      toggleComments(button, ".announcement-comments");
      break;

    case "edit-announcement-comment":
      editOrDeleteComment("announcement", id, button.dataset.commentId, "edit");
      break;

    case "delete-announcement-comment":
      editOrDeleteComment("announcement", id, button.dataset.commentId, "delete");
      break;

    case "delete-announcement":
      deleteAnnouncement(id);
      break;

    default:
      break;
      
case "approve-submission":
  reviewStudentSubmission(id, button.dataset.studentId, "approved");
  break;

case "mark-incomplete":
  reviewStudentSubmission(id, button.dataset.studentId, "incomplete");
  break;

case "request-revision":
  reviewStudentSubmission(id, button.dataset.studentId, "revision");
  break;

  }
}



function refreshAll() {
  if (!currentUser) return;

  updateUserInterface();

  renderTasks();
  renderAnnouncements();

  if (currentUser.role === "teacher") {
    renderStudents();
    renderTeacherProgress();
  }

  if (currentView === "section") {
    renderSectionView();
  }
}




/* =========================================================

   EVENT LISTENERS

\========================================================= */



function bind(id, eventName, callback) {

  const element = $(id);

  if (element) element.addEventListener(eventName, callback);

}



function initializeEventListeners() {

  bind("studentRoleBtn", "click", () => selectRole("student"));

  bind("teacherRoleBtn", "click", () => selectRole("teacher"));



  bind("loginForm", "submit", handleLogin);

  bind("teacherRegisterForm", "submit", handleTeacherRegistration);

  bind("studentRegisterForm", "submit", handleStudentRegistration);



  bind("showTeacherRegister", "click", () => showAuthPanel("teacher"));

  bind("showStudentRegister", "click", () => showAuthPanel("student"));

  bind("backFromTeacherRegister", "click", () => showAuthPanel("login"));

  bind("backFromStudentRegister", "click", () => showAuthPanel("login"));



  bind("passwordToggle", "click", () => {

    const input = $("loginPassword");
        if (!input) return;



    const visible = input.type === "password";

    makePasswordInputVisible("loginPassword", visible);



    const button = $("passwordToggle");

    if (button) {

      button.textContent = visible ? "🙈" : "👁";

      button.setAttribute(

        "aria-label",

        visible ? "Hide password" : "Show password"

      );

    }

  });



  bind("logoutBtn", "click", logout);



  bind("profileForm", "submit", handleProfileSave);

  bind("removeProfilePictureBtn", "click", removeProfilePicture);



  bind("taskForm", "submit", handleTaskSubmit);

  bind("addTaskBtn", "click", () => openTaskForm());

  bind("cancelTaskBtn", "click", cancelTaskForm);



  bind("taskSearch", "input", renderTasks);

  bind("taskFilter", "change", renderTasks);

  bind("taskTypeFilter", "change", renderTasks);



  bind("announcementForm", "submit", handleAnnouncementSubmit);

  bind("addAnnouncementBtn", "click", openAnnouncementForm);

  bind("cancelAnnouncementBtn", "click", cancelAnnouncementForm);



  bind("roomSetupForm", "submit", handleRoomSetup);



  bind("studentSearchInput", "input", () => {

    renderStudents();

  });



  $$(".nav-btn").forEach((button) => {

    button.addEventListener("click", () => navigateFromButton(button));

  });



  $$("[data-go]").forEach((button) => {

    button.addEventListener("click", () => navigateFromButton(button));

  });



  $$(".student-section-btn").forEach((button) => {

    button.addEventListener("click", () => {

      const requestedSection = String(button.dataset.studentSection || "").trim().toLowerCase();
      const assignedSection = String(currentUser?.section || "").trim().toLowerCase();

      // Ignore attempts to switch to a section not assigned to this teacher.
      if (currentUser?.role !== "teacher" || requestedSection !== assignedSection) {
        selectedStudentSection = currentUser?.section || "";
        renderStudents();
        return;
      }

      selectedStudentSection = currentUser.section;



      $$(".student-section-btn").forEach((item) => {

        const active = item === button;

        item.classList.toggle("active", active);

        item.setAttribute("aria-pressed", String(active));

      });



      renderStudents();

    });

  });



  document.addEventListener("click", handleDynamicActions);



  // Enter in the comment field also submits the comment.

  document.addEventListener("keydown", (event) => {

    if (event.key !== "Enter" || event.shiftKey) return;



    const target = event.target;



    if (!(target instanceof HTMLInputElement)) return;



    if (target.matches("[data-task-comment-input]")) {

      event.preventDefault();

      addTaskComment(target.dataset.taskId, target);

    } else if (target.matches("[data-announcement-comment-input]")) {

      event.preventDefault();

      addAnnouncementComment(target.dataset.announcementId, target);

    }

  });

}



/* =========================================================

   START APPLICATION

\========================================================= */



function initializeSchoovaMate() {

  initializeStorage();

  ensureStudentClassroomFields();

  initializeEventListeners();



  showAuthPanel("login");

  setVisible("dashboardPage", false);

  setVisible("authPage", true);



  restoreLogin();

}



if (document.readyState === "loading") {

  document.addEventListener("DOMContentLoaded", initializeSchoovaMate);

} else {

  initializeSchoovaMate();

}
