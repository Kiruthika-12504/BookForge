window.renderMilestoneTimeline = function (data, bookTitle) {
    console.log("📘 Rendering milestones for:", bookTitle, data);

    const container = document.getElementById("milestone-timeline");
    if (!container) return;

    container.innerHTML = ""; // Clear old content

    if (!data || data.length === 0) {
        container.innerHTML = `<p class='text-muted p-3'><em>No milestones found for this book.</em></p>`;
        return;
    }

    // Main timeline strip
    const timeline = document.createElement("div");
    timeline.className = "milestone-timeline-strip";
    container.appendChild(timeline);

    data.sort((a, b) => new Date(a.target_date) - new Date(b.target_date));

    data.forEach((m, i) => {
    const card = document.createElement("div");
    card.className = "milestone-card";
    card.innerHTML = `
        <div class="milestone-dot"></div>
        <h5>${m.title}</h5>
        <p class="date">${m.target_date?.split('T')[0] ?? ''}</p>
        <div id="progress-${i}" class="milestone-progress"></div>
        <span class="status-badge ${m.status?.toLowerCase().replace(' ', '-') ?? 'not-started'}">
            ${m.status ?? 'Not Started'}
        </span>
    `;

    // 👇 Add click handler
    card.addEventListener("click", () => {
        openMilestonePanel(m.book_id, m);
    });

    timeline.appendChild(card);

    setTimeout(() => {
        new ej.progressbar.ProgressBar({
            type: 'Linear',
            value: m.progress ?? 0,
            animation: { enable: true, duration: 1200, delay: 0 },
            height: '6',
            showProgressValue: false
        }).appendTo(`#progress-${i}`);
    }, 50);
});

};

window.openMilestonePanel = async function (bookId, existing = null) {
    console.log("🪄 Opening milestone panel for book:", bookId, existing);

    const isEdit = !!existing;
    const panelHost = document.getElementById("milestone-panel");
    if (!panelHost) return;

    // 🧠 Supabase credentials
    const apiKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inlra3NmdXBoandhZGJ1Z2R0ZGZ0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI3NjQ5ODIsImV4cCI6MjA3ODM0MDk4Mn0.ec9WEejmaY1BaJhlXcp9OfwhKDkaBSEXrN-T8WExsNM";
    const supabaseUrl = "https://ykksfuphjwadbugdtdft.supabase.co/rest/v1";

    // 🧩 Fetch related members & files
    let members = [];
    let files = [];

    try {
        const [membersRes, filesRes] = await Promise.all([
            fetch(`${supabaseUrl}/book_members?book_id=eq.${bookId}&select=id,member_name`, {
                headers: { "apikey": apiKey, "Authorization": `Bearer ${apiKey}` }
            }),
            // ❗ Removed invalid filter on files (caused 400 error)
            fetch(`${supabaseUrl}/files?book_id=eq.${bookId}&select=id,file_name`, {
                headers: { "apikey": apiKey, "Authorization": `Bearer ${apiKey}` }
            })
        ]);

        members = await membersRes.json();
        files = await filesRes.json();

        // ✅ Safety guard
        members = Array.isArray(members) ? members : [];
        files = Array.isArray(files) ? files : [];
    } catch (err) {
        console.warn("⚠️ Failed to fetch related data:", err);
        members = [];
        files = [];
    }

    // 🧱 Panel UI template
    panelHost.innerHTML = `
        <div id="panel-container" style="padding:16px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
                <h4>${isEdit ? "Edit Milestone" : "Add Milestone"}</h4>
                <button id="closePanelBtn" class="e-btn e-flat" style="font-size:18px;">✕</button>
            </div>

            <input id="title" placeholder="Title" class="e-input" value="${existing?.title ?? ""}" />
            <textarea id="desc" placeholder="Description" class="e-input">${existing?.description ?? ""}</textarea>
            <input id="date" />

<!-- 🏷️ Status first -->
<label for="status">Status</label>
<select id="status">
    <option>Not Started</option>
    <option>In Progress</option>
    <option>Completed</option>
</select>

<!-- 📊 Then progress -->
<div class="progress-section">
    <label>Progress</label>
    <div id="progress-slider"></div>
    <div id="progress-value" class="progress-value">${existing?.progress ?? 0}%</div>
</div>


<select id="assignedTo">
    <option value="">Select Member</option>
</select>

<select id="fileSelect">
    <option value="">Select File</option>
</select>

<select id="priority">
    <option>Low</option>
    <option selected>Medium</option>
    <option>High</option>
    <option>Critical</option>
</select>


            <textarea id="notes" placeholder="Notes" class="e-input" style="margin-top:8px;">${existing?.notes ?? ""}</textarea>

            <div style="margin-top:16px;display:flex;gap:8px;">
                <button id="saveBtn" class="e-btn e-primary w-100">${isEdit ? "Update" : "Save"}</button>
                ${isEdit ? `<button id="deleteBtn" class="e-btn e-danger">🗑 Delete</button>` : ""}
            </div>
        </div>
    `;

    // 🪟 Sidebar setup
    const sidebar = new ej.navigations.Sidebar({
        width: '350px',
        position: 'Right',
        isOpen: true,
        type: "Over",
        type: "Push", // or “Auto” – both prevent premature close
    showBackdrop: false, // disables click-outside close
    enableGestures: false
    });
    sidebar.appendTo("#milestone-panel");

    document.getElementById("closePanelBtn").onclick = () => sidebar.hide();

    // 🗓 DatePicker
    const datePicker = new ej.calendars.DatePicker({ placeholder: "Target Date" });
    datePicker.appendTo("#date");
    if (existing?.target_date) {
        datePicker.value = new Date(existing.target_date);
    }

    // 📊 Progress Slider
    const slider = new ej.inputs.Slider({
        value: existing?.progress ?? 0,
        min: 0,
        max: 100,
        step: 5,
        tooltip: { isVisible: true },
        change: (args) => {
            document.getElementById("progress-value").innerText = `${args.value}%`;
        }
    });
    slider.appendTo("#progress-slider");

    // 🏷 Status Dropdown
const ddlStatus = new ej.dropdowns.DropDownList({
    placeholder: "Status"
});
ddlStatus.appendTo("#status");
if (existing?.status) ddlStatus.value = existing.status;

// 🧩 Hybrid logic: keep status & progress consistent
// 🧩 Status & progress sync + disable/enable logic
ddlStatus.addEventListener("change", () => {
    if (ddlStatus.value === "Not Started") {
        slider.enabled = false;
        slider.value = 0;
        document.getElementById("progress-value").innerText = "0%";
    } 
    else if (ddlStatus.value === "In Progress") {
        slider.enabled = true;
        if (slider.value === 0) {
            slider.value = 10; // start a bit to indicate progress started
            document.getElementById("progress-value").innerText = "10%";
        }
    } 
    else if (ddlStatus.value === "Completed") {
        slider.enabled = false;
        slider.value = 100;
        document.getElementById("progress-value").innerText = "100%";
    }
});

// 🧠 Set initial state on load
if (ddlStatus.value === "Not Started") {
    slider.enabled = false;
    slider.value = 0;
    document.getElementById("progress-value").innerText = "0%";
} 
else if (ddlStatus.value === "Completed") {
    slider.enabled = false;
    slider.value = 100;
    document.getElementById("progress-value").innerText = "100%";
}


// 🧩 Also validate before saving
// document.getElementById("saveBtn").onclick = async () => {
//     const title = document.getElementById("title").value.trim();
//     const desc = document.getElementById("desc").value.trim();
//     const target_date = datePicker.value;
//     const progress = slider.value;
//     const status = ddlStatus.value;

//     // 🧠 Status-Progress consistency check
//     if (status === "Not Started" && progress > 0) {
//         alert("⚠️ Progress cannot be above 0% if status is 'Not Started'.");
//         return;
//     }
//     if (status === "Completed" && progress < 100) {
//         alert("⚠️ Progress must be 100% if status is 'Completed'.");
//         return;
//     }

//     // (Rest of your save code stays the same) ...
// };


// 👤 Assigned To Dropdown
if (members?.length > 0) {
    const assignedSelect = document.getElementById("assignedTo");
    members.forEach(m => {
        const opt = document.createElement("option");
        opt.value = m.id;
        opt.textContent = m.member_name || m.name || "Unknown";
        assignedSelect.appendChild(opt);
    });
}
const ddlAssigned = new ej.dropdowns.DropDownList({ placeholder: "Assigned To" });
ddlAssigned.appendTo("#assignedTo");
if (existing?.assigned_to) ddlAssigned.value = existing.assigned_to;

// 📁 File Dropdown
if (files?.length > 0) {
    const fileSelect = document.getElementById("fileSelect");
    files.forEach(f => {
        const opt = document.createElement("option");
        opt.value = f.id;
        opt.textContent = f.file_name || f.filename || "Unnamed File";
        fileSelect.appendChild(opt);
    });
}
const ddlFile = new ej.dropdowns.DropDownList({ placeholder: "Attach File" });
ddlFile.appendTo("#fileSelect");
if (existing?.file_id) ddlFile.value = existing.file_id;

// ⚙️ Priority Dropdown
const ddlPriority = new ej.dropdowns.DropDownList({ placeholder: "Priority" });
ddlPriority.appendTo("#priority");
if (existing?.priority) ddlPriority.value = existing.priority;

    // 💾 Save / Update Handler
    document.getElementById("saveBtn").onclick = async () => {
    const title = document.getElementById("title").value.trim();
    const desc = document.getElementById("desc").value.trim();
    const target_date = datePicker.value;
    const progress = slider.value;
    const status = ddlStatus.value;
        // 🧠 Status-Progress consistency check
    if (status === "Not Started" && progress > 0) {
        alert("⚠️ Progress cannot be above 0% if status is 'Not Started'.");
        return;
    }
    if (status === "Completed" && progress < 100) {
        alert("⚠️ Progress must be 100% if status is 'Completed'.");
        return;
    }

    const assigned_to = ddlAssigned.value ? ddlAssigned.value : null;
    const file_id = ddlFile.value ? ddlFile.value : null;
    const priority = ddlPriority.value;
    const notes = document.getElementById("notes").value.trim();
    const completed_at = status === "Completed" ? new Date().toISOString() : null;

    if (!title || !target_date) {
        alert("Please fill in title and target date.");
        return;
    }

    // 🧱 Clean payload (no ID, avoid null issues)
    const payload = {
        book_id: bookId,
        title,
        description: desc || null,
        target_date,
        progress,
        status,
        assigned_to,
        file_id,
        priority: priority || "Medium",
        notes: notes || null,
        completed_at
    };

    try {
        const url = isEdit
            ? `${supabaseUrl}/milestones?id=eq.${existing.id}`
            : `${supabaseUrl}/milestones`;

        const method = isEdit ? "PATCH" : "POST";

        const headers = {
            "Content-Type": "application/json",
            "apikey": apiKey,
            "Authorization": `Bearer ${apiKey}`,
            "Prefer": isEdit
                ? "return=minimal"
                : "resolution=merge-duplicates, return=minimal"
        };

        // 🧠 POST or PATCH accordingly
        const res = await fetch(url, {
            method,
            headers,
            body: isEdit ? JSON.stringify(payload) : JSON.stringify([payload]) // upsert needs array
        });

        if (!res.ok) {
            const text = await res.text();
            throw new Error(`${isEdit ? "Update" : "Insert"} failed: ${text}`);
        }

        alert(isEdit ? "✅ Milestone updated!" : "✅ Milestone added!");
// ⭐ Only sync if assigned member is Daniel King
if (ddlAssigned.text === "Daniel King") {

    try {
        const calendarRes = await fetch(
            "https://ykksfuphjwadbugdtdft.supabase.co/functions/v1/calendar-sync",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "apikey": apiKey,
                    "Authorization": `Bearer ${apiKey}`
                },
                body: JSON.stringify({
                    title,
                    description: desc || "",
                    date: target_date.toISOString().split("T")[0],
                    book_id: bookId,
                    assigned_to,
                    assigned_member_name: ddlAssigned.text
                })
            }
        );

        const text = await calendarRes.text();

        if (!calendarRes.ok) {
            alert("❌ Calendar sync failed:\n\n" + text);
        } else {
            alert("📅 Calendar synced:\n\n" + text);
        }

    } catch (err) {
        alert("❌ Calendar sync crashed:\n\n" + err.message);
    }

} else {
    console.log("⏭️ Calendar sync skipped — not assigned to Daniel King");
}


sidebar.hide();
location.reload();


    } catch (err) {
        console.error("❌ Supabase operation failed:", err);
        alert("Failed to save milestone: " + err.message);
    }
};

    // 🗑 Delete Handler
    if (isEdit) {
        document.getElementById("deleteBtn").onclick = async () => {
            if (!confirm("Are you sure you want to delete this milestone?")) return;

            try {
                const res = await fetch(`${supabaseUrl}/milestones?id=eq.${existing.id}`, {
                    method: "DELETE",
                    headers: {
                        "apikey": apiKey,
                        "Authorization": `Bearer ${apiKey}`,
                    }
                });

                if (!res.ok) throw new Error("Delete failed");
                alert("🗑 Milestone deleted!");
                sidebar.hide();
                location.reload();
            } catch (err) {
                console.error("❌ Delete failed:", err);
                alert("Failed to delete milestone: " + err.message);
            }
        };
    }
};
