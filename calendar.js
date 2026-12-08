
const SUPABASE_URL = "https://alvbyspzmcbwfjlryfnr.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_EJikfACzUTlfEQ8VfLeweA_Xh5Opuk4";

const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

const calendarContainer =
    document.getElementById("calendarContainer");

let currentDate = new Date();
let workoutDates = [];
let loggedInUserId = null;
let weeklyRoutine = {};
let calendarStatuses = [];


// =====================================
// INITIALIZE CALENDAR
// =====================================

async function initializeCalendar() {

    calendarContainer.innerHTML = "<p>Loading calendar...</p>";

    try {

        const { data: authData, error: authError } =
            await db.auth.getUser();

        if (authError) throw authError;

        if (!authData.user) {
            calendarContainer.innerHTML =
                "<p>Please log in to view your workout calendar.</p>";
            return;
        }

        loggedInUserId = authData.user.id;


        // Load workout sessions

        const { data, error } = await db
            .from("workout_sessions")
            .select("id, workout_date, muscle_group, is_completed")
            .eq("user_id", loggedInUserId);

        if (error) throw error;

        workoutDates = data || [];


        // Load weekly routine

        const { data: routineData, error: routineError } = await db
            .from("weekly_routines")
            .select("day_of_week, muscle_groups, is_rest_day")
            .eq("user_id", loggedInUserId);

        if (routineError) throw routineError;

        weeklyRoutine = {};

        (routineData || []).forEach(day => {
            weeklyRoutine[day.day_of_week] = day;
        });


        // Load missed and rescheduled statuses

        const { data: statusData, error: statusError } = await db
            .from("workout_calendar_status")
            .select("*")
            .eq("user_id", loggedInUserId);

        if (statusError) throw statusError;

        calendarStatuses = statusData || [];

        renderCalendar();

    } catch (error) {

        console.error("Calendar loading error:", error);

        calendarContainer.innerHTML =
            "<p>Could not load workout calendar: " +
            error.message + "</p>";

    }
}


// =====================================
// GET MUSCLE GROUPS FOR A DATE
// =====================================

function getMusclesForDate(dateKey) {

    const weekday =
        new Date(dateKey + "T00:00:00").getDay();

    const routine = weeklyRoutine[weekday];

    const plannedMuscles =
        routine && !routine.is_rest_day
            ? routine.muscle_groups || []
            : [];

    let dateMuscles = plannedMuscles.map(muscle => ({
        muscle: muscle,
        originalDate: dateKey,
        isRescheduled: false
    }));


    // Add workouts rescheduled to this date

    const rescheduledMuscles = calendarStatuses.filter(
        item =>
            item.status === "rescheduled" &&
            item.rescheduled_to === dateKey
    );

    rescheduledMuscles.forEach(item => {

        dateMuscles.push({
            muscle: item.muscle_group,
            originalDate: item.original_date,
            isRescheduled: true
        });

    });

    return dateMuscles;
}


// =====================================
// RENDER CALENDAR
// =====================================

function renderCalendar() {

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const monthName = currentDate.toLocaleString("en-US", {
        month: "long"
    });

    const firstDay = new Date(year, month, 1).getDay();

    const totalDays =
        new Date(year, month + 1, 0).getDate();

    let calendarHTML = `
        <div class="calendar-header">

            <button onclick="changeMonth(-1)">❮</button>

            <h3>${monthName} ${year}</h3>

            <button onclick="changeMonth(1)">❯</button>

        </div>

        <div class="calendar-grid">
    `;

    const weekdays = [
        "Sun", "Mon", "Tue", "Wed",
        "Thu", "Fri", "Sat"
    ];

    weekdays.forEach(day => {

        calendarHTML += `
            <div class="calendar-weekday">${day}</div>
        `;

    });


    for (let i = 0; i < firstDay; i++) {

        calendarHTML += `
            <div class="calendar-day empty"></div>
        `;

    }


    for (let day = 1; day <= totalDays; day++) {

        const dateKey =
            `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

        const dayWorkouts = workoutDates.filter(
            workout => workout.workout_date === dateKey
        );

        const dateMuscles = getMusclesForDate(dateKey);

        const dateStatuses = calendarStatuses.filter(
            item =>
                (item.original_date === dateKey) ||
                (
                    item.status === "rescheduled" &&
                    item.rescheduled_to === dateKey
                )
        );

        const hasCompleted = dayWorkouts.some(
            workout => workout.is_completed === true
        );

        const hasMissed = dateStatuses.some(
            item => item.status === "missed"
        );

        const hasRescheduled = dateStatuses.some(
            item =>
                item.status === "rescheduled" &&
                (
                    item.original_date === dateKey ||
                    item.rescheduled_to === dateKey
                )
        );

        const hasWorkout =
            dayWorkouts.length > 0 ||
            dateMuscles.length > 0 ||
            dateStatuses.length > 0;

        const isToday =
            day === new Date().getDate() &&
            month === new Date().getMonth() &&
            year === new Date().getFullYear();

        calendarHTML += `
            <button class="calendar-day
                ${isToday ? "today" : ""}
                ${hasCompleted ? "workout-completed" : ""}
                ${hasMissed ? "workout-missed" : ""}
                ${hasRescheduled ? "workout-incomplete" : ""}"
                onclick="selectDate('${dateKey}')">

                ${day}

                ${hasWorkout
                    ? '<span class="workout-dot">●</span>'
                    : ""}

            </button>
        `;

    }


    calendarHTML += `
        </div>

        <div class="selected-date-details"
             id="selectedDateDetails">

            <p>Select a date to view your workout.</p>

        </div>
    `;

    calendarContainer.innerHTML = calendarHTML;
}


// =====================================
// CHANGE MONTH
// =====================================

function changeMonth(direction) {

    currentDate.setMonth(
        currentDate.getMonth() + direction
    );

    renderCalendar();
}


// =====================================
// SELECT DATE
// =====================================

function selectDate(dateKey) {

    const dateMuscles = getMusclesForDate(dateKey);

    const selectedWorkouts = workoutDates.filter(
        workout => workout.workout_date === dateKey
    );

    const date = new Date(dateKey + "T00:00:00");

    const formattedDate = date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });

    let detailsHTML = `
        <h3>${formattedDate}</h3>
    `;


    // Display planned and rescheduled muscle groups

    if (dateMuscles.length > 0) {

        detailsHTML += `
            <h4>Planned Muscle Groups</h4>
        `;

        dateMuscles.forEach(entry => {

            const status = calendarStatuses.find(
                item =>
                    item.original_date === entry.originalDate &&
                    item.muscle_group === entry.muscle
            );

            let statusText = entry.isRescheduled
                ? "Rescheduled here"
                : "Planned";

            if (status && status.status === "missed") {
                statusText = "Missed";
            }

            if (
                status &&
                status.status === "rescheduled" &&
                !entry.isRescheduled
            ) {
                statusText = "Rescheduled";
            }

            const actualWorkout = selectedWorkouts.find(
                workout =>
                    workout.muscle_group === entry.muscle &&
                    workout.is_completed === true
            );

            if (actualWorkout) {
                statusText = "✓ Completed";
            }

            detailsHTML += `
                <div class="calendar-workout-item">

                    <strong>${entry.muscle}</strong>

                    <span>${statusText}</span>

                    ${!actualWorkout ? `
                        <button onclick="markWorkoutMissed(
                            '${entry.originalDate}',
                            '${entry.muscle}'
                        )">
                            Miss
                        </button>

                        <button onclick="rescheduleWorkout(
                            '${dateKey}',
                            '${entry.originalDate}',
                            '${entry.muscle}'
                        )">
                            Reschedule
                        </button>
                    ` : ""}

                </div>
            `;

        });

    } else {

        detailsHTML += `
            <p>No workout scheduled for this day.</p>
        `;

    }


    // Display actual workout sessions

    if (selectedWorkouts.length > 0) {

        detailsHTML += `
            <h4>Workout Sessions</h4>
        `;

        selectedWorkouts.forEach(workout => {

            detailsHTML += `
                <div class="calendar-workout-item">

                    <strong>${workout.muscle_group}</strong>

                    <span>
                        ${workout.is_completed
                            ? "✓ Completed"
                            : "Incomplete"}
                    </span>

                </div>
            `;

        });

    }

    document.getElementById("selectedDateDetails").innerHTML =
        detailsHTML;
}


// =====================================
// MARK WORKOUT MISSED
// =====================================

async function markWorkoutMissed(dateKey, muscle) {

    const { error } = await db
        .from("workout_calendar_status")
        .upsert({

            user_id: loggedInUserId,
            original_date: dateKey,
            muscle_group: muscle,
            status: "missed",
            rescheduled_to: null

        }, {
            onConflict: "user_id,original_date,muscle_group"
        });

    if (error) {

        console.error("Error marking workout missed:", error);

        alert("Could not update workout status.");

        return;
    }

    await refreshCalendarStatuses();

    renderCalendar();

    selectDate(dateKey);
}


// =====================================
// RESCHEDULE WORKOUT
// =====================================

async function rescheduleWorkout(
    displayDate,
    originalDate,
    muscle
) {

    const newDate = prompt(
        `Enter the new date for ${muscle} (YYYY-MM-DD):`
    );

    if (!newDate) return;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(newDate)) {

        alert("Please enter the date in YYYY-MM-DD format.");

        return;
    }

    const parsedDate = new Date(newDate + "T00:00:00");

    if (
        Number.isNaN(parsedDate.getTime()) ||
        parsedDate.toISOString().slice(0, 10) !== newDate
    ) {

        alert("Please enter a valid date.");

        return;
    }

    if (newDate <= displayDate) {

        alert("Please choose a date after the selected date.");

        return;
    }


    const { error } = await db
        .from("workout_calendar_status")
        .upsert({

            user_id: loggedInUserId,
            original_date: originalDate,
            muscle_group: muscle,
            status: "rescheduled",
            rescheduled_to: newDate

        }, {
            onConflict: "user_id,original_date,muscle_group"
        });

    if (error) {

        console.error("Reschedule error:", error);

        alert("Could not reschedule this workout.");

        return;
    }

    await refreshCalendarStatuses();

    renderCalendar();

    selectDate(displayDate);

    alert(`${muscle} rescheduled to ${newDate}.`);
}


// =====================================
// REFRESH CALENDAR STATUSES
// =====================================

async function refreshCalendarStatuses() {

    const { data, error } = await db
        .from("workout_calendar_status")
        .select("*")
        .eq("user_id", loggedInUserId);

    if (error) throw error;

    calendarStatuses = data || [];
}


// =====================================
// START CALENDAR
// =====================================

initializeCalendar();
