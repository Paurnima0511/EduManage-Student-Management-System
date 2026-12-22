/* =========================================
   EDUMANAGE - STUDENT MANAGEMENT SYSTEM
   Complete Vanilla JavaScript
========================================= */

(() => {
    "use strict";

    const STORAGE_KEY = "edumanage_complete_v1";

    const $ = (id) => document.getElementById(id);

    const today = () => new Date().toISOString().slice(0, 10);

    const money = (amount) =>
        "₹" + Number(amount || 0).toLocaleString("en-IN", {
            maximumFractionDigits: 0
        });

    const escapeHTML = (value) =>
        String(value ?? "").replace(/[&<>"']/g, (character) => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[character]));

    const uid = (prefix) =>
        prefix + "-" + Date.now().toString(36) +
        Math.random().toString(36).slice(2, 6);


    /* =========================================
       DEFAULT APPLICATION DATA
    ========================================= */

    const defaultState = () => ({
        courses: [
            {
                id: "c-web",
                name: "Web Development",
                duration: "6 months",
                fee: 15000,
                description:
                    "Build modern websites with HTML, CSS and JavaScript."
            },
            {
                id: "c-data",
                name: "Data Analytics",
                duration: "4 months",
                fee: 12000,
                description:
                    "Learn data handling, analysis and visualization."
            },
            {
                id: "c-design",
                name: "UI/UX Design",
                duration: "3 months",
                fee: 10000,
                description:
                    "Create intuitive and user-friendly digital experiences."
            }
        ],

        students: [],
        attendance: {},
        payments: []
    });


    let state;
    let charts = {};


    /* =========================================
       LOCAL STORAGE
    ========================================= */

    function loadState() {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);

            if (!saved) {
                return defaultState();
            }

            const parsed = JSON.parse(saved);

            return {
                courses: Array.isArray(parsed.courses)
                    ? parsed.courses
                    : defaultState().courses,

                students: Array.isArray(parsed.students)
                    ? parsed.students
                    : [],

                attendance: parsed.attendance || {},

                payments: Array.isArray(parsed.payments)
                    ? parsed.payments
                    : []
            };

        } catch (error) {
            return defaultState();
        }
    }


    function saveState() {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(state)
        );
    }


    /* =========================================
       NOTIFICATION
    ========================================= */

    function toast(message, error = false) {
        const element = $("toast");

        element.textContent = message;

        element.classList.toggle("error", error);
        element.classList.add("show");

        clearTimeout(toast.timer);

        toast.timer = setTimeout(() => {
            element.classList.remove("show");
        }, 2800);
    }


    /* =========================================
       MODAL FUNCTIONS
    ========================================= */

    function openModal(id) {
        $(id).classList.add("show");
    }


    function closeModal(id) {
        $(id).classList.remove("show");
    }


    /* =========================================
       STUDENT AND COURSE HELPERS
    ========================================= */

    function studentCourse(student) {
        return state.courses.find(
            course => course.id === student.courseId
        );
    }


    function studentPaid(studentId) {
        return state.payments
            .filter(payment => payment.studentId === studentId)
            .reduce(
                (sum, payment) => sum + Number(payment.amount),
                0
            );
    }


    function studentFee(student) {
        return Number(studentCourse(student)?.fee || 0);
    }


    function studentBalance(student) {
        return Math.max(
            0,
            studentFee(student) - studentPaid(student.id)
        );
    }


    function initials(name) {
        return String(name || "?")
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(word => word[0])
            .join("")
            .toUpperCase();
    }


    function emptyRow(columns, message) {
        return `
            <tr>
                <td colspan="${columns}" class="empty-cell">
                    ${escapeHTML(message)}
                </td>
            </tr>
        `;
    }


    /* =========================================
       PAGE NAVIGATION
    ========================================= */

    function setPage(page) {

        document.querySelectorAll(".page-section").forEach(section => {
            section.classList.toggle(
                "active",
                section.id === page
            );
        });

        document.querySelectorAll(".nav-link").forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.page === page
            );
        });

        const pageNames = {
            dashboard: "Dashboard",
            students: "Students",
            courses: "Courses",
            attendance: "Attendance",
            fees: "Fees Management",
            reports: "Reports"
        };

        $("pageTitle").textContent =
            pageNames[page] || "Dashboard";

        $("sidebar").classList.remove("open");

        if (page === "reports") {
            renderCharts();
        }
    }


    /* =========================================
       DROPDOWN POPULATION
    ========================================= */

    function populateCourseSelects() {

        const options = state.courses.map(course => `
            <option value="${escapeHTML(course.id)}">
                ${escapeHTML(course.name)}
            </option>
        `).join("");

        $("studentCourse").innerHTML =
            options || '<option value="">Add a course first</option>';

        $("studentCourseFilter").innerHTML = `
            <option value="all">All courses</option>
            ${state.courses.map(course => `
                <option value="${escapeHTML(course.id)}">
                    ${escapeHTML(course.name)}
                </option>
            `).join("")}
        `;
    }


    /* =========================================
       DASHBOARD
    ========================================= */

    function renderDashboard() {

        const activeStudents = state.students.filter(
            student => student.status === "Active"
        ).length;

        const pendingFees = state.students.reduce(
            (sum, student) => sum + studentBalance(student),
            0
        );

        $("totalStudents").textContent =
            state.students.length;

        $("activeStudents").textContent =
            activeStudents;

        $("totalCourses").textContent =
            state.courses.length;

        $("pendingFees").textContent =
            money(pendingFees);


        const recentStudents = [...state.students]
            .sort((a, b) => b.createdAt - a.createdAt)
            .slice(0, 5);


        $("recentStudentsTable").innerHTML =
            recentStudents.length

                ? recentStudents.map(student => `
                    <tr>
                        <td>
                            <div class="student-cell">
                                <span class="mini-avatar">
                                    ${escapeHTML(initials(student.name))}
                                </span>

                                <div>
                                    <strong>
                                        ${escapeHTML(student.name)}
                                    </strong>

                                    <small>
                                        ${escapeHTML(student.studentCode)}
                                    </small>
                                </div>
                            </div>
                        </td>

                        <td>
                            ${escapeHTML(studentCourse(student)?.name || "—")}
                        </td>

                        <td>
                            <span class="status-pill ${student.status.toLowerCase()}">
                                ${escapeHTML(student.status)}
                            </span>
                        </td>
                    </tr>
                `).join("")

                : emptyRow(
                    3,
                    "No students yet. Add your first student."
                );


        renderAttendanceSummary();
        renderCharts();
    }


    /* =========================================
       STUDENT MANAGEMENT
    ========================================= */

    function renderStudents() {

        const query = $("studentSearch")
            .value.trim().toLowerCase();

        const status = $("studentStatusFilter").value;

        const course = $("studentCourseFilter").value;


        const filteredStudents = state.students.filter(student => {

            const matchesStatus =
                status === "all" || student.status === status;

            const matchesCourse =
                course === "all" || student.courseId === course;

            const searchableText = [
                student.name,
                student.email,
                student.studentCode,
                student.phone
            ].join(" ").toLowerCase();

            const matchesSearch =
                searchableText.includes(query);

            return matchesStatus &&
                matchesCourse &&
                matchesSearch;
        });


        $("studentsTable").innerHTML =
            filteredStudents.length

                ? filteredStudents.map(student => `
                    <tr>

                        <td>
                            <strong>
                                ${escapeHTML(student.studentCode)}
                            </strong>
                        </td>

                        <td>
                            <div class="student-cell">

                                <span class="mini-avatar">
                                    ${escapeHTML(initials(student.name))}
                                </span>

                                <div>
                                    <strong>
                                        ${escapeHTML(student.name)}
                                    </strong>

                                    <small>
                                        ${escapeHTML(student.phone || "No phone")}
                                    </small>
                                </div>

                            </div>
                        </td>

                        <td>${escapeHTML(student.email)}</td>

                        <td>
                            ${escapeHTML(studentCourse(student)?.name || "Course removed")}
                        </td>

                        <td>${escapeHTML(student.joinDate || "—")}</td>

                        <td>
                            <span class="status-pill ${student.status.toLowerCase()}">
                                ${escapeHTML(student.status)}
                            </span>
                        </td>

                        <td>
                            <div class="action-group">

                                <button
                                    class="action-btn"
                                    data-edit-student="${escapeHTML(student.id)}"
                                >
                                    Edit
                                </button>

                                <button
                                    class="action-btn"
                                    data-delete-student="${escapeHTML(student.id)}"
                                >
                                    Delete
                                </button>

                            </div>
                        </td>

                    </tr>
                `).join("")

                : emptyRow(
                    7,
                    "No matching students found."
                );


        $("studentCountLabel").textContent =
            `Showing ${filteredStudents.length} of ${state.students.length} students`;
    }


    /* =========================================
       COURSE MANAGEMENT
    ========================================= */

    function renderCourses() {

        $("courseGrid").innerHTML =

            state.courses.length

                ? state.courses.map((course, index) => `
                    <article class="course-card">

                        <div class="course-card-top">

                            <span class="course-symbol">
                                ${["▤", "⌘", "✦", "◈"][index % 4]}
                            </span>

                            <div class="course-actions">

                                <button
                                    class="action-btn"
                                    data-edit-course="${escapeHTML(course.id)}"
                                >
                                    Edit
                                </button>

                                <button
                                    class="action-btn"
                                    data-delete-course="${escapeHTML(course.id)}"
                                >
                                    Delete
                                </button>

                            </div>

                        </div>

                        <h3>${escapeHTML(course.name)}</h3>

                        <p>
                            ${escapeHTML(course.description || "No description added.")}
                        </p>

                        <div class="course-meta">
                            <span>${escapeHTML(course.duration)}</span>
                            <strong>${money(course.fee)}</strong>
                        </div>

                        <div class="course-meta">
                            <span>Enrolled students</span>

                            <strong>
                                ${state.students.filter(
                                    student => student.courseId === course.id
                                ).length}
                            </strong>
                        </div>

                    </article>
                `).join("")

                : '<div class="panel">No courses available. Add your first course.</div>';
    }


    /* =========================================
       ATTENDANCE MANAGEMENT
    ========================================= */

    function renderAttendance() {

        const date = $("attendanceDate").value || today();

        const records = state.attendance[date] || {};

        const students = state.students.filter(
            student => student.status === "Active"
        );


        $("attendanceTable").innerHTML =

            students.length

                ? students.map(student => `
                    <tr>

                        <td>
                            <div class="student-cell">

                                <span class="mini-avatar">
                                    ${escapeHTML(initials(student.name))}
                                </span>

                                <div>
                                    <strong>
                                        ${escapeHTML(student.name)}
                                    </strong>

                                    <small>
                                        ${escapeHTML(student.studentCode)}
                                    </small>
                                </div>

                            </div>
                        </td>

                        <td>
                            ${escapeHTML(studentCourse(student)?.name || "—")}
                        </td>

                        <td>
                            <select
                                class="select-control attendance-select"
                                data-attendance-student="${escapeHTML(student.id)}"
                            >
                                <option value="">Not marked</option>

                                <option
                                    value="Present"
                                    ${records[student.id] === "Present" ? "selected" : ""}
                                >
                                    Present
                                </option>

                                <option
                                    value="Absent"
                                    ${records[student.id] === "Absent" ? "selected" : ""}
                                >
                                    Absent
                                </option>

                            </select>
                        </td>

                    </tr>
                `).join("")

                : emptyRow(
                    3,
                    "Add active students to take attendance."
                );


        $("attendanceMessage").textContent =
            `Attendance date: ${date} · ${Object.keys(records).length} record(s) currently saved`;
    }


    function renderAttendanceSummary() {

        const records = state.attendance[today()] || {};

        const total = state.students.filter(
            student => student.status === "Active"
        ).length;

        const present = Object.values(records)
            .filter(value => value === "Present").length;

        const absent = Object.values(records)
            .filter(value => value === "Absent").length;

        const unmarked = Math.max(
            0,
            total - present - absent
        );

        const rate = total
            ? Math.round((present / total) * 100)
            : 0;


        $("presentCount").textContent = present;
        $("absentCount").textContent = absent;
        $("unmarkedCount").textContent = unmarked;
        $("attendanceRate").textContent = rate + "%";
    }


    /* =========================================
       FEES MANAGEMENT
    ========================================= */

    function renderFees() {

        const totalFees = state.students.reduce(
            (sum, student) => sum + studentFee(student),
            0
        );

        const collectedFees = state.payments.reduce(
            (sum, payment) => sum + Number(payment.amount),
            0
        );

        const outstandingFees = state.students.reduce(
            (sum, student) => sum + studentBalance(student),
            0
        );


        $("feeTotal").textContent = money(totalFees);
        $("feeCollected").textContent = money(collectedFees);
        $("feeOutstanding").textContent = money(outstandingFees);


        $("feesTable").innerHTML =

            state.students.length

                ? state.students.map(student => {

                    const fee = studentFee(student);
                    const paid = studentPaid(student.id);
                    const balance = studentBalance(student);

                    const status = balance === 0
                        ? "Paid"
                        : paid > 0
                            ? "Partial"
                            : "Unpaid";


                    return `
                        <tr>

                            <td>
                                <div class="student-cell">

                                    <span class="mini-avatar">
                                        ${escapeHTML(initials(student.name))}
                                    </span>

                                    <div>
                                        <strong>
                                            ${escapeHTML(student.name)}
                                        </strong>

                                        <small>
                                            ${escapeHTML(student.studentCode)}
                                        </small>
                                    </div>

                                </div>
                            </td>

                            <td>
                                ${escapeHTML(studentCourse(student)?.name || "—")}
                            </td>

                            <td>${money(fee)}</td>
                            <td>${money(paid)}</td>

                            <td>
                                <strong>${money(balance)}</strong>
                            </td>

                            <td>
                                <span class="status-pill ${status.toLowerCase()}">
                                    ${status}
                                </span>
                            </td>

                            <td>
                                <button
                                    class="action-btn"
                                    data-record-for="${escapeHTML(student.id)}"
                                >
                                    Record payment
                                </button>
                            </td>

                        </tr>
                    `;

                }).join("")

                : emptyRow(
                    7,
                    "No student fee records yet."
                );
    }


    /* =========================================
       CHART DATA
    ========================================= */

    function monthBuckets() {

        const labels = [];
        const values = [];

        const now = new Date();

        for (let i = 5; i >= 0; i--) {

            const date = new Date(
                now.getFullYear(),
                now.getMonth() - i,
                1
            );

            labels.push(
                date.toLocaleString("en-IN", {
                    month: "short"
                })
            );


            values.push(
                state.students.filter(student => {

                    const joinDate = new Date(
                        (student.joinDate || "") + "T00:00:00"
                    );

                    return (
                        joinDate.getFullYear() === date.getFullYear() &&
                        joinDate.getMonth() === date.getMonth()
                    );

                }).length
            );
        }

        return { labels, values };
    }


    function destroyChart(key) {

        if (charts[key]) {
            charts[key].destroy();
            delete charts[key];
        }
    }


    function makeChart(key, canvasId, config) {

        const canvas = $(canvasId);

        if (!canvas || !window.Chart) {
            return;
        }

        destroyChart(key);

        charts[key] = new Chart(canvas, config);
    }


    /* =========================================
       ALL DASHBOARD CHARTS
    ========================================= */

    function renderCharts() {

        if (!window.Chart) {
            return;
        }

        const months = monthBuckets();


        // 1. Student Enrollment Bar Chart

        makeChart("enrollment", "enrollmentChart", {

            type: "bar",

            data: {
                labels: months.labels,

                datasets: [{
                    label: "New students",
                    data: months.values,
                    backgroundColor: "#766cf0",
                    borderRadius: 6,
                    maxBarThickness: 34
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        display: false
                    }
                },

                scales: {
                    x: {
                        grid: {
                            display: false
                        },

                        ticks: {
                            color: "#929bad",
                            font: {
                                size: 10
                            }
                        }
                    },

                    y: {
                        beginAtZero: true,

                        ticks: {
                            precision: 0,
                            color: "#929bad",
                            font: {
                                size: 10
                            }
                        },

                        grid: {
                            color: "#eef0f5"
                        }
                    }
                }
            }
        });


        // 2. Attendance Doughnut Chart

        const records = state.attendance[today()] || {};

        const total = state.students.filter(
            student => student.status === "Active"
        ).length;

        const present = Object.values(records)
            .filter(value => value === "Present").length;

        const absent = Object.values(records)
            .filter(value => value === "Absent").length;

        const unmarked = Math.max(
            0,
            total - present - absent
        );


        makeChart("attendance", "attendanceChart", {

            type: "doughnut",

            data: {
                labels: ["Present", "Absent", "Not marked"],

                datasets: [{
                    data: [present, absent, unmarked],

                    backgroundColor: [
                        "#19a879",
                        "#ef7182",
                        "#e4e7ee"
                    ],

                    borderWidth: 0,
                    hoverOffset: 4
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: "76%",

                plugins: {
                    legend: {
                        display: false
                    }
                }
            }
        });


        // 3. Course Distribution Doughnut Chart

        const courseLabels = state.courses.map(
            course => course.name
        );

        const courseCounts = state.courses.map(
            course => state.students.filter(
                student => student.courseId === course.id
            ).length
        );


        makeChart("course", "courseChart", {

            type: "doughnut",

            data: {
                labels: courseLabels.length
                    ? courseLabels
                    : ["No courses"],

                datasets: [{
                    data: courseLabels.length
                        ? courseCounts
                        : [1],

                    backgroundColor: [
                        "#5c50e8",
                        "#20a77b",
                        "#f2a44a",
                        "#ed7181",
                        "#55a9cf"
                    ],

                    borderWidth: 0
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        position: "bottom",

                        labels: {
                            boxWidth: 9,
                            usePointStyle: true,
                            padding: 13,

                            font: {
                                size: 10
                            },

                            color: "#778195"
                        }
                    }
                }
            }
        });


        // 4. Reports Enrollment Line Chart

        makeChart("reportEnrollment", "reportEnrollmentChart", {

            type: "line",

            data: {
                labels: months.labels,

                datasets: [{
                    label: "New students",
                    data: months.values,

                    borderColor: "#5b50e8",
                    backgroundColor: "#5b50e81c",

                    fill: true,
                    tension: 0.35,
                    pointRadius: 3
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        display: false
                    }
                },

                scales: {
                    x: {
                        grid: {
                            display: false
                        }
                    },

                    y: {
                        beginAtZero: true,

                        ticks: {
                            precision: 0
                        }
                    }
                }
            }
        });


        // 5. Fees Collection Bar Chart

        const paid = state.payments.reduce(
            (sum, payment) => sum + Number(payment.amount),
            0
        );

        const due = state.students.reduce(
            (sum, student) => sum + studentBalance(student),
            0
        );


        makeChart("fee", "feeChart", {

            type: "bar",

            data: {
                labels: ["Fees"],

                datasets: [
                    {
                        label: "Collected",
                        data: [paid],
                        backgroundColor: "#20a77b",
                        borderRadius: 5
                    },

                    {
                        label: "Outstanding",
                        data: [due],
                        backgroundColor: "#ed7181",
                        borderRadius: 5
                    }
                ]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        position: "bottom",

                        labels: {
                            usePointStyle: true,
                            boxWidth: 9
                        }
                    }
                },

                scales: {
                    x: {
                        grid: {
                            display: false
                        }
                    },

                    y: {
                        beginAtZero: true
                    }
                }
            }
        });


        // Reports Summary

        $("reportSummary").textContent =
            `There are ${state.students.length} student(s) across ` +
            `${state.courses.length} course(s). ${money(paid)} has been ` +
            `collected, with ${money(due)} still outstanding.`;
    }


    /* =========================================
       RENDER ALL SECTIONS
    ========================================= */

    function renderAll() {

        populateCourseSelects();

        renderDashboard();

        renderStudents();

        renderCourses();

        renderAttendance();

        renderFees();
    }


    /* =========================================
       STUDENT FORM
    ========================================= */

    function resetStudentForm() {

        $("studentForm").reset();

        $("studentId").value = "";

        $("studentModalTitle").textContent =
            "Add New Student";

        $("studentJoinDate").value = today();

        $("studentStatus").value = "Active";
    }


    function editStudent(id) {

        const student = state.students.find(
            item => item.id === id
        );

        if (!student) {
            return;
        }

        $("studentId").value = student.id;
        $("studentName").value = student.name;
        $("studentEmail").value = student.email;
        $("studentPhone").value = student.phone || "";
        $("studentCourse").value = student.courseId;
        $("studentJoinDate").value = student.joinDate;
        $("studentStatus").value = student.status;

        $("studentModalTitle").textContent =
            "Edit Student";

        openModal("studentModal");
    }


    /* =========================================
       COURSE FORM
    ========================================= */

    function editCourse(id) {

        const course = state.courses.find(
            item => item.id === id
        );

        if (!course) {
            return;
        }

        $("courseId").value = course.id;
        $("courseName").value = course.name;
        $("courseDuration").value = course.duration;
        $("courseFee").value = course.fee;
        $("courseDescription").value = course.description || "";

        $("courseModalTitle").textContent =
            "Edit Course";

        openModal("courseModal");
    }


    /* =========================================
       CSV EXPORT
    ========================================= */

    function exportCSV(filename, rows) {

        if (!rows.length) {
            toast("There is no data to export.", true);
            return;
        }

        const csv = rows.map(row =>

            row.map(value =>
                `"${String(value ?? "").replace(/"/g, '""')}"`
            ).join(",")

        ).join("\r\n");


        const blob = new Blob(
            ["\ufeff" + csv],
            {
                type: "text/csv;charset=utf-8;"
            }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;
        link.download = filename;

        link.click();

        URL.revokeObjectURL(url);

        toast("CSV file exported.");
    }


    /* =========================================
       PAYMENT STUDENT DROPDOWN
    ========================================= */

    function populatePaymentStudents() {

        const eligibleStudents = state.students.filter(
            student => studentBalance(student) > 0
        );

        $("paymentStudent").innerHTML =

            eligibleStudents.map(student => `
                <option value="${escapeHTML(student.id)}">
                    ${escapeHTML(student.name)} —
                    balance ${money(studentBalance(student))}
                </option>
            `).join("")

            || '<option value="">No outstanding balances</option>';


        $("paymentAmount").max = eligibleStudents.length
            ? Math.max(...eligibleStudents.map(studentBalance))
            : "";
    }


    /* =========================================
       APPLICATION INITIALIZATION
    ========================================= */

    function init() {

        state = loadState();


        // Header date and year

        $("currentDate").textContent =
            new Date().toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric"
            });

        $("year").textContent =
            new Date().getFullYear();


        // Default dates

        $("attendanceDate").value = today();

        $("paymentDate").value = today();


        // Initial render

        renderAll();


        /* -------------------------------------
           NAVIGATION
        ------------------------------------- */

        document.querySelectorAll(".nav-link").forEach(button => {

            button.addEventListener("click", () => {
                setPage(button.dataset.page);
            });

        });


        document.querySelectorAll("[data-go]").forEach(button => {

            button.addEventListener("click", () => {
                setPage(button.dataset.go);
            });

        });


        /* -------------------------------------
           OPEN MODALS
        ------------------------------------- */

        document.querySelectorAll("[data-open]").forEach(button => {

            button.addEventListener("click", () => {

                const modalId = button.dataset.open;

                if (modalId === "studentModal") {

                    resetStudentForm();

                    populateCourseSelects();
                }


                if (modalId === "courseModal") {

                    $("courseForm").reset();

                    $("courseId").value = "";

                    $("courseModalTitle").textContent =
                        "Add New Course";
                }


                if (modalId === "paymentModal") {
                    populatePaymentStudents();
                }


                openModal(modalId);
            });

        });


        /* -------------------------------------
           CLOSE MODALS
        ------------------------------------- */

        document.querySelectorAll("[data-close]").forEach(button => {

            button.addEventListener("click", () => {
                closeModal(button.dataset.close);
            });

        });


        document.querySelectorAll(".modal-backdrop").forEach(modal => {

            modal.addEventListener("click", event => {

                if (event.target === modal) {
                    closeModal(modal.id);
                }

            });

        });


        /* -------------------------------------
           MOBILE MENU
        ------------------------------------- */

        $("menuToggle").addEventListener("click", () => {

            $("sidebar").classList.toggle("open");

        });


        /* -------------------------------------
           STUDENT SEARCH AND FILTERS
        ------------------------------------- */

        $("studentSearch").addEventListener(
            "input",
            renderStudents
        );

        $("studentStatusFilter").addEventListener(
            "change",
            renderStudents
        );

        $("studentCourseFilter").addEventListener(
            "change",
            renderStudents
        );


        /* -------------------------------------
           ADD AND UPDATE STUDENT
        ------------------------------------- */

        $("studentForm").addEventListener("submit", event => {

            event.preventDefault();

            const id = $("studentId").value;

            const name = $("studentName").value.trim();

            const email = $("studentEmail").value.trim();


            if (!state.courses.length) {

                toast(
                    "Please add a course before adding students.",
                    true
                );

                return;
            }


            const duplicateEmail = state.students.some(student =>

                student.email.toLowerCase() === email.toLowerCase()
                && student.id !== id

            );


            if (duplicateEmail) {

                toast(
                    "This email is already registered.",
                    true
                );

                return;
            }


            const existing = state.students.find(
                student => student.id === id
            );


            const student = {

                id: id || uid("stu"),

                studentCode: existing?.studentCode ||
                    "EDU" + String(Date.now()).slice(-6),

                name,

                email,

                phone: $("studentPhone").value.trim(),

                courseId: $("studentCourse").value,

                joinDate: $("studentJoinDate").value,

                status: $("studentStatus").value,

                createdAt: existing?.createdAt || Date.now()
            };


            if (existing) {

                Object.assign(existing, student);

            } else {

                state.students.push(student);
            }


            saveState();

            closeModal("studentModal");

            renderAll();

            toast(
                existing
                    ? "Student updated successfully."
                    : "Student added successfully."
            );

        });


        /* -------------------------------------
           ADD AND UPDATE COURSE
        ------------------------------------- */

        $("courseForm").addEventListener("submit", event => {

            event.preventDefault();

            const id = $("courseId").value;

            const existing = state.courses.find(
                course => course.id === id
            );


            const course = {

                id: id || uid("course"),

                name: $("courseName").value.trim(),

                duration: $("courseDuration").value.trim(),

                fee: Number($("courseFee").value),

                description: $("courseDescription").value.trim()
            };


            const duplicateCourse = state.courses.some(item =>

                item.name.toLowerCase() === course.name.toLowerCase()
                && item.id !== id

            );


            if (duplicateCourse) {

                toast(
                    "A course with this name already exists.",
                    true
                );

                return;
            }


            if (existing) {

                Object.assign(existing, course);

            } else {

                state.courses.push(course);
            }


            saveState();

            closeModal("courseModal");

            renderAll();

            toast(
                existing
                    ? "Course updated."
                    : "Course added."
            );

        });


        /* -------------------------------------
           RECORD FEE PAYMENT
        ------------------------------------- */

        $("paymentForm").addEventListener("submit", event => {

            event.preventDefault();

            const student = state.students.find(
                item => item.id === $("paymentStudent").value
            );

            const amount = Number(
                $("paymentAmount").value
            );


            if (!student) {

                toast("Please select a student.", true);

                return;
            }


            if (
                amount <= 0 ||
                amount > studentBalance(student)
            ) {

                toast(
                    "Enter an amount up to the remaining balance (" +
                    money(studentBalance(student)) + ").",
                    true
                );

                return;
            }


            state.payments.push({

                id: uid("pay"),

                studentId: student.id,

                amount,

                date: $("paymentDate").value,

                note: $("paymentNote").value.trim()
            });


            saveState();

            closeModal("paymentModal");

            $("paymentForm").reset();

            $("paymentDate").value = today();

            renderAll();

            toast("Payment recorded successfully.");

        });


        /* -------------------------------------
           EDIT AND DELETE STUDENTS
        ------------------------------------- */

        $("studentsTable").addEventListener("click", event => {

            const editButton =
                event.target.closest("[data-edit-student]");

            const deleteButton =
                event.target.closest("[data-delete-student]");


            if (editButton) {

                editStudent(editButton.dataset.editStudent);
            }


            if (
                deleteButton &&
                confirm("Delete this student and their payment/attendance records?")
            ) {

                const id = deleteButton.dataset.deleteStudent;


                state.students = state.students.filter(
                    student => student.id !== id
                );


                state.payments = state.payments.filter(
                    payment => payment.studentId !== id
                );


                Object.keys(state.attendance).forEach(date => {

                    delete state.attendance[date][id];

                });


                saveState();

                renderAll();

                toast("Student deleted.");
            }

        });


        /* -------------------------------------
           EDIT AND DELETE COURSES
        ------------------------------------- */

        $("courseGrid").addEventListener("click", event => {

            const editButton =
                event.target.closest("[data-edit-course]");

            const deleteButton =
                event.target.closest("[data-delete-course]");


            if (editButton) {

                editCourse(editButton.dataset.editCourse);
            }


            if (deleteButton) {

                const id = deleteButton.dataset.deleteCourse;


                const hasStudents = state.students.some(
                    student => student.courseId === id
                );


                if (hasStudents) {

                    toast(
                        "Move enrolled students to another course before deleting.",
                        true
                    );

                    return;
                }


                if (confirm("Delete this course?")) {

                    state.courses = state.courses.filter(
                        course => course.id !== id
                    );

                    saveState();

                    renderAll();

                    toast("Course deleted.");
                }
            }

        });


        /* -------------------------------------
           ATTENDANCE DATE CHANGE
        ------------------------------------- */

        $("attendanceDate").addEventListener(
            "change",
            renderAttendance
        );


        /* -------------------------------------
           SAVE ATTENDANCE
        ------------------------------------- */

        $("saveAttendance").addEventListener("click", () => {

            const date = $("attendanceDate").value;


            if (!date) {

                toast("Choose an attendance date.", true);

                return;
            }


            const records = {
                ...(state.attendance[date] || {})
            };


            document.querySelectorAll(".attendance-select").forEach(select => {

                const studentId =
                    select.dataset.attendanceStudent;

                if (select.value) {

                    records[studentId] = select.value;

                } else {

                    delete records[studentId];
                }

            });


            state.attendance[date] = records;

            saveState();

            renderAttendance();

            renderAttendanceSummary();

            renderCharts();

            toast("Attendance saved for " + date + ".");

        });


        $("attendanceTable").addEventListener("change", event => {

            if (event.target.matches(".attendance-select")) {

                $("attendanceMessage").textContent =
                    "You have unsaved attendance changes. Click Save Attendance.";
            }

        });


        /* -------------------------------------
           RECORD PAYMENT FROM FEE LEDGER
        ------------------------------------- */

        $("feesTable").addEventListener("click", event => {

            const button = event.target.closest("[data-record-for]");

            if (button) {

                populatePaymentStudents();

                $("paymentStudent").value =
                    button.dataset.recordFor;

                openModal("paymentModal");
            }

        });


        /* -------------------------------------
           EXPORT STUDENTS CSV
        ------------------------------------- */

        $("exportStudents").addEventListener("click", () => {

            exportCSV(
                "edumanage-students.csv",

                [
                    [
                        "Student ID",
                        "Name",
                        "Email",
                        "Phone",
                        "Course",
                        "Join Date",
                        "Status"
                    ],

                    ...state.students.map(student => [
                        student.studentCode,
                        student.name,
                        student.email,
                        student.phone,
                        studentCourse(student)?.name || "",
                        student.joinDate,
                        student.status
                    ])
                ]
            );

        });


        /* -------------------------------------
           EXPORT FEES CSV
        ------------------------------------- */

        $("exportFees").addEventListener("click", () => {

            exportCSV(
                "edumanage-fees.csv",

                [
                    [
                        "Student",
                        "Course",
                        "Total Fee",
                        "Paid",
                        "Balance"
                    ],

                    ...state.students.map(student => [
                        student.name,
                        studentCourse(student)?.name || "",
                        studentFee(student),
                        studentPaid(student.id),
                        studentBalance(student)
                    ])
                ]
            );

        });


        /* -------------------------------------
           ESCAPE KEY CLOSES MODALS
        ------------------------------------- */

        window.addEventListener("keydown", event => {

            if (event.key === "Escape") {

                document
                    .querySelectorAll(".modal-backdrop.show")
                    .forEach(modal => {
                        closeModal(modal.id);
                    });

            }

        });

    }


    /* =========================================
       START APPLICATION
    ========================================= */

    document.addEventListener("DOMContentLoaded", init);

})();