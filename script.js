/* ==========================================================================
   Customer Management System - Application Logic
   Everything is plain JavaScript, no libraries. The file is split into
   numbered sections so the flow is easy to follow during the viva.
   ========================================================================== */

/* ---------- 1. Storage Key, Statuses & Colours ---------- */

const STORAGE_KEY = "icet-customers-v1";

const STATUS_LIST = ["Enquiry", "Follow-up", "Enrolled", "Lost"];

const STATUS_COLORS = {
    "Enquiry": "var(--s-enquiry)",
    "Follow-up": "var(--s-follow)",
    "Enrolled": "var(--s-enrolled)",
    "Lost": "var(--s-lost)"
};

/* ---------- 2. Elements From index.html ---------- */

const statsBox = document.getElementById("stats");
const rowsBox = document.getElementById("rows");
const emptyBox = document.getElementById("empty");
const searchBox = document.getElementById("q");
const filterBox = document.getElementById("filter");

const formPanel = document.getElementById("form");
const formTitle = document.getElementById("formTitle");
const errorBox = document.getElementById("err");

const nameInput = document.getElementById("f-name");
const phoneInput = document.getElementById("f-phone");
const emailInput = document.getElementById("f-email");
const courseSelect = document.getElementById("f-course");
const statusSelect = document.getElementById("f-status");
const notesBox = document.getElementById("f-notes");

const addButton = document.getElementById("add");
const saveButton = document.getElementById("save");
const cancelButton = document.getElementById("cancel");
const themeButton = document.getElementById("theme");

/* ---------- 3. State ---------- */

let customers = [];
let editingId = null;
let pendingDeleteId = null;

/* ---------- 4. Loading & Saving ---------- */

function todayString() {
    return new Date().toISOString().slice(0, 10);
}

function loadCustomers() {
    let saved = null;
    try {
        saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    } catch (err) {
        saved = null;
    }

    if (saved && saved.length > 0) {
        return saved;
    }

    // Nothing in storage yet, so start with a few sample customers.
    let today = todayString();
    return [
        {
            id: 1,
            name: "Nimal Perera",
            phone: "0771234567",
            email: "nimal@example.com",
            course: "Java Programming",
            status: "Enquiry",
            notes: "Asked about evening batches.",
            date: today
        },
        {
            id: 2,
            name: "Kavindi Silva",
            phone: "0712345678",
            email: "kavindi@example.com",
            course: "SQL & DBMS",
            status: "Follow-up",
            notes: "Call back on Friday.",
            date: today
        },
        {
            id: 3,
            name: "Tharindu Fernando",
            phone: "0759876543",
            email: "tharindu@example.com",
            course: "Web Development",
            status: "Enrolled",
            notes: "Paid first instalment.",
            date: today
        }
    ];
}

function saveCustomers() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(customers));
    } catch (err) {
        // Storage can be full or blocked in private mode. The table still
        // works for the current visit, so there is nothing else to do here.
    }
}

/* ---------- 5. Small Helpers ---------- */

// Names and notes are typed by the user, so they are escaped before they
// go inside innerHTML. Otherwise someone could save HTML and break the table.
function escapeHtml(value) {
    let div = document.createElement("div");
    div.textContent = value === undefined || value === null ? "" : String(value);
    return div.innerHTML;
}

function validateForm() {
    let name = nameInput.value.trim();
    let phone = phoneInput.value.trim();
    let email = emailInput.value.trim();

    if (name === "") {
        return "Enter the customer's name.";
    }
    if (!/^[0-9+\s-]{7,15}$/.test(phone)) {
        return "Enter a valid phone number, for example 0771234567.";
    }
    if (email !== "" && !/^\S+@\S+\.\S+$/.test(email)) {
        return "Enter a valid email address or leave it empty.";
    }
    return "";
}

/* ---------- 6. Drawing The Table ---------- */

function visibleCustomers() {
    let query = searchBox.value.trim().toLowerCase();
    let status = filterBox.value;
    let result = [];

    for (let i = 0; i < customers.length; i++) {
        let c = customers[i];

        if (status !== "" && c.status !== status) {
            continue;
        }

        if (query !== "") {
            let text = c.name + " " + c.phone + " " + (c.email || "") + " " + c.course;
            if (text.toLowerCase().indexOf(query) === -1) {
                continue;
            }
        }

        result.push(c);
    }

    // Newest customer first (id comes from Date.now()).
    result.sort(function (a, b) {
        return b.id - a.id;
    });

    return result;
}

function renderStats() {
    let counts = { "Enquiry": 0, "Follow-up": 0, "Enrolled": 0, "Lost": 0 };

    for (let i = 0; i < customers.length; i++) {
        let status = customers[i].status;
        if (counts[status] === undefined) {
            counts[status] = 0;
        }
        counts[status]++;
    }

    let html = '<div class="stat" style="--c:var(--brand)">';
    html += "<b>" + customers.length + "</b><span>Total customers</span></div>";

    for (let i = 0; i < STATUS_LIST.length; i++) {
        let status = STATUS_LIST[i];
        html += '<div class="stat" style="--c:' + STATUS_COLORS[status] + '">';
        html += "<b>" + counts[status] + "</b><span>" + status + "</span></div>";
    }

    statsBox.innerHTML = html;
}

function actionButtons(c) {
    if (pendingDeleteId === c.id) {
        let html = "<span>Delete this customer?</span>";
        html += '<button class="btn sm danger" data-action="confirm-delete" data-id="' + c.id + '">Yes, delete</button>';
        html += '<button class="btn sm" data-action="cancel-delete">Keep</button>';
        return html;
    }

    let buttons = '<button class="btn sm" data-action="edit" data-id="' + c.id + '">Edit</button>';
    buttons += '<button class="btn sm danger" data-action="delete" data-id="' + c.id + '">Delete</button>';
    return buttons;
}

function rowHtml(c) {
    let contact = escapeHtml(c.phone);
    if (c.email) {
        contact += " &middot; " + escapeHtml(c.email);
    }

    let notes = "";
    if (c.notes) {
        notes = "<small>" + escapeHtml(c.notes) + "</small>";
    }

    let html = "<tr>";
    html += "<td><b>" + escapeHtml(c.name) + "</b>";
    html += "<small>" + contact + "</small>" + notes + "</td>";
    html += "<td>" + escapeHtml(c.course) + "</td>";
    html += '<td><span class="tag" style="--c:' + STATUS_COLORS[c.status] + '">';
    html += escapeHtml(c.status) + "</span></td>";
    html += "<td>" + escapeHtml(c.date) + "</td>";
    html += '<td><div class="rowact">' + actionButtons(c) + "</div></td>";
    html += "</tr>";

    return html;
}

function renderCustomers() {
    let shown = visibleCustomers();
    let html = "";

    for (let i = 0; i < shown.length; i++) {
        html += rowHtml(shown[i]);
    }

    rowsBox.innerHTML = html;
    emptyBox.hidden = shown.length > 0;

    renderStats();
}

/* ---------- 7. Add / Edit Form ---------- */

function openForm(c) {
    if (c) {
        editingId = c.id;
        formTitle.textContent = "Edit customer";
        nameInput.value = c.name;
        phoneInput.value = c.phone;
        emailInput.value = c.email || "";
        courseSelect.value = c.course;
        statusSelect.value = c.status;
        notesBox.value = c.notes || "";
    } else {
        editingId = null;
        formTitle.textContent = "Add customer";
        nameInput.value = "";
        phoneInput.value = "";
        emailInput.value = "";
        courseSelect.value = "Java Programming";
        statusSelect.value = "Enquiry";
        notesBox.value = "";
    }

    errorBox.textContent = "";
    formPanel.hidden = false;
    nameInput.focus();
}

function closeForm() {
    formPanel.hidden = true;
    editingId = null;
}

function saveCustomer() {
    let error = validateForm();
    if (error !== "") {
        errorBox.textContent = error;
        return;
    }

    let name = nameInput.value.trim();
    let phone = phoneInput.value.trim();
    let email = emailInput.value.trim();

    if (editingId === null) {
        customers.push({
            id: Date.now(),
            name: name,
            phone: phone,
            email: email,
            course: courseSelect.value,
            status: statusSelect.value,
            notes: notesBox.value.trim(),
            date: todayString()
        });
    } else {
        for (let i = 0; i < customers.length; i++) {
            if (customers[i].id === editingId) {
                customers[i].name = name;
                customers[i].phone = phone;
                customers[i].email = email;
                customers[i].course = courseSelect.value;
                customers[i].status = statusSelect.value;
                customers[i].notes = notesBox.value.trim();
            }
        }
    }

    saveCustomers();
    closeForm();
    renderCustomers();
}

/* ---------- 8. Events ---------- */

addButton.addEventListener("click", function () {
    openForm(null);
});

cancelButton.addEventListener("click", closeForm);
saveButton.addEventListener("click", saveCustomer);

rowsBox.addEventListener("click", function (event) {
    let button = event.target.closest("button");
    if (!button) {
        return;
    }

    let action = button.getAttribute("data-action");
    let id = Number(button.getAttribute("data-id"));

    if (action === "edit") {
        for (let i = 0; i < customers.length; i++) {
            if (customers[i].id === id) {
                openForm(customers[i]);
            }
        }
    } else if (action === "delete") {
        pendingDeleteId = id;
        renderCustomers();
    } else if (action === "cancel-delete") {
        pendingDeleteId = null;
        renderCustomers();
    } else if (action === "confirm-delete") {
        customers = customers.filter(function (c) {
            return c.id !== id;
        });
        pendingDeleteId = null;
        saveCustomers();
        renderCustomers();
    }
});

searchBox.addEventListener("input", renderCustomers);
filterBox.addEventListener("change", renderCustomers);

// The CSS follows the system theme unless data-theme is set, so the button
// just asks "what am I showing right now?" and switches to the other one.
themeButton.addEventListener("click", function () {
    let root = document.documentElement;
    let current = root.getAttribute("data-theme");

    let systemDark = false;
    if (window.matchMedia) {
        systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    }

    let showingDark = current === "dark" || (current !== "light" && systemDark);
    root.setAttribute("data-theme", showingDark ? "light" : "dark");
});

/* ---------- 9. Start ---------- */

customers = loadCustomers();
renderCustomers();
