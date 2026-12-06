const form = document.getElementById("studentForm");
const studentIdInput = document.getElementById("studentId");
const studentList = document.getElementById("studentsList");
const statusMessage = document.getElementById("statusMessage");
const submitButton = document.getElementById("submitBtn");
const cancelEditButton = document.getElementById("cancelEditBtn");
const API_BASE_URL = `${window.location.protocol}//${window.location.hostname}:3000`;
let students = [];

function setStatus(message, type) {
    if (!statusMessage) return;
    statusMessage.textContent = message;
    statusMessage.className = `alert alert-${type}`;
}

async function requestJson(url, options) {
    const response = await fetch(`${API_BASE_URL}${url}`, options);
    let result;
    try {
        result = await response.json();
    } catch (error) {
        throw new Error(response.status === 404
            ? "API route not found. Restart the backend server."
            : `The server returned an invalid response (HTTP ${response.status}).`);
    }

    if (!response.ok) {
        throw new Error(result.message || "The request could not be completed.");
    }
    return result;
}

function renderStudents() {
    const count = document.getElementById("studentCount");
    if (count) count.textContent = students.length;
    studentList.replaceChildren();

    if (students.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 4;
        cell.className = "empty-state";
        cell.textContent = "No student records yet. Add a student to get started.";
        row.appendChild(cell);
        studentList.appendChild(row);
        return;
    }

    students.forEach(student => {
        const row = document.createElement("tr");
        const nameCell = document.createElement("td");
        nameCell.className = "student-name";
        nameCell.textContent = student.name;
        row.appendChild(nameCell);

        [student.email, student.course].forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        const actionsCell = document.createElement("td");
        actionsCell.className = "text-end text-nowrap";
        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "btn btn-sm btn-outline-primary action-btn me-1";
        editButton.dataset.action = "edit";
        editButton.dataset.studentId = student._id;
        editButton.textContent = "Edit";

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "btn btn-sm btn-outline-danger action-btn";
        deleteButton.dataset.action = "delete";
        deleteButton.dataset.studentId = student._id;
        deleteButton.textContent = "Delete";
        actionsCell.append(editButton, deleteButton);
        row.appendChild(actionsCell);
        studentList.appendChild(row);
    });
}

async function loadStudents() {
    studentList.innerHTML = '<tr><td colspan="4" class="empty-state">Loading students...</td></tr>';
    students = await requestJson("/studentslist", { method: "GET" });
    if (!Array.isArray(students)) throw new Error("The server returned an invalid student list.");
    renderStudents();
}

function resetForm() {
    form.reset();
    studentIdInput.value = "";
    document.getElementById("formTitle").textContent = "Add a student";
    submitButton.textContent = "Add student";
    cancelEditButton.classList.add("d-none");
}

if (form) {
    form.addEventListener("submit", async event => {
        event.preventDefault();
        const id = studentIdInput.value;
        const student = {
            name: document.getElementById("name").value.trim(),
            email: document.getElementById("email").value.trim(),
            course: document.getElementById("course").value.trim()
        };

        try {
            const result = await requestJson(id ? `/students/${encodeURIComponent(id)}` : "/students", {
                method: id ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(student)
            });
            resetForm();
            setStatus(result.message || (id ? "Student updated." : "Student added."), "success");
            try {
                await loadStudents();
            } catch (error) {
                setStatus(`Saved successfully, but the list could not be refreshed: ${error.message}`, "warning");
            }
        } catch (error) {
            setStatus(error.message || "Unable to save the student.", "danger");
        }
    });

    cancelEditButton.addEventListener("click", resetForm);

    document.getElementById("refreshBtn").addEventListener("click", async () => {
        try {
            await loadStudents();
            statusMessage.classList.add("d-none");
        } catch (error) {
            setStatus(error.message || "Unable to load students.", "danger");
        }
    });

    studentList.addEventListener("click", async event => {
        const button = event.target.closest("button[data-action]");
        if (!button) return;
        const student = students.find(item => item._id === button.dataset.studentId);
        if (!student) return;

        if (button.dataset.action === "edit") {
            studentIdInput.value = student._id;
            document.getElementById("name").value = student.name;
            document.getElementById("email").value = student.email;
            document.getElementById("course").value = student.course;
            document.getElementById("formTitle").textContent = "Edit student";
            submitButton.textContent = "Save changes";
            cancelEditButton.classList.remove("d-none");
            document.getElementById("name").focus();
            return;
        }

        if (button.dataset.action === "delete" && window.confirm(`Delete ${student.name}'s record?`)) {
            try {
                const result = await requestJson(`/students/${encodeURIComponent(student._id)}`, { method: "DELETE" });
                if (studentIdInput.value === student._id) resetForm();
                setStatus(result.message || "Student deleted.", "success");
                try {
                    await loadStudents();
                } catch (error) {
                    setStatus(`Deleted successfully, but the list could not be refreshed: ${error.message}`, "warning");
                }
            } catch (error) {
                setStatus(error.message || "Unable to delete the student.", "danger");
            }
        }
    });

    loadStudents().catch(error => setStatus(error.message || "Unable to load students.", "danger"));
}

const dashboardStudentCount = document.getElementById("dashboardStudentCount");
if (dashboardStudentCount) {
    requestJson("/studentslist", { method: "GET" })
        .then(records => {
            dashboardStudentCount.textContent = Array.isArray(records) ? records.length : "--";
        })
        .catch(() => {
            dashboardStudentCount.textContent = "--";
        });
}
