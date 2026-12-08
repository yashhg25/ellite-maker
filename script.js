
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, function (char) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[char];
    });
}

// =====================================
// ELLITE MAKER - SUPABASE CONNECTION
// =====================================

const SUPABASE_URL = "https://alvbyspzmcbwfjlryfnr.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_EJikfACzUTlfEQ8VfLeweA_Xh5Opuk4";

const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);


// =====================================
// USER REGISTRATION
// =====================================

const registerForm = document.getElementById("registerForm");

if (registerForm) {

    registerForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const button = document.getElementById("registerButton");
        const message = document.getElementById("registerMessage");

        button.disabled = true;
        button.textContent = "CREATING ACCOUNT...";
        message.textContent = "";

        const fullName = document.getElementById("fullName").value.trim();
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        const age = document.getElementById("age").value;
        const gender = document.getElementById("gender").value;
        const height = document.getElementById("height").value;
        const weight = document.getElementById("weight").value;
       const fitnessGoal = document.getElementById("fitnessGoal").value;
const activityLevel = document.getElementById("activityLevel").value;
const gymDate = document.getElementById("gymDate").value;

        try {

            const { data, error } = await db.auth.signUp({

                email: email,
                password: password,

                options: {
                    data: {
                        full_name: fullName,
                        age: age,
                        gender: gender,
                        height_cm: height,
                        weight_kg: weight,
                      fitness_goal: fitnessGoal,
activity_level: activityLevel,
gym_joining_date: gymDate
                    }
                }

            });

            if (error) throw error;

            if (data.session) {

                message.style.color = "#4ade80";
                message.textContent =
                    "Account created successfully! Redirecting...";

                setTimeout(() => {
                    window.location.href = "dashboard.html";
                }, 1200);

            } else {

                message.style.color = "#4ade80";
                message.textContent =
                    "Registration successful! Please check your email to confirm your account.";

            }

        } catch (error) {

            message.style.color = "#ff5555";
            message.textContent = error.message;

        } finally {

            button.disabled = false;
            button.textContent = "CREATE ACCOUNT";

        }

    });

}


// =====================================
// USER LOGIN
// =====================================

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const button = document.getElementById("loginButton");
        const message = document.getElementById("loginMessage");

        button.disabled = true;
        button.textContent = "LOGGING IN...";
        message.textContent = "";

        const email = document.getElementById("loginEmail").value.trim();
        const password = document.getElementById("loginPassword").value;

        try {

            const { data, error } = await db.auth.signInWithPassword({
                email: email,
                password: password
            });

            if (error) throw error;

            message.style.color = "#4ade80";
            message.textContent = "Login successful! Redirecting...";

            setTimeout(() => {
                window.location.href = "dashboard.html";
            }, 1000);

        } catch (error) {

            message.style.color = "#ff5555";
            message.textContent = error.message;

        } finally {

            button.disabled = false;
            button.textContent = "LOGIN TO YOUR ACCOUNT";

        }

    });

}


// =====================================
// DASHBOARD - LOAD USER PROFILE
// =====================================

const profileDetails = document.getElementById("profileDetails");

if (profileDetails) {

    async function loadDashboard() {

        const welcomeMessage = document.getElementById("welcomeMessage");

        try {

            const { data: userData, error: userError } =
                await db.auth.getUser();

            if (userError) throw userError;

            const user = userData.user;

            if (!user) {
                window.location.href = "login.html";
                return;
            }

            const { data: profile, error: profileError } = await db
                .from("profiles")
                .select("*")
                .eq("id", user.id)
                .single();

            if (profileError) throw profileError;

            welcomeMessage.textContent =
                "Welcome, " + profile.full_name + "!";
                // =====================================
// CALCULATE DAILY NUTRITION TARGETS
// =====================================

function calculateNutritionTargets(profile) {

    const age = Number(profile.age);
    const weight = Number(profile.weight_kg);
    const height = Number(profile.height_cm);

    const gender = String(profile.gender || "").toLowerCase();
    const activity = String(profile.activity_level || "").toLowerCase();
    const goal = String(profile.fitness_goal || "").toLowerCase();

    // Validate required profile information

    if (
        !age || !weight || !height ||
        !["male", "female"].includes(gender)
    ) {
        console.warn("Nutrition targets unavailable. Check age, gender, height and weight.");
        return null;
    }

    // Activity multipliers

    const activityMultipliers = {
        sedentary: 1.2,
        lightly_active: 1.375,
        moderately_active: 1.55,
        very_active: 1.725
    };

    const activityMultiplier =
        activityMultipliers[activity];

    if (!activityMultiplier) {
        console.warn("Invalid activity level.");
        return null;
    }

    // Mifflin-St Jeor BMR calculation

    let bmr = (10 * weight) + (6.25 * height) - (5 * age);

    bmr += gender === "male" ? 5 : -161;

    // Daily maintenance calories

    let calories = bmr * activityMultiplier;

    // Fitness goal adjustments

    if (goal === "muscle gain") {
        calories += 250;
    } else if (goal === "weight loss" || goal === "fat loss") {
        calories -= 500;
    } else if (goal === "strength building") {
        calories += 150;
    }

    // Protein and fat targets

    const protein = weight * 1.9;
    const fats = weight * 0.8;

    // Remaining calories for carbohydrates

    const carbs = Math.max(
        0,
        (calories - (protein * 4) - (fats * 9)) / 4
    );

    return {
        calories: Math.round(calories),
        protein: Math.round(protein),
        fats: Math.round(fats),
        carbs: Math.round(carbs)
    };
}

// Calculate targets for the logged-in user

const nutritionTargets = calculateNutritionTargets(profile);

            // =====================================
// LOAD TODAY'S NUTRITION SUMMARY
// =====================================

async function loadTodayNutrition() {

    try {

        // Get today's date in local time
        const now = new Date();

        const todayDate =
            now.getFullYear() + "-" +
            String(now.getMonth() + 1).padStart(2, "0") + "-" +
            String(now.getDate()).padStart(2, "0");

        // Fetch today's diet records
        const { data: dietRecords, error } = await db
            .from("diet_records")
            .select("calories, protein, carbs, fats")
            .eq("user_id", user.id)
            .eq("diet_date", todayDate);

        if (error) throw error;

        // Calculate total nutrients
        const totals = (dietRecords || []).reduce((sum, item) => {

            sum.calories += Number(item.calories) || 0;
            sum.protein += Number(item.protein) || 0;
            sum.carbs += Number(item.carbs) || 0;
            sum.fats += Number(item.fats) || 0;

            return sum;

        }, {
            calories: 0,
            protein: 0,
            carbs: 0,
            fats: 0
        });

        // Update dashboard values
        document.getElementById("nutritionCalories").textContent =
            Math.round(totals.calories) + " kcal";

        document.getElementById("nutritionProtein").textContent =
            totals.protein.toFixed(1) + " g";

        document.getElementById("nutritionCarbs").textContent =
            totals.carbs.toFixed(1) + " g";

        document.getElementById("nutritionFats").textContent =
            totals.fats.toFixed(1) + " g";

            // =====================================
// DISPLAY DAILY NUTRITION TARGETS
// =====================================
if (nutritionTargets) {

    // Display daily targets
    document.getElementById("caloriesTarget").textContent =
        "Target: " + nutritionTargets.calories + " kcal";

    document.getElementById("proteinTarget").textContent =
        "Target: " + nutritionTargets.protein + " g";

    document.getElementById("carbsTarget").textContent =
        "Target: " + nutritionTargets.carbs + " g";

    document.getElementById("fatsTarget").textContent =
        "Target: " + nutritionTargets.fats + " g";


    // Update progress bars
    function updateNutritionProgress(id, consumed, target) {

        const bar = document.getElementById(id);

        if (!bar) return;

        const percentage = target > 0
            ? Math.min((consumed / target) * 100, 100)
            : 0;

        bar.style.width = percentage + "%";
    }

    updateNutritionProgress("caloriesProgress", totals.calories, nutritionTargets.calories);
    updateNutritionProgress("proteinProgress", totals.protein, nutritionTargets.protein);
    updateNutritionProgress("carbsProgress", totals.carbs, nutritionTargets.carbs);
    updateNutritionProgress("fatsProgress", totals.fats, nutritionTargets.fats);

}
// =====================================
// REMAINING / EXCEEDED NUTRITION
// =====================================

function updateRemainingNutrition(id, target, consumed, unit) {

    const element = document.getElementById(id);

    if (!element) return;

    const difference = target - consumed;

    if (difference < 0) {

        element.textContent =
            "Exceeded by " + Math.abs(difference).toFixed(1) + " " + unit;

        element.classList.add("exceeded");

    } else {

        element.textContent =
            difference.toFixed(1) + " " + unit + " left";

        element.classList.remove("exceeded");
    }
}

updateRemainingNutrition(
    "remainingCalories",
    nutritionTargets.calories,
    totals.calories,
    "kcal"
);

updateRemainingNutrition(
    "remainingProtein",
    nutritionTargets.protein,
    totals.protein,
    "g"
);

updateRemainingNutrition(
    "remainingCarbs",
    nutritionTargets.carbs,
    totals.carbs,
    "g"
);

updateRemainingNutrition(
    "remainingFats",
    nutritionTargets.fats,
    totals.fats,
    "g"
);

    } catch (error) {

        console.error("Nutrition summary error:", error);

    }

}

loadTodayNutrition();
            // =====================================
            // LOAD TODAY'S TRAINING PLAN
            // =====================================

            const todayDayNumber = new Date().getDay();

            const dayNames = [
                "SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY",
                "THURSDAY", "FRIDAY", "SATURDAY"
            ];

            const todayDayName = document.getElementById("todayDayName");
            const todayTrainingTitle = document.getElementById("todayTrainingTitle");
            const todayMuscleGroups = document.getElementById("todayMuscleGroups");
            const todayTrainingMessage = document.getElementById("todayTrainingMessage");

            if (todayDayName && todayTrainingTitle && todayMuscleGroups && todayTrainingMessage) {

                todayDayName.textContent = dayNames[todayDayNumber];

                const { data: routine, error: routineError } = await db
                    .from("weekly_routines")
                    .select("muscle_groups, is_rest_day")
                    .eq("user_id", user.id)
                    .eq("day_of_week", todayDayNumber)
                    .maybeSingle();

                if (routineError) {
                    console.error("Today's training error:", routineError);
                    todayTrainingTitle.textContent = "Unable to load today's plan";
                    todayTrainingMessage.textContent = "Please refresh the page.";

                } else if (!routine || routine.is_rest_day) {

                    todayTrainingTitle.textContent = "REST DAY";
                    todayTrainingMessage.textContent =
                        "Recover, relax and get ready for your next workout.";

                } else if (routine.muscle_groups && routine.muscle_groups.length > 0) {

                    todayTrainingTitle.textContent = "TODAY'S MUSCLE GROUPS";
                    todayMuscleGroups.innerHTML = "";

                    routine.muscle_groups.forEach(muscle => {
                        const tag = document.createElement("span");
                        tag.className = "routine-muscle-tag";
                        tag.textContent = muscle;
                        todayMuscleGroups.appendChild(tag);
                    });

                    todayTrainingMessage.textContent =
                        "Stay consistent. Every workout counts!";

                } else {

                    todayTrainingTitle.textContent = "NO TRAINING PLANNED";
                    todayTrainingMessage.textContent =
                        "Set today's muscle groups in your weekly routine.";

                }
            }


            // Update dashboard fitness summary

            document.getElementById("summaryWeight").textContent =
                (profile.weight_kg ?? "--") + " kg";

            document.getElementById("summaryHeight").textContent =
                (profile.height_cm ?? "--") + " cm";

            document.getElementById("summaryGoal").textContent =
                profile.fitness_goal || "Not set";


            // Display profile details safely

            profileDetails.innerHTML = `
                <div class="profile-item">
                    <span>FULL NAME</span>
                    <strong>${escapeHTML(profile.full_name || "Not available")}</strong>
                </div>

                <div class="profile-item">
                    <span>EMAIL ADDRESS</span>
                    <strong>${escapeHTML(user.email || "Not available")}</strong>
                </div>

                <div class="profile-item">
                    <span>AGE</span>
                    <strong>${escapeHTML(profile.age ?? "Not available")}</strong>
                </div>

                <div class="profile-item">
                    <span>GENDER</span>
                    <strong>${escapeHTML(profile.gender || "Not specified")}</strong>
                </div>

                <div class="profile-item">
                    <span>HEIGHT</span>
                    <strong>${escapeHTML(profile.height_cm ?? "Not available")} cm</strong>
                </div>

                <div class="profile-item">
                    <span>CURRENT WEIGHT</span>
                    <strong>${escapeHTML(profile.weight_kg ?? "Not available")} kg</strong>
                </div>

                <div class="profile-item">
                    <span>FITNESS GOAL</span>
                    <strong>${escapeHTML(profile.fitness_goal || "Not specified")}</strong>
                </div>

                <div class="profile-item">
                    <span>GYM JOINING DATE</span>
                    <strong>${escapeHTML(profile.gym_joining_date || "Not available")}</strong>
                </div>
            `;

        } catch (error) {

            profileDetails.textContent =
                "Error loading profile: " + error.message;

        }

    }

    loadDashboard();
}


// =====================================
// USER LOGOUT
// =====================================

const logoutButton = document.getElementById("logoutButton");

if (logoutButton) {

    logoutButton.addEventListener("click", async function () {

        logoutButton.disabled = true;
        logoutButton.textContent = "LOGGING OUT...";

        const { error } = await db.auth.signOut();

        if (error) {
            alert(error.message);
            logoutButton.disabled = false;
            logoutButton.textContent = "LOGOUT";
            return;
        }

        window.location.href = "login.html";

    });

}


// =====================================
// FORGOT PASSWORD
// =====================================

const forgotPasswordLink = document.getElementById("forgotPassword");

if (forgotPasswordLink) {

    forgotPasswordLink.addEventListener("click", async function (event) {

        event.preventDefault();

        const email = document.getElementById("loginEmail").value.trim();
        const message = document.getElementById("loginMessage");

        if (!email) {
            message.style.color = "#ff5555";
            message.textContent =
                "Please enter your registered email address first.";

            document.getElementById("loginEmail").focus();
            return;
        }

        try {

            message.style.color = "#ffa347";
            message.textContent = "Sending password reset link...";

            const { error } = await db.auth.resetPasswordForEmail(email, {
                redirectTo: window.location.origin + "/reset-password.html"
            });

            if (error) throw error;

            message.style.color = "#4ade80";
            message.textContent =
                "Password reset link sent! Please check your email.";

        } catch (error) {

            message.style.color = "#ff5555";
            message.textContent = error.message;

        }

    });

}


// =====================================
// RESET PASSWORD
// =====================================

const resetPasswordForm = document.getElementById("resetPasswordForm");

if (resetPasswordForm) {

    resetPasswordForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const newPassword = document.getElementById("newPassword").value;
        const confirmPassword = document.getElementById("confirmPassword").value;

        const button = document.getElementById("resetButton");
        const message = document.getElementById("resetMessage");

        if (newPassword !== confirmPassword) {
            message.style.color = "#ff5555";
            message.textContent = "Passwords do not match.";
            return;
        }

        button.disabled = true;
        button.textContent = "UPDATING...";
        message.textContent = "";

        try {

            const { data: sessionData, error: sessionError } =
                await db.auth.getSession();

            if (sessionError) throw sessionError;

            if (!sessionData.session) {
                throw new Error(
                    "Reset link is invalid or expired. Please request a new one."
                );
            }

            const { error } = await db.auth.updateUser({
                password: newPassword
            });

            if (error) throw error;

            message.style.color = "#4ade80";
            message.textContent =
                "Password updated successfully! You can now log in.";

            resetPasswordForm.reset();

        } catch (error) {

            message.style.color = "#ff5555";
            message.textContent = error.message;

        } finally {

            button.disabled = false;
            button.textContent = "UPDATE PASSWORD";

        }

    });

}


// =====================================
// EDIT PROFILE
// =====================================

const editProfileButton = document.getElementById("editProfileButton");
const editProfileSection = document.getElementById("editProfileSection");
const editProfileForm = document.getElementById("editProfileForm");
const cancelEditButton = document.getElementById("cancelEditButton");

if (editProfileButton && editProfileForm) {

    editProfileButton.addEventListener("click", async function () {

        editProfileButton.disabled = true;
        editProfileButton.textContent = "LOADING...";

        try {

            const { data: userData, error: userError } =
                await db.auth.getUser();

            if (userError) throw userError;

            if (!userData.user) {
                window.location.href = "login.html";
                return;
            }

            const { data: profile, error } = await db
                .from("profiles")
                .select("*")
                .eq("id", userData.user.id)
                .single();
console.log("STEP 2: Profile fetched", profile, error);
            if (error) throw error;

            document.getElementById("editFullName").value = profile.full_name || "";
            document.getElementById("editAge").value = profile.age || "";
            document.getElementById("editGender").value = profile.gender || "";
            document.getElementById("editHeight").value = profile.height_cm || "";
            document.getElementById("editWeight").value = profile.weight_kg || "";
            document.getElementById("editFitnessGoal").value = profile.fitness_goal || "";
            document.getElementById("editActivityLevel").value =
    profile.activity_level || "very_active";
    console.log(
    "Activity Level field:",
    document.getElementById("editActivityLevel")
);
            document.getElementById("editGymDate").value = profile.gym_joining_date || "";

          editProfileSection.style.display = "block";
            editProfileSection.scrollIntoView({ behavior: "smooth" });
console.log("STEP 3: Opening Edit Profile section");
        } catch (error) {

            alert("Could not load profile: " + error.message);

        } finally {

            editProfileButton.disabled = false;
            editProfileButton.textContent = "EDIT PROFILE";

        }

    });


    // Save updated profile

    editProfileForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const saveButton = document.getElementById("saveProfileButton");
        const message = document.getElementById("editProfileMessage");

        saveButton.disabled = true;
        saveButton.textContent = "SAVING...";
        message.textContent = "";

        try {

            const { data: userData, error: userError } =
                await db.auth.getUser();

            if (userError) throw userError;
            if (!userData.user) throw new Error("Please log in again.");

            const updatedProfile = {

                full_name: document.getElementById("editFullName").value.trim(),
                age: Number(document.getElementById("editAge").value),
                gender: document.getElementById("editGender").value || null,
                height_cm: Number(document.getElementById("editHeight").value),
                weight_kg: Number(document.getElementById("editWeight").value),
                fitness_goal: document.getElementById("editFitnessGoal").value.trim(),
                activity_level: document.getElementById("editActivityLevel").value,
                gym_joining_date: document.getElementById("editGymDate").value || null,
                updated_at: new Date().toISOString()

            };

            const { error } = await db
                .from("profiles")
                .update(updatedProfile)
                .eq("id", userData.user.id);

            if (error) throw error;

            message.style.color = "#4ade80";
            message.textContent = "Profile updated successfully!";

            setTimeout(() => {
                window.location.reload();
            }, 1000);

        } catch (error) {

            message.style.color = "#ff5555";
            message.textContent = error.message;

        } finally {

            saveButton.disabled = false;
            saveButton.textContent = "SAVE CHANGES";

        }

    });


    // Cancel editing

    cancelEditButton.addEventListener("click", function () {

       editProfileSection.style.display = "none";
        editProfileForm.reset();

    });

}


// =====================================
// ACCOUNT DROPDOWN MENU
// =====================================

// =====================================
// ACCOUNT DROPDOWN MENU
// =====================================

const accountMenuButton =
    document.getElementById("accountMenuButton");

const accountDropdown =
    document.getElementById("accountDropdown");

if (accountMenuButton && accountDropdown) {

    accountMenuButton.addEventListener("click", function (event) {

        event.stopPropagation();

        accountDropdown.style.display =
            accountDropdown.style.display === "block"
                ? "none"
                : "block";

    });

    document.addEventListener("click", function (event) {

        if (!event.target.closest(".account-menu")) {
            accountDropdown.style.display = "none";
        }

    });

}

const myProfileButton =
    document.getElementById("myProfileButton");

if (myProfileButton) {

    myProfileButton.addEventListener("click", function () {

        const profileSection =
            document.getElementById("profileSection");

        if (profileSection) {

            profileSection.style.display = "block";

            profileSection.scrollIntoView({
                behavior: "smooth"
            });

        }

        if (accountDropdown) {
            accountDropdown.style.display = "none";
        }

    });

}

/* ==========================================
   ELLITE MAKER - WEEKLY MUSCLE SPLIT
========================================== */

const weeklyRoutineGrid = document.getElementById("weeklyRoutineGrid");

if (weeklyRoutineGrid) {

    const editRoutineButton = document.getElementById("editRoutineButton");
    const saveRoutineButton = document.getElementById("saveRoutineButton");
    const routineMessage = document.getElementById("routineMessage");

    const trainingDays = [
        { number: 1, name: "Monday" },
        { number: 2, name: "Tuesday" },
        { number: 3, name: "Wednesday" },
        { number: 4, name: "Thursday" },
        { number: 5, name: "Friday" },
        { number: 6, name: "Saturday" },
        { number: 0, name: "Sunday" }
    ];

    const muscleOptions = [
        "Legs",
        "Cardio",
        "Forearms",
        "Chest",
        "Back",
        "Abs",
        "Biceps",
        "Triceps",
        "Shoulder"
    ];

    let weeklyRoutineData = {};
    let routineEditMode = false;
    let currentRoutineUserId = null;


    function createDefaultRoutine() {

        const routine = {};

        trainingDays.forEach(day => {

            routine[day.number] = {
                muscle_groups: [],
                is_rest_day: false
            };

        });

        return routine;
    }


    function renderWeeklyRoutine() {

        weeklyRoutineGrid.innerHTML = "";

        trainingDays.forEach(day => {

            const routine = weeklyRoutineData[day.number];

            const card = document.createElement("div");
            card.className = "routine-day-card";
            card.dataset.day = day.number;

            let content = `<h4>${day.name.toUpperCase()}</h4>`;

            if (routineEditMode) {

                content += `<div class="routine-edit-area">`;

                muscleOptions.forEach(muscle => {

                    const checked = routine.muscle_groups.includes(muscle)
                        ? "checked"
                        : "";

                    content += `
                        <label>
                            <input
                                type="checkbox"
                                class="muscle-checkbox"
                                value="${muscle}"
                                ${checked}
                                ${routine.is_rest_day ? "disabled" : ""}
                            >
                            ${muscle}
                        </label>
                    `;

                });

                content += `
                    <label class="routine-rest-option">
                        <input
                            type="checkbox"
                            class="rest-checkbox"
                            ${routine.is_rest_day ? "checked" : ""}
                        >
                        Rest Day
                    </label>
                `;

                content += `</div>`;

            } else {

                content += `<div class="routine-muscle-list">`;

                if (routine.is_rest_day) {

                    content += `
                        <span class="routine-muscle-tag routine-rest-tag">
                            REST DAY
                        </span>
                    `;

                } else if (routine.muscle_groups.length > 0) {

                    routine.muscle_groups.forEach(muscle => {

                        content += `
                            <span class="routine-muscle-tag">
                                ${muscle}
                            </span>
                        `;

                    });

                } else {

                    content += `
                        <span class="routine-empty">
                            No training planned
                        </span>
                    `;

                }

                content += `</div>`;

            }

            card.innerHTML = content;
            weeklyRoutineGrid.appendChild(card);

        });

        editRoutineButton.textContent =
            routineEditMode ? "CANCEL EDIT" : "EDIT ROUTINE";

        saveRoutineButton.style.display =
            routineEditMode ? "block" : "none";

    }


    async function loadWeeklyRoutine() {

        routineMessage.textContent = "Loading your weekly routine...";

        const { data: userData, error: userError } =
            await db.auth.getUser();
        console.log("STEP 1: User fetched", userData);
        if (userError || !userData.user) {

            routineMessage.textContent =
                "Please log in to view your routine.";

            return;
        }

        currentRoutineUserId = userData.user.id;

        const { data, error } = await db
            .from("weekly_routines")
            .select("*")
            .eq("user_id", currentRoutineUserId);

        if (error) {

            console.error("Routine loading error:", error);

            routineMessage.textContent =
                "Unable to load routine. Please refresh.";

            return;
        }

        weeklyRoutineData = createDefaultRoutine();

        data.forEach(row => {

            weeklyRoutineData[row.day_of_week] = {
                muscle_groups: row.muscle_groups || [],
                is_rest_day: row.is_rest_day || false
            };

        });

        routineMessage.textContent =
            "Your weekly training plan. It repeats every week.";

        renderWeeklyRoutine();

    }


    editRoutineButton.addEventListener("click", function () {

        if (!routineEditMode) {

            routineEditMode = true;
            renderWeeklyRoutine();

            routineMessage.textContent =
                "Select muscle groups, cardio or rest days.";

        } else {

            routineEditMode = false;
            loadWeeklyRoutine();

        }

    });


    weeklyRoutineGrid.addEventListener("change", function (event) {

        const card = event.target.closest(".routine-day-card");

        if (!card) return;

        const dayNumber = Number(card.dataset.day);

        if (event.target.classList.contains("rest-checkbox")) {

            const isRestDay = event.target.checked;

            weeklyRoutineData[dayNumber].is_rest_day = isRestDay;

            if (isRestDay) {
                weeklyRoutineData[dayNumber].muscle_groups = [];
            }

            renderWeeklyRoutine();

        } else if (event.target.classList.contains("muscle-checkbox")) {

            const selectedMuscles = Array.from(
                card.querySelectorAll(".muscle-checkbox:checked")
            ).map(input => input.value);

            weeklyRoutineData[dayNumber].muscle_groups =
                selectedMuscles;

            weeklyRoutineData[dayNumber].is_rest_day = false;

            const restCheckbox = card.querySelector(".rest-checkbox");

            if (restCheckbox) {
                restCheckbox.checked = false;
            }

        }

    });


    saveRoutineButton.addEventListener("click", async function () {

        if (!currentRoutineUserId) {

            routineMessage.textContent =
                "Please log in before saving.";

            return;
        }

        saveRoutineButton.disabled = true;
        saveRoutineButton.textContent = "SAVING...";

        const rows = trainingDays.map(day => ({

            user_id: currentRoutineUserId,
            day_of_week: day.number,
            muscle_groups:
                weeklyRoutineData[day.number].muscle_groups,
            is_rest_day:
                weeklyRoutineData[day.number].is_rest_day,
            updated_at: new Date().toISOString()

        }));

        const { error } = await db
            .from("weekly_routines")
            .upsert(rows, {
                onConflict: "user_id,day_of_week"
            });

        saveRoutineButton.disabled = false;
        saveRoutineButton.textContent = "SAVE WEEKLY ROUTINE";

        if (error) {

            console.error("Routine save error:", error);

            routineMessage.textContent =
                "Could not save routine. Please try again.";

            return;
        }

        routineEditMode = false;

        routineMessage.textContent =
            "Your weekly routine has been saved successfully!";

        renderWeeklyRoutine();

    });


    loadWeeklyRoutine();

}


// =====================================
// ELLITE MAKER - EXERCISE LIBRARY
// =====================================

const exerciseList = document.getElementById("exerciseList");

if (exerciseList) {

    const muscleGroupSelect = document.getElementById("exerciseMuscleGroup");
    const exerciseListTitle = document.getElementById("exerciseListTitle");
    const exerciseMessage = document.getElementById("exerciseMessage");

    const defaultExercises = {

        Legs: [
            "Squats",
            "Leg Press",
            "Leg Extension",
            "Leg Curl",
            "Lunges"
        ],

        Cardio: [
            "Treadmill Running",
            "Cycling",
            "Skipping",
            "Jumping Jacks",
            "Mountain Climbers"
        ],

        Forearms: [
            "Wrist Curls",
            "Reverse Wrist Curls",
            "Hammer Curls",
            "Reverse Curls",
            "Farmer's Walk"
        ],

        Chest: [
            "Bench Press",
            "Incline Dumbbell Press",
            "Chest Fly",
            "Push-ups",
            "Cable Crossover"
        ],

        Back: [
            "Lat Pulldown",
            "Seated Cable Row",
            "Deadlift",
            "One-arm Dumbbell Row",
            "Pull-ups"
        ],

        Abs: [
            "Crunches",
            "Leg Raises",
            "Plank",
            "Bicycle Crunches",
            "Russian Twists"
        ],

        Biceps: [
            "Dumbbell Curls",
            "Hammer Curls",
            "Preacher Curls",
            "Barbell Curls",
            "Concentration Curls"
        ],

        Triceps: [
            "Triceps Pushdown",
            "Overhead Triceps Extension",
            "Close-grip Bench Press",
            "Skull Crushers",
            "Bench Dips"
        ],

        Shoulder: [
            "Shoulder Press",
            "Lateral Raises",
            "Front Raises",
            "Reverse Pec Deck",
            "Face Pulls"
        ]

    };

    let exerciseUserId = null;


    async function initializeExerciseLibrary() {

        exerciseMessage.textContent =
            "Loading your exercise library...";

        const { data: userData, error: userError } =
            await db.auth.getUser();

        if (userError || !userData.user) {

            exerciseMessage.textContent =
                "Please log in to access your exercises.";

            return;
        }

        exerciseUserId = userData.user.id;

        const { data: existingExercises, error } = await db
            .from("exercise_library")
            .select("muscle_group")
            .eq("user_id", exerciseUserId);

        if (error) {

            console.error(error);
            exerciseMessage.textContent =
                "Unable to load exercises.";

            return;
        }

        const existingGroups = new Set(
            existingExercises.map(item => item.muscle_group)
        );

        const newRows = [];

        Object.entries(defaultExercises).forEach(([group, exercises]) => {

            if (!existingGroups.has(group)) {

                exercises.forEach(exercise => {

                    newRows.push({
                        user_id: exerciseUserId,
                        muscle_group: group,
                        exercise_name: exercise,
                        original_name: exercise,
                        is_default: true
                    });

                });

            }

        });

        if (newRows.length > 0) {

            const { error: insertError } = await db
                .from("exercise_library")
                .insert(newRows);

            if (insertError) {

                console.error(insertError);

                exerciseMessage.textContent =
                    "Could not initialize default exercises.";

                return;
            }

        }

        exerciseMessage.textContent =
            "Your exercise library is ready.";

        loadExercises();

    }


    async function loadExercises() {

        const selectedGroup = muscleGroupSelect.value;

        exerciseListTitle.textContent =
            selectedGroup.toUpperCase() + " EXERCISES";

        exerciseList.innerHTML =
            "<p>Loading exercises...</p>";

        const { data, error } = await db
            .from("exercise_library")
            .select("*")
            .eq("user_id", exerciseUserId)
            .eq("muscle_group", selectedGroup)
            .order("created_at", { ascending: true });

        if (error) {

            console.error(error);
            exerciseList.innerHTML =
                "<p>Unable to load exercises.</p>";

            return;
        }

        exerciseList.innerHTML = "";

        if (data.length === 0) {

            exerciseList.innerHTML =
                "<p>No exercises found in this category.</p>";

            return;
        }

        data.forEach(exercise => {

            const item = document.createElement("div");
            item.className = "exercise-item";

            const name = document.createElement("span");
            name.className = "exercise-item-name";
            name.textContent = exercise.exercise_name;

            const actions = document.createElement("div");
            actions.className = "exercise-item-actions";

            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.className = "exercise-action-btn";
            editButton.textContent = "✏️";
            editButton.title = "Edit exercise";

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "exercise-action-btn delete";
            deleteButton.textContent = "🗑️";
            deleteButton.title = "Delete exercise";


            editButton.addEventListener("click", async () => {

                const newName = prompt(
                    "Enter the new exercise name:",
                    exercise.exercise_name
                );

                if (!newName || !newName.trim()) return;

                const { error } = await db
                    .from("exercise_library")
                    .update({
                        exercise_name: newName.trim(),
                        updated_at: new Date().toISOString()
                    })
                    .eq("id", exercise.id)
                    .eq("user_id", exerciseUserId);

                if (error) {

                    alert("Unable to update exercise.");
                    console.error(error);

                    return;
                }

                loadExercises();

            });


            deleteButton.addEventListener("click", async () => {

                if (!confirm("Are you sure you want to delete this exercise?")) {
                    return;
                }

                const { error } = await db
                    .from("exercise_library")
                    .delete()
                    .eq("id", exercise.id)
                    .eq("user_id", exerciseUserId);

                if (error) {

                    alert("Unable to delete exercise.");
                    console.error(error);

                    return;
                }

                loadExercises();

            });


            actions.appendChild(editButton);
            actions.appendChild(deleteButton);

            item.appendChild(name);
            item.appendChild(actions);

            exerciseList.appendChild(item);

        });

    }


    muscleGroupSelect.addEventListener("change", loadExercises);


    document.getElementById("addExerciseButton").addEventListener("click", async () => {

        const exerciseName =
            document.getElementById("newExerciseName").value.trim();

        if (!exerciseName) {

            exerciseMessage.textContent =
                "Please enter an exercise name.";

            return;
        }

        const { error } = await db
            .from("exercise_library")
            .insert({
                user_id: exerciseUserId,
                muscle_group: muscleGroupSelect.value,
                exercise_name: exerciseName,
                original_name: null,
                is_default: false
            });

        if (error) {

            console.error(error);

            exerciseMessage.textContent =
                "Unable to add exercise.";

            return;
        }

        document.getElementById("newExerciseName").value = "";

        exerciseMessage.textContent =
            "Exercise added successfully.";

        loadExercises();

    });


    document.getElementById("restoreExercisesButton").addEventListener("click", async () => {

        if (!confirm(
            "Restore the original 5 default exercises for this muscle group? Your custom exercises will remain."
        )) {
            return;
        }

        const selectedGroup = muscleGroupSelect.value;

        const { error: deleteError } = await db
            .from("exercise_library")
            .delete()
            .eq("user_id", exerciseUserId)
            .eq("muscle_group", selectedGroup)
            .eq("is_default", true);

        if (deleteError) {

            console.error(deleteError);

            exerciseMessage.textContent =
                "Unable to restore defaults.";

            return;
        }

        const rows = defaultExercises[selectedGroup].map(exercise => ({

            user_id: exerciseUserId,
            muscle_group: selectedGroup,
            exercise_name: exercise,
            original_name: exercise,
            is_default: true

        }));

        const { error: insertError } = await db
            .from("exercise_library")
            .insert(rows);

        if (insertError) {

            console.error(insertError);

            exerciseMessage.textContent =
                "Unable to restore default exercises.";

            return;
        }

        exerciseMessage.textContent =
            "Default exercises restored.";

        loadExercises();

    });


    initializeExerciseLibrary();

}


// =====================================
// ELLITE MAKER - DAILY WORKOUT
// =====================================

const availableExercises = document.getElementById("availableExercises");

if (availableExercises) {

    const muscleGroupSelect =
        document.getElementById("workoutMuscleGroup");

    const workoutDateInput =
        document.getElementById("workoutDate");

    const plannedMuscleGroups =
        document.getElementById("plannedMuscleGroups");

    const restDayMessage =
        document.getElementById("restDayMessage");

    const selectedExercisesContainer =
        document.getElementById("selectedExercises");

    const workoutMessage =
        document.getElementById("workoutMessage");

    let workoutUserId = null;
    let selectedWorkoutExercises = [];
    let currentWorkoutSessionId = null;
    let workoutRecoveryChecked = false;


    // =====================================
    // LOAD PLANNED MUSCLE GROUPS
    // =====================================

    async function loadPlannedMuscleGroups() {

        if (!workoutUserId || !workoutDateInput.value) return;

        const selectedDate =
            new Date(workoutDateInput.value + "T00:00:00");

        const dayNumber = selectedDate.getDay();

        plannedMuscleGroups.textContent = "Loading routine...";

        const { data, error } = await db
            .from("weekly_routines")
            .select("muscle_groups, is_rest_day")
            .eq("user_id", workoutUserId)
            .eq("day_of_week", dayNumber)
            .maybeSingle();

        if (error) {

            plannedMuscleGroups.textContent =
                "Could not load routine.";

            console.error(error);

            return;
        }


        // No routine planned

        if (!data) {

            plannedMuscleGroups.textContent =
                "No routine planned for this day.";

            restDayMessage.textContent = "";
            muscleGroupSelect.disabled = false;

            const allMuscles = [
                "Legs", "Cardio", "Forearms", "Chest", "Back",
                "Abs", "Biceps", "Triceps", "Shoulder"
            ];

            muscleGroupSelect.innerHTML =
                '<option value="">Select Muscle Group</option>';

            allMuscles.forEach(group => {

                const option = document.createElement("option");
                option.value = group;
                option.textContent = group;

                muscleGroupSelect.appendChild(option);

            });

            muscleGroupSelect.value = "";

            await loadAvailableExercises();

            return;
        }


        // Rest day

        if (data.is_rest_day) {

            plannedMuscleGroups.textContent = "REST DAY";

            restDayMessage.textContent =
                "Your weekly routine marks this as a rest day.";

            muscleGroupSelect.value = "";
            muscleGroupSelect.disabled = true;

            availableExercises.innerHTML =
                "<p>Rest day — no exercises planned.</p>";

            return;
        }


        // Planned muscle groups

        const groups = data.muscle_groups || [];

        plannedMuscleGroups.textContent = groups.length
            ? groups.join(" + ")
            : "No muscle groups assigned.";

        restDayMessage.textContent = "";
        muscleGroupSelect.disabled = false;
        muscleGroupSelect.innerHTML = "";

        if (groups.length > 0) {

            groups.forEach(group => {

                const option = document.createElement("option");
                option.value = group;
                option.textContent = group;

                muscleGroupSelect.appendChild(option);

            });

            muscleGroupSelect.value = groups[0];

        } else {

            muscleGroupSelect.innerHTML =
                '<option value="">No muscle groups assigned</option>';

        }

        await loadAvailableExercises();

    }


    // =====================================
    // UNFINISHED WORKOUT RECOVERY
    // =====================================

    async function loadUnfinishedWorkout() {

        if (workoutRecoveryChecked) return;

        workoutRecoveryChecked = true;

        const workoutDate = workoutDateInput.value;
        const muscleGroup = muscleGroupSelect.value;

        if (!workoutDate || !muscleGroup || !workoutUserId) return;

        try {

            const { data: session, error: sessionError } = await db
                .from("workout_sessions")
                .select("id")
                .eq("user_id", workoutUserId)
                .eq("workout_date", workoutDate)
                .eq("muscle_group", muscleGroup)
                .eq("is_completed", false)
                .order("created_at", { ascending: false })
                .limit(1)
                .maybeSingle();

            if (sessionError) throw sessionError;

            if (!session) return;

            currentWorkoutSessionId = session.id;

            const { data: exercises, error: exerciseError } = await db
                .from("workout_exercises")
                .select("id, exercise_library_id, exercise_name, sort_order")
                .eq("workout_id", session.id)
                .eq("user_id", workoutUserId)
                .order("sort_order", { ascending: true });

            if (exerciseError) throw exerciseError;

            if (!exercises || exercises.length === 0) return;

            const exerciseIds =
                exercises.map(exercise => exercise.id);

            const { data: sets, error: setsError } = await db
                .from("workout_sets")
                .select("workout_exercise_id, set_number, reps, weight_kg")
                .in("workout_exercise_id", exerciseIds)
                .eq("user_id", workoutUserId)
                .order("set_number", { ascending: true });

            if (setsError) throw setsError;


            selectedWorkoutExercises = exercises.map(exercise => {

                const exerciseSets = sets
                    .filter(set =>
                        set.workout_exercise_id === exercise.id
                    )
                    .map(set => ({
                        reps: String(set.reps),
                        weight: String(set.weight_kg)
                    }));

                return {

                    id: exercise.exercise_library_id,
                    name: exercise.exercise_name,
                    sets: exerciseSets,
                    originalSets: exerciseSets.map(set => ({ ...set })),
                    saved: true,
                    editing: false,
                    workoutExerciseId: exercise.id

                };

            });

            workoutMessage.textContent =
                "Your unfinished workout has been restored.";

            await loadAvailableExercises();

        } catch (error) {

            console.error("Workout recovery error:", error);

            workoutMessage.textContent =
                "Could not restore your unfinished workout: " + error.message;

        }

    }


    // =====================================
    // GET OR CREATE WORKOUT SESSION
    // =====================================

    async function getOrCreateWorkoutSession() {

        if (currentWorkoutSessionId) {
            return currentWorkoutSessionId;
        }

        const workoutDate = workoutDateInput.value;
        const muscleGroup = muscleGroupSelect.value;

        const { data: existingSession, error: sessionError } = await db
            .from("workout_sessions")
            .select("id")
            .eq("user_id", workoutUserId)
            .eq("workout_date", workoutDate)
            .eq("muscle_group", muscleGroup)
            .eq("is_completed", false)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();

        if (sessionError) throw sessionError;

        if (existingSession) {

            currentWorkoutSessionId = existingSession.id;
            return currentWorkoutSessionId;

        }


        const { data: completedSessions, error: completedError } = await db
            .from("workout_sessions")
            .select("id")
            .eq("user_id", workoutUserId)
            .eq("workout_date", workoutDate)
            .eq("muscle_group", muscleGroup)
            .eq("is_completed", true)
            .limit(1);

        if (completedError) throw completedError;

        if (completedSessions && completedSessions.length > 0) {

            const continueAnyway = confirm(
                "A " + muscleGroup +
                " workout already exists for this date. Do you want to create another session?"
            );

            if (!continueAnyway) {
                return null;
            }

        }


        const { data: newSession, error: insertError } = await db
            .from("workout_sessions")
            .insert({
                user_id: workoutUserId,
                workout_date: workoutDate,
                muscle_group: muscleGroup
            })
            .select("id")
            .single();

        if (insertError) throw insertError;

        currentWorkoutSessionId = newSession.id;

        return currentWorkoutSessionId;

    }


    // =====================================
    // LOAD AVAILABLE EXERCISES
    // =====================================

    async function loadAvailableExercises() {

        const selectedGroup = muscleGroupSelect.value;

        if (!selectedGroup || !workoutUserId) {

            availableExercises.innerHTML =
                "<p>Select a muscle group first.</p>";

            return;
        }

        availableExercises.innerHTML =
            "<p>Loading exercises...</p>";

        const { data, error } = await db
            .from("exercise_library")
            .select("id, exercise_name")
            .eq("user_id", workoutUserId)
            .eq("muscle_group", selectedGroup)
            .order("created_at", { ascending: true });

        if (error) {

            console.error(error);

            availableExercises.innerHTML =
                "<p>Unable to load exercises.</p>";

            return;
        }

        availableExercises.innerHTML = "";

        if (!data || data.length === 0) {

            availableExercises.innerHTML =
                "<p>No exercises available in this category.</p>";

            return;
        }


        data.forEach(exercise => {

            const item = document.createElement("div");
            item.className = "available-exercise-item";

            const name = document.createElement("span");
            name.className = "exercise-item-name";
            name.textContent = exercise.exercise_name;

            const addButton = document.createElement("button");
            addButton.type = "button";
            addButton.className = "add-workout-exercise";
            addButton.textContent = "＋ ADD";

            const exerciseIndex = selectedWorkoutExercises.findIndex(
                selected => selected.id === exercise.id
            );

            if (exerciseIndex !== -1) {

                addButton.textContent =
                    selectedWorkoutExercises[exerciseIndex].saved
                        ? "SAVED"
                        : "ADDED";

                addButton.disabled = true;

            }


            addButton.addEventListener("click", () => {

                if (selectedWorkoutExercises.some(
                    selected => selected.id === exercise.id
                )) {
                    return;
                }

                selectedWorkoutExercises.push({

                    id: exercise.id,
                    name: exercise.exercise_name,

                    sets: [
                        { reps: "", weight: "" },
                        { reps: "", weight: "" },
                        { reps: "", weight: "" }
                    ],

                    saved: false,
                    workoutExerciseId: null

                });

                loadAvailableExercises();

            });


            item.appendChild(name);
            item.appendChild(addButton);


            // Show workout details below selected exercise

            if (exerciseIndex !== -1) {

                const selectedExercise =
                    selectedWorkoutExercises[exerciseIndex];

                const details = document.createElement("div");
                details.className =
                    "selected-exercise-card workout-exercise-details";

                details.style.width = "100%";
                details.style.flexBasis = "100%";
                details.style.gridColumn = "1 / -1";


                const labels = document.createElement("div");
                labels.className = "workout-set-row";

                ["SET", "REPS", "WEIGHT (KG)"].forEach(labelText => {

                    const label = document.createElement("span");
                    label.textContent = labelText;

                    labels.appendChild(label);

                });

                details.appendChild(labels);


                selectedExercise.sets.forEach((set, setIndex) => {

                    const row = document.createElement("div");
                    row.className = "workout-set-row";

                    const setNumber = document.createElement("span");
                    setNumber.textContent = `S${setIndex + 1}`;

                    const repsInput = document.createElement("input");
                    repsInput.type = "number";
                    repsInput.min = "1";
                    repsInput.placeholder = "Reps";
                    repsInput.value = set.reps;

                    repsInput.disabled =
                        selectedExercise.saved && !selectedExercise.editing;

                    repsInput.addEventListener("input", () => {
                        selectedExercise.sets[setIndex].reps =
                            repsInput.value;
                    });


                    const weightInput = document.createElement("input");
                    weightInput.type = "number";
                    weightInput.min = "0";
                    weightInput.step = "0.5";
                    weightInput.placeholder = "Kg";
                    weightInput.value = set.weight;

                    weightInput.disabled =
                        selectedExercise.saved && !selectedExercise.editing;

                    weightInput.addEventListener("input", () => {
                        selectedExercise.sets[setIndex].weight =
                            weightInput.value;
                    });


                    row.appendChild(setNumber);
                    row.appendChild(repsInput);
                    row.appendChild(weightInput);

                    details.appendChild(row);

                });


                // SAVE EXERCISE BUTTON

                const saveExerciseButton = document.createElement("button");
                saveExerciseButton.type = "button";
                saveExerciseButton.className = "primary-btn";

                saveExerciseButton.textContent = selectedExercise.saved
                    ? (selectedExercise.editing
                        ? "SAVE CHANGES"
                        : "EXERCISE SAVED ✓")
                    : "SAVE EXERCISE";

                saveExerciseButton.disabled =
                    selectedExercise.saved && !selectedExercise.editing;


                // EDIT BUTTON

                const editExerciseButton = document.createElement("button");
                editExerciseButton.type = "button";
                editExerciseButton.className = "add-workout-exercise";

                editExerciseButton.textContent =
                    selectedExercise.editing
                        ? "CANCEL EDIT"
                        : "EDIT";

                editExerciseButton.style.marginLeft = "10px";

                editExerciseButton.addEventListener("click", () => {

                    if (selectedExercise.editing) {

                        selectedExercise.sets =
                            selectedExercise.originalSets.map(
                                set => ({ ...set })
                            );

                        selectedExercise.editing = false;

                    } else {

                        selectedExercise.editing = true;

                    }

                    loadAvailableExercises();

                });

                if (selectedExercise.saved) {
                    details.appendChild(editExerciseButton);
                }


                // SAVE EXERCISE HANDLER

                saveExerciseButton.addEventListener("click", async () => {

                    const button = saveExerciseButton;

                    button.disabled = true;
                    button.textContent = "SAVING...";

                    try {

                        const preparedSets = [];

                        for (
                            let i = 0;
                            i < selectedExercise.sets.length;
                            i++
                        ) {

                            const set = selectedExercise.sets[i];

                            if (set.reps === "" && set.weight === "") {
                                continue;
                            }

                            const reps = Number(set.reps);

                            const weight =
                                set.weight === "" ? 0 : Number(set.weight);

                            if (
                                set.reps === "" ||
                                !Number.isInteger(reps) ||
                                reps <= 0 ||
                                !Number.isFinite(weight) ||
                                weight < 0
                            ) {

                                throw new Error(
                                    "Please enter valid reps and weight for every filled set."
                                );

                            }

                            preparedSets.push({

                                set_number: i + 1,
                                reps: reps,
                                weight_kg: weight

                            });

                        }

                        if (preparedSets.length === 0) {
                            throw new Error(
                                "Enter at least one set before saving."
                            );
                        }


                        // UPDATE EXISTING SAVED EXERCISE

                        if (
                            selectedExercise.saved &&
                            selectedExercise.editing
                        ) {

                            const exerciseId =
                                selectedExercise.workoutExerciseId;

                            const oldSetRows =
                                selectedExercise.originalSets.map(
                                    (set, index) => ({

                                        workout_exercise_id: exerciseId,
                                        user_id: workoutUserId,
                                        set_number: index + 1,
                                        reps: Number(set.reps),
                                        weight_kg:
                                            set.weight === ""
                                                ? 0
                                                : Number(set.weight)

                                    })
                                );


                            const { error: deleteError } = await db
                                .from("workout_sets")
                                .delete()
                                .eq("workout_exercise_id", exerciseId)
                                .eq("user_id", workoutUserId);

                            if (deleteError) throw deleteError;


                            const newSetRows = preparedSets.map(set => ({

                                workout_exercise_id: exerciseId,
                                user_id: workoutUserId,
                                set_number: set.set_number,
                                reps: set.reps,
                                weight_kg: set.weight_kg

                            }));

                            const { error: updateError } = await db
                                .from("workout_sets")
                                .insert(newSetRows);

                            if (updateError) {

                                if (oldSetRows.length > 0) {

                                    const { error: restoreError } = await db
                                        .from("workout_sets")
                                        .insert(oldSetRows);

                                    if (restoreError) {
                                        console.error(
                                            "Previous sets restoration failed:",
                                            restoreError
                                        );
                                    }

                                }

                                throw updateError;
                            }


                            selectedExercise.originalSets =
                                selectedExercise.sets.map(
                                    set => ({ ...set })
                                );

                            selectedExercise.editing = false;
                            selectedExercise.saved = true;

                            workoutMessage.textContent =
                                selectedExercise.name +
                                " updated successfully!";

                            await loadAvailableExercises();

                            return;

                        }


                        // SAVE A NEW EXERCISE

                        const workoutId =
                            await getOrCreateWorkoutSession();

                        if (!workoutId) {

                            button.disabled = false;
                            button.textContent = "SAVE EXERCISE";

                            return;
                        }

                        const { data: savedExercise, error: exerciseError } =
                            await db
                                .from("workout_exercises")
                                .insert({

                                    workout_id: workoutId,
                                    user_id: workoutUserId,
                                    exercise_library_id: selectedExercise.id,
                                    exercise_name: selectedExercise.name,
                                    sort_order: exerciseIndex + 1

                                })
                                .select("id")
                                .single();

                        if (exerciseError) throw exerciseError;


                        const setRows = preparedSets.map(set => ({

                            workout_exercise_id: savedExercise.id,
                            user_id: workoutUserId,
                            set_number: set.set_number,
                            reps: set.reps,
                            weight_kg: set.weight_kg

                        }));

                        const { error: setsError } = await db
                            .from("workout_sets")
                            .insert(setRows);

                        if (setsError) {

                            await db
                                .from("workout_exercises")
                                .delete()
                                .eq("id", savedExercise.id)
                                .eq("user_id", workoutUserId);

                            throw setsError;
                        }


                        selectedExercise.saved = true;
                        selectedExercise.editing = false;

                        selectedExercise.workoutExerciseId =
                            savedExercise.id;

                        selectedExercise.originalSets =
                            selectedExercise.sets.map(
                                set => ({ ...set })
                            );

                        workoutMessage.textContent =
                            selectedExercise.name +
                            " saved successfully!";

                        await loadAvailableExercises();

                    } catch (error) {

                        console.error("Exercise save error:", error);

                        workoutMessage.textContent = error.message;

                        button.disabled = false;

                        button.textContent = selectedExercise.saved
                            ? "SAVE CHANGES"
                            : "SAVE EXERCISE";

                    }

                });


                details.appendChild(saveExerciseButton);


                // ADD SET BUTTON

                const addSetButton = document.createElement("button");
                addSetButton.type = "button";
                addSetButton.className = "add-workout-exercise";
                addSetButton.textContent = "+ ADD SET";

                addSetButton.disabled =
                    selectedExercise.saved && !selectedExercise.editing;

                addSetButton.addEventListener("click", () => {

                    selectedExercise.sets.push({
                        reps: "",
                        weight: ""
                    });

                    loadAvailableExercises();

                });

                details.appendChild(addSetButton);


                // REMOVE EXERCISE BUTTON

                const removeButton = document.createElement("button");
                removeButton.type = "button";
                removeButton.className = "remove-workout-exercise";
                removeButton.textContent = "REMOVE EXERCISE";

                removeButton.disabled =
                    selectedExercise.saved && !selectedExercise.editing;

                removeButton.addEventListener("click", () => {

                    selectedWorkoutExercises.splice(exerciseIndex, 1);

                    loadAvailableExercises();

                });

                details.appendChild(removeButton);

                item.appendChild(details);

            }

            availableExercises.appendChild(item);

        });

    }


    // No separate selected-exercises section is needed anymore

    function renderSelectedExercises() {
        // Workout details are rendered inside each exercise card.
    }


    // =====================================
    // DATE CHANGE HANDLER
    // =====================================

    workoutDateInput.addEventListener("change", async function () {

        currentWorkoutSessionId = null;
        selectedWorkoutExercises = [];
        workoutRecoveryChecked = false;

        renderSelectedExercises();

        await loadPlannedMuscleGroups();
        await loadUnfinishedWorkout();

    });


    // =====================================
    // MUSCLE GROUP CHANGE HANDLER
    // =====================================

    muscleGroupSelect.addEventListener("change", async function () {

        currentWorkoutSessionId = null;
        selectedWorkoutExercises = [];
        workoutRecoveryChecked = false;

        renderSelectedExercises();

        await loadAvailableExercises();
        await loadUnfinishedWorkout();

    });


    // =====================================
    // SET TODAY'S DATE AUTOMATICALLY
    // =====================================

    const today = new Date();

    workoutDateInput.value =
        `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;


    // =====================================
    // INITIALIZE DAILY WORKOUT
    // =====================================

    async function initializeDailyWorkout() {

        const { data, error } = await db.auth.getUser();

        if (error || !data.user) {

            workoutMessage.textContent =
                "Please log in to start your workout.";

            return;
        }

        workoutUserId = data.user.id;

        workoutMessage.textContent =
            "Loading your training plan...";

        await loadPlannedMuscleGroups();
        await loadUnfinishedWorkout();

    }


    // =====================================
    // SAVE DAILY WORKOUT TO SUPABASE
    // =====================================

    document.getElementById("saveWorkoutButton").addEventListener(
        "click",
        async function () {

            const saveButton = this;

            if (!workoutUserId) {

                workoutMessage.textContent =
                    "Please log in first.";

                return;
            }

            if (!workoutDateInput.value || !muscleGroupSelect.value) {

                workoutMessage.textContent =
                    "Please select workout date and muscle group.";

                return;
            }

            if (selectedWorkoutExercises.length === 0) {

                workoutMessage.textContent =
                    "Please add at least one exercise.";

                return;
            }


            const unsavedExercises =
                selectedWorkoutExercises.filter(
                    exercise => !exercise.saved
                );

            if (unsavedExercises.length > 0) {

                workoutMessage.textContent =
                    "Please SAVE EXERCISE for every selected exercise first.";

                return;
            }

            if (!currentWorkoutSessionId) {

                workoutMessage.textContent =
                    "No workout session found. Please save your exercises first.";

                return;
            }


            saveButton.disabled = true;
            saveButton.textContent = "COMPLETING WORKOUT...";

            workoutMessage.textContent =
                "Completing your workout...";

            try {

                const { error } = await db
                    .from("workout_sessions")
                    .update({
                        is_completed: true
                    })
                    .eq("id", currentWorkoutSessionId)
                    .eq("user_id", workoutUserId);

                if (error) throw error;

                workoutMessage.textContent =
                    "Workout completed successfully! Great work!";

                saveButton.textContent =
                    "WORKOUT COMPLETED ✓";

            } catch (error) {

                console.error("Workout completion error:", error);

                workoutMessage.textContent =
                    "Could not complete workout: " + error.message;

                saveButton.disabled = false;
                saveButton.textContent = "SAVE WORKOUT";

            }

        }
    );


    initializeDailyWorkout();

}


// =====================================
// ELLITE MAKER - WORKOUT HISTORY
// =====================================

if (document.getElementById("workoutHistoryList")) {

    const historyList =
        document.getElementById("workoutHistoryList");

    const historyDate =
        document.getElementById("historyDate");

    const historyMuscleGroup =
        document.getElementById("historyMuscleGroup");

    const clearHistoryFilters =
        document.getElementById("clearHistoryFilters");


    async function loadWorkoutHistory() {

        historyList.innerHTML =
            "<p>Loading workout history...</p>";

        try {

            const { data: authData, error: authError } =
                await db.auth.getUser();

            if (authError || !authData.user) {

                historyList.innerHTML =
                    "<p>Please log in to view your workouts.</p>";

                return;
            }

            const userId = authData.user.id;


            // =====================================
            // LOAD WORKOUT SUMMARY COUNTS
            // =====================================

            const { data: allWorkouts, error: statsError } = await db
                .from("workout_sessions")
                .select("id, muscle_group, is_completed, workout_date, created_at")
                .eq("user_id", userId);

            if (statsError) throw statsError;


            // First circle: All workout sessions

            document.getElementById("totalWorkoutCount").textContent =
                allWorkouts.length;


            // Find completed workouts, newest first

            const completedWorkouts = allWorkouts
                .filter(workout => workout.is_completed === true)
                .sort((a, b) =>
                    new Date(b.created_at) - new Date(a.created_at)
                );


            // Second circle: Completed workout count

            const recentWorkoutCount =
                document.getElementById("recentWorkoutCount");

            const recentWorkoutLabel =
                document.getElementById("recentWorkoutLabel");


            if (completedWorkouts.length > 0) {

                recentWorkoutCount.textContent =
                    completedWorkouts.length;

                recentWorkoutLabel.textContent =
                    completedWorkouts[0].muscle_group + " workouts";

            } else {

                recentWorkoutCount.textContent = "0";

                recentWorkoutLabel.textContent =
                    "No completed workouts";

            }


            // =====================================
            // LOAD WORKOUT HISTORY LIST
            // =====================================

            let query = db
                .from("workout_sessions")
                .select("id, workout_date, muscle_group, is_completed, created_at")
                .eq("user_id", userId)
                .order("workout_date", { ascending: false });

            if (historyDate.value) {
                query = query.eq("workout_date", historyDate.value);
            }

            if (historyMuscleGroup.value) {
                query = query.eq("muscle_group", historyMuscleGroup.value);
            }

            const { data: workouts, error } = await query;

            if (error) throw error;

            if (!workouts || workouts.length === 0) {

                historyList.innerHTML =
                    "<p>No workouts found.</p>";

                return;
            }

            historyList.innerHTML = "";


            workouts.forEach(workout => {

                const card = document.createElement("div");
                card.className = "workout-history-card";

                const status = workout.is_completed
                    ? "COMPLETED"
                    : "IN PROGRESS";

              card.innerHTML = `
    <h3>${escapeHTML(workout.muscle_group)}</h3>
    <p>Date: ${escapeHTML(workout.workout_date)}</p>
    <p>Status: ${status}</p>

    <button type="button" class="view-workout-button">
        VIEW DETAILS
    </button>
                <button type="button" class="edit-workout-button">
    EDIT WORKOUT
</button>
    <button type="button" class="delete-workout-button">
        DELETE WORKOUT
    </button>

    <div class="workout-history-details" hidden></div>
`;


                const viewButton =
                    card.querySelector(".view-workout-button");
                    const deleteButton = card.querySelector(".delete-workout-button");

deleteButton.addEventListener("click", async () => {

    const confirmed = confirm(
        "Are you sure you want to delete this workout? This action cannot be undone."
    );

    if (!confirmed) return;

    deleteButton.disabled = true;
    deleteButton.textContent = "DELETING...";

    try {

        const { error: deleteError } = await db
            .from("workout_sessions")
            .delete()
            .eq("id", workout.id)
            .eq("user_id", userId);

        if (deleteError) throw deleteError;

        card.remove();

        await loadWorkoutHistory();

    } catch (error) {

        console.error("Delete workout error:", error);

        alert("Could not delete workout: " + error.message);

        deleteButton.disabled = false;
        deleteButton.textContent = "DELETE WORKOUT";

    }

});

                const details =
                    card.querySelector(".workout-history-details");


// =====================================
// EDIT WORKOUT
// =====================================

const editButton = card.querySelector(".edit-workout-button");

editButton.addEventListener("click", async () => {

    const editSection = document.getElementById("editWorkoutSection");
    const formContainer = document.getElementById("editWorkoutFormContainer");
    const editMessage = document.getElementById("editWorkoutMessage");

    editSection.hidden = false;
    editSection.scrollIntoView({ behavior: "smooth" });

    formContainer.textContent = "Loading workout details...";
    editMessage.textContent = "";

    editButton.disabled = true;
    editButton.textContent = "LOADING...";

    try {

        const { data: exercises, error: exerciseError } = await db
            .from("workout_exercises")
            .select("id, exercise_name, sort_order")
            .eq("workout_id", workout.id)
            .eq("user_id", userId)
            .order("sort_order", { ascending: true });

        if (exerciseError) throw exerciseError;

        const exerciseData = [];

        for (const exercise of exercises) {

            const { data: sets, error: setsError } = await db
                .from("workout_sets")
                .select("id, set_number, reps, weight_kg")
                .eq("workout_exercise_id", exercise.id)
                .eq("user_id", userId)
                .order("set_number", { ascending: true });

            if (setsError) throw setsError;

            exerciseData.push({
                id: exercise.id,
                name: exercise.exercise_name,
                sets: (sets || []).map(set => ({
                    reps: String(set.reps),
                    weight: String(set.weight_kg)
                }))
            });

        }

        formContainer.innerHTML = "";

        // WORKOUT DATE

        const dateGroup = document.createElement("div");
        dateGroup.className = "edit-workout-group";

        const dateLabel = document.createElement("label");
        dateLabel.textContent = "Workout Date";

        const dateInput = document.createElement("input");
        dateInput.type = "date";
        dateInput.value = workout.workout_date;

        dateGroup.append(dateLabel, dateInput);
        formContainer.appendChild(dateGroup);


        // MUSCLE GROUP

        const muscleGroupContainer = document.createElement("div");
        muscleGroupContainer.className = "edit-workout-group";

        const muscleLabel = document.createElement("label");
        muscleLabel.textContent = "Muscle Group";

        const muscleSelect = document.createElement("select");

        [
            "Legs", "Cardio", "Forearms", "Chest", "Back",
            "Abs", "Biceps", "Triceps", "Shoulder"
        ].forEach(group => {

            const option = document.createElement("option");
            option.value = group;
            option.textContent = group;

            muscleSelect.appendChild(option);

        });

        muscleSelect.value = workout.muscle_group;

        muscleGroupContainer.append(muscleLabel, muscleSelect);
        formContainer.appendChild(muscleGroupContainer);


        // EXERCISE EDITOR

        const exerciseContainer = document.createElement("div");
        formContainer.appendChild(exerciseContainer);


        function renderEditExercises() {

            exerciseContainer.innerHTML = "";

            exerciseData.forEach((exercise, exerciseIndex) => {

                const exerciseCard = document.createElement("div");
                exerciseCard.className = "edit-exercise-card";

                const heading = document.createElement("h3");
                heading.textContent = "Exercise " + (exerciseIndex + 1);

                const nameLabel = document.createElement("label");
                nameLabel.textContent = "Exercise Name";

                const nameInput = document.createElement("input");
                nameInput.type = "text";
                nameInput.value = exercise.name;
                nameInput.className = "edit-workout-group";

                nameInput.addEventListener("input", () => {
                    exercise.name = nameInput.value;
                });

                exerciseCard.append(heading, nameLabel, nameInput);


                const setHeading = document.createElement("h4");
                setHeading.textContent = "Sets";
                exerciseCard.appendChild(setHeading);


                exercise.sets.forEach((set, setIndex) => {

                    const row = document.createElement("div");
                    row.className = "edit-workout-set-row";

                    const number = document.createElement("span");
                    number.textContent = "S" + (setIndex + 1);

                    const repsInput = document.createElement("input");
                    repsInput.type = "number";
                    repsInput.min = "1";
                    repsInput.placeholder = "Reps";
                    repsInput.value = set.reps;

                    repsInput.addEventListener("input", () => {
                        set.reps = repsInput.value;
                    });

                    const weightInput = document.createElement("input");
                    weightInput.type = "number";
                    weightInput.min = "0";
                    weightInput.step = "0.5";
                    weightInput.placeholder = "Weight (kg)";
                    weightInput.value = set.weight;

                    weightInput.addEventListener("input", () => {
                        set.weight = weightInput.value;
                    });

                    const removeSetButton = document.createElement("button");
                    removeSetButton.type = "button";
                    removeSetButton.textContent = "✕";
                    removeSetButton.className = "edit-remove-button";

                    removeSetButton.addEventListener("click", () => {

                        exercise.sets.splice(setIndex, 1);
                        renderEditExercises();

                    });

                    row.append(
                        number,
                        repsInput,
                        weightInput,
                        removeSetButton
                    );

                    exerciseCard.appendChild(row);

                });


                // ADD SET

                const addSetButton = document.createElement("button");
                addSetButton.type = "button";
                addSetButton.textContent = "+ ADD SET";
                addSetButton.className = "edit-save-button";

                addSetButton.addEventListener("click", () => {

                    exercise.sets.push({
                        reps: "",
                        weight: ""
                    });

                    renderEditExercises();

                });

                exerciseCard.appendChild(addSetButton);
                exerciseContainer.appendChild(exerciseCard);

            });

        }

        renderEditExercises();


        // SAVE AND CANCEL BUTTONS

        const actions = document.createElement("div");
        actions.className = "edit-workout-actions";

        const saveButton = document.createElement("button");
        saveButton.type = "button";
        saveButton.className = "edit-save-button";
        saveButton.textContent = "SAVE WORKOUT CHANGES";

        const cancelButton = document.createElement("button");
        cancelButton.type = "button";
        cancelButton.className = "edit-cancel-button";
        cancelButton.textContent = "CANCEL";

        actions.append(saveButton, cancelButton);
        formContainer.appendChild(actions);


        cancelButton.addEventListener("click", () => {

            editSection.hidden = true;
            formContainer.innerHTML = "";
            editMessage.textContent = "";

        });


        // SAVE CHANGES TO SUPABASE

        saveButton.addEventListener("click", async () => {

            if (!dateInput.value) {
                editMessage.textContent = "Please select a workout date.";
                return;
            }

            if (exerciseData.length === 0) {
                editMessage.textContent = "No exercises found to save.";
                return;
            }

            for (const exercise of exerciseData) {

                if (!exercise.name.trim()) {
                    editMessage.textContent = "Exercise name cannot be empty.";
                    return;
                }

                if (exercise.sets.length === 0) {
                    editMessage.textContent =
                        "Each exercise must have at least one set.";
                    return;
                }

                for (const set of exercise.sets) {

                    const reps = Number(set.reps);
                    const weight = Number(set.weight);

                    if (
                        set.reps === "" ||
                        !Number.isInteger(reps) ||
                        reps <= 0 ||
                        set.weight === "" ||
                        !Number.isFinite(weight) ||
                        weight < 0
                    ) {
                        editMessage.textContent =
                            "Please enter valid reps and weight for every set.";
                        return;
                    }

                }

            }

            saveButton.disabled = true;
            saveButton.textContent = "SAVING...";

            try {

                // UPDATE WORKOUT SESSION

                const { error: sessionError } = await db
                    .from("workout_sessions")
                    .update({
                        workout_date: dateInput.value,
                        muscle_group: muscleSelect.value
                    })
                    .eq("id", workout.id)
                    .eq("user_id", userId);

                if (sessionError) throw sessionError;


                // UPDATE EXERCISES AND THEIR SETS

                for (const exercise of exerciseData) {

                    const { error: nameError } = await db
                        .from("workout_exercises")
                        .update({
                            exercise_name: exercise.name.trim()
                        })
                        .eq("id", exercise.id)
                        .eq("user_id", userId);

                    if (nameError) throw nameError;


                    const { error: deleteSetsError } = await db
                        .from("workout_sets")
                        .delete()
                        .eq("workout_exercise_id", exercise.id)
                        .eq("user_id", userId);

                    if (deleteSetsError) throw deleteSetsError;


                    const newSetRows = exercise.sets.map((set, index) => ({
                        workout_exercise_id: exercise.id,
                        user_id: userId,
                        set_number: index + 1,
                        reps: Number(set.reps),
                        weight_kg: Number(set.weight)
                    }));

                    const { error: insertSetsError } = await db
                        .from("workout_sets")
                        .insert(newSetRows);

                    if (insertSetsError) throw insertSetsError;

                }

                editMessage.textContent =
                    "Workout updated successfully!";

                await loadWorkoutHistory();

                editSection.hidden = true;

            } catch (error) {

                console.error("Workout edit error:", error);

                editMessage.textContent =
                    "Could not save changes: " + error.message;

                saveButton.disabled = false;
                saveButton.textContent = "SAVE WORKOUT CHANGES";

            }

        });

    } catch (error) {

        console.error("Load workout for editing error:", error);

        formContainer.textContent =
            "Could not load workout: " + error.message;

    } finally {

        editButton.disabled = false;
        editButton.textContent = "EDIT WORKOUT";

    }

});

                viewButton.addEventListener("click", async () => {

                    if (!details.hidden) {

                        details.hidden = true;
                        viewButton.textContent = "VIEW DETAILS";

                        return;
                    }

                    details.hidden = false;
                    details.textContent = "Loading exercises...";

                    viewButton.textContent = "HIDE DETAILS";


                    const { data: exercises, error: exerciseError } = await db
                        .from("workout_exercises")
                        .select("id, exercise_name")
                        .eq("workout_id", workout.id)
                        .eq("user_id", userId);

                    if (exerciseError) {

                        details.textContent =
                            exerciseError.message;

                        return;
                    }

                    if (!exercises || exercises.length === 0) {

                        details.textContent =
                            "No exercises saved.";

                        return;
                    }

                    details.innerHTML = "";


                    for (const exercise of exercises) {

                        const exerciseBlock =
                            document.createElement("div");

                        const heading =
                            document.createElement("h4");

                        heading.textContent =
                            exercise.exercise_name;

                        exerciseBlock.appendChild(heading);


                        const { data: sets, error: setsError } = await db
                            .from("workout_sets")
                            .select("set_number, reps, weight_kg")
                            .eq("workout_exercise_id", exercise.id)
                            .eq("user_id", userId)
                            .order("set_number", { ascending: true });


                        if (setsError) {

                            const errorText =
                                document.createElement("p");

                            errorText.textContent =
                                setsError.message;

                            exerciseBlock.appendChild(errorText);

                        } else if (sets && sets.length > 0) {

                            sets.forEach(set => {

                                const setText =
                                    document.createElement("p");

                                setText.textContent =
                                    `Set ${set.set_number}: ${set.reps} reps × ${set.weight_kg} kg`;

                                exerciseBlock.appendChild(setText);

                            });

                        }

                        details.appendChild(exerciseBlock);

                    }

                });


                // Automatically open workout details

                viewButton.click();

                historyList.appendChild(card);

            });

        } catch (error) {

            console.error("Workout history error:", error);

            historyList.innerHTML =
                "<p>Could not load workouts: " +
                escapeHTML(error.message) +
                "</p>";

        }

    }


    historyDate.addEventListener("change", loadWorkoutHistory);

    historyMuscleGroup.addEventListener("change", loadWorkoutHistory);


    clearHistoryFilters.addEventListener("click", () => {

        historyDate.value = "";
        historyMuscleGroup.value = "";

        loadWorkoutHistory();

    });


    // =====================================
    // LOAD EXERCISES FOR PROGRESS TRACKING
    // =====================================

    async function loadProgressExerciseOptions() {

        const exerciseSelect =
            document.getElementById("progressExerciseSelect");

        if (!exerciseSelect) return;

        try {

            const { data: authData, error: authError } =
                await db.auth.getUser();

            if (authError) throw authError;

            if (!authData.user) return;

            const { data: exercises, error } = await db
                .from("workout_exercises")
                .select("exercise_name")
                .eq("user_id", authData.user.id)
                .order("exercise_name", { ascending: true });

            if (error) throw error;

            const uniqueExercises = [
                ...new Set(
                    (exercises || [])
                        .map(exercise => exercise.exercise_name)
                        .filter(Boolean)
                )
            ];

            exerciseSelect.innerHTML =
                '<option value="">Select an exercise</option>';

            uniqueExercises.forEach(exerciseName => {

                const option = document.createElement("option");

                option.value = exerciseName;
                option.textContent = exerciseName;

                exerciseSelect.appendChild(option);

            });

        } catch (error) {

            console.error(
                "Progress exercise loading error:",
                error
            );

        }

    }

    loadProgressExerciseOptions();

    // =====================================
    // LOAD SELECTED EXERCISE PROGRESS
    // =====================================

    const progressExerciseSelect =
        document.getElementById("progressExerciseSelect");

    if (progressExerciseSelect) {

        progressExerciseSelect.addEventListener("change", async function () {

            const selectedExercise = this.value;

            const progressSection =
                document.getElementById("exerciseProgressSection");

            const summary =
                document.getElementById("exerciseProgressSummary");

            const chartContainer =
                document.getElementById("exerciseProgressChart");

            const history =
                document.getElementById("exerciseProgressHistory");

            if (!selectedExercise) {

                summary.innerHTML = "";
                chartContainer.innerHTML = "";
                history.innerHTML = "";
                return;

            }

            progressSection.hidden = false;

            summary.innerHTML = "<p>Loading progress...</p>";
            chartContainer.innerHTML = "";
            history.innerHTML = "";

            try {

                const { data: authData, error: authError } =
                    await db.auth.getUser();

                if (authError) throw authError;

                if (!authData.user) {
                    throw new Error("Please log in again.");
                }

                const userId = authData.user.id;

                const { data: exercises, error: exerciseError } = await db
                    .from("workout_exercises")
                    .select("id, workout_id")
                    .eq("user_id", userId)
                    .eq("exercise_name", selectedExercise);

                if (exerciseError) throw exerciseError;

                if (!exercises || exercises.length === 0) {
                    throw new Error("No workout records found.");
                }

                const progressData = [];

                for (const exercise of exercises) {

                    const { data: session, error: sessionError } = await db
                        .from("workout_sessions")
                        .select("workout_date, is_completed")
                        .eq("id", exercise.workout_id)
                        .eq("user_id", userId)
                        .maybeSingle();

                    if (sessionError) throw sessionError;

                    if (!session || !session.is_completed) continue;

                    const { data: sets, error: setsError } = await db
                        .from("workout_sets")
                        .select("set_number, reps, weight_kg")
                        .eq("workout_exercise_id", exercise.id)
                        .eq("user_id", userId);

                    if (setsError) throw setsError;

                    if (sets && sets.length > 0) {

                        const heaviestSet = sets.reduce((best, set) =>
                            Number(set.weight_kg) > Number(best.weight_kg)
                                ? set
                                : best
                        );

                        progressData.push({

                            date: session.workout_date,
                            weight: Number(heaviestSet.weight_kg),
                            reps: Number(heaviestSet.reps)

                        });

                    }

                }

                progressData.sort((a, b) =>
                    new Date(a.date) - new Date(b.date)
                );

                if (progressData.length === 0) {

                    summary.innerHTML =
                        "<p>No completed workout progress available yet.</p>";

                    return;

                }

                const bestWeight = Math.max(
                    ...progressData.map(item => item.weight)
                );

                const latestWeight =
                    progressData[progressData.length - 1].weight;

                const firstWeight =
                    progressData[0].weight;

                const improvement =
                    latestWeight - firstWeight;

                summary.innerHTML = `
                    <div class="progress-summary-card">
                        <h3>${bestWeight} kg</h3>
                        <p>HEAVIEST WEIGHT</p>
                    </div>

                    <div class="progress-summary-card">
                        <h3>${latestWeight} kg</h3>
                        <p>LATEST WEIGHT</p>
                    </div>

                    <div class="progress-summary-card">
                        <h3>${improvement >= 0 ? "+" : ""}${improvement} kg</h3>
                        <p>CHANGE SINCE FIRST RECORD</p>
                    </div>

                    <div class="progress-summary-card">
                        <h3>${progressData.length}</h3>
                        <p>WORKOUT RECORDS</p>
                    </div>
                `;

                chartContainer.innerHTML =
                    '<canvas id="exerciseProgressCanvas"></canvas>';

                const canvas =
                    document.getElementById("exerciseProgressCanvas");

                if (window.exerciseProgressChartInstance) {
                    window.exerciseProgressChartInstance.destroy();
                }

                window.exerciseProgressChartInstance =
                    new Chart(canvas, {

                        type: "line",

                        data: {
                            labels: progressData.map(item => item.date),

                            datasets: [{
                                label: "Heaviest weight (kg)",
                                data: progressData.map(item => item.weight),
                                borderColor: "#ff6b00",
                                backgroundColor: "rgba(255, 107, 0, 0.15)",
                                borderWidth: 3,
                                tension: 0.3,
                                fill: true
                            }]

                        },

                        options: {

                            responsive: true,
                            maintainAspectRatio: false,

                            plugins: {
                                legend: {
                                    labels: {
                                        color: "#ffffff"
                                    }
                                }
                            },

                            scales: {

                                x: {
                                    ticks: {
                                        color: "#cccccc"
                                    },
                                    title: {
                                        display: true,
                                        text: "Workout Date",
                                        color: "#ffffff"
                                    }
                                },

                                y: {
                                    beginAtZero: true,
                                    ticks: {
                                        color: "#cccccc"
                                    },
                                    title: {
                                        display: true,
                                        text: "Weight (kg)",
                                        color: "#ffffff"
                                    }
                                }

                            }

                        }

                    });

                history.innerHTML = "<h3>WORKOUT PROGRESS HISTORY</h3>";

                progressData.slice().reverse().forEach(item => {

                    const record = document.createElement("div");

                    record.className = "progress-history-item";

                    record.innerHTML = `
                        <h4>${escapeHTML(item.date)}</h4>
                        <p>Heaviest set: ${item.weight} kg</p>
                        <p>Reps: ${item.reps}</p>
                    `;

                    history.appendChild(record);

                });

            } catch (error) {

                console.error("Exercise progress error:", error);

                summary.textContent =
                    "Could not load progress: " + error.message;

            }

        });

    }


    loadWorkoutHistory();

}

// =====================================
// ELLITE MAKER - PERSONAL RECORDS
// =====================================

if (document.getElementById("personalRecordsList")) {

    async function loadPersonalRecords() {

        const recordsContainer =
            document.getElementById("personalRecordsList");

        const totalRecordsCount =
            document.getElementById("totalRecordsCount");

        const strongestLift =
            document.getElementById("strongestLift");

        try {

            const { data: authData, error: authError } =
                await db.auth.getUser();

            if (authError) throw authError;

            if (!authData.user) {
                recordsContainer.innerHTML =
                    "<p>Please log in to view your personal records.</p>";
                return;
            }

        const { data: records, error } = await db
    .from("personal_records")
    .select("*")
    .eq("user_id", authData.user.id);

if (error) throw error;

const priorityExercises = [
    "Squats",
    "Deadlift",
     "Leg Press"
];

records.sort((a, b) => {
    const indexA = priorityExercises.indexOf(a.exercise_name);
    const indexB = priorityExercises.indexOf(b.exercise_name);

    const priorityA = indexA === -1 ? 999 : indexA;
    const priorityB = indexB === -1 ? 999 : indexB;

    if (priorityA !== priorityB) {
        return priorityA - priorityB;
    }

    return Number(b.best_weight_kg) - Number(a.best_weight_kg);
});

            if (error) throw error;

            recordsContainer.innerHTML = "";

            if (!records || records.length === 0) {

                totalRecordsCount.textContent = "0";
                strongestLift.textContent = "0";

                recordsContainer.innerHTML =
                    "<p>No personal records yet. Complete a workout to start tracking!</p>";

                return;
            }

            totalRecordsCount.textContent = records.length;

            const heaviestWeight = Math.max(
                ...records.map(record =>
                    Number(record.best_weight_kg)
                )
            );

            strongestLift.textContent = heaviestWeight;

            records.forEach(record => {

                const card = document.createElement("div");

                card.className = "personal-record-card";

                const achievedDate = record.achieved_on
                    ? new Date(record.achieved_on + "T00:00:00")
                        .toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric"
                        })
                    : "Date unavailable";

                card.innerHTML = `
                    <h3>${escapeHTML(record.exercise_name)}</h3>

                    <div class="personal-record-details">

                        <div class="personal-record-item">
                            <h4>${Number(record.best_weight_kg)} kg</h4>
                            <p>PERSONAL BEST</p>
                        </div>

                        <div class="personal-record-item">
                            <h4>${Number(record.reps)}</h4>
                            <p>REPS COMPLETED</p>
                        </div>

                    </div>

                    <p class="personal-record-date">
                        Achieved on: ${escapeHTML(achievedDate)}
                    </p>
                `;

                recordsContainer.appendChild(card);

            });

        } catch (error) {

            console.error("Personal Records Error:", error);

            recordsContainer.innerHTML =
                "<p>Could not load personal records: " +
                escapeHTML(error.message) +
                "</p>";

        }

    }

    loadPersonalRecords();

}
