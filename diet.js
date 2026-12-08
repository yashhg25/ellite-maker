
// =====================================
// SUPABASE CONNECTION - DIET PAGE
// =====================================

const SUPABASE_URL = "https://alvbyspzmcbwfjlryfnr.supabase.co";

const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_EJikfACzUTlfEQ8VfLeweA_Xh5Opuk4";

const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

console.log("Diet page Supabase connected");


// =====================================
// COMMON HELPER FUNCTIONS
// =====================================

function getLocalDate() {

    const today = new Date();

    return (
        today.getFullYear() + "-" +
        String(today.getMonth() + 1).padStart(2, "0") + "-" +
        String(today.getDate()).padStart(2, "0")
    );

}


function getDietDate() {

    return (
        document.getElementById("dietDate").value ||
        getLocalDate()
    );

}


// Check whether food uses serving-based nutrition.

function isServingFood(food) {

    return Boolean(
        food &&
        food.serving_unit &&
        food.calories_per_serving !== null &&
        food.calories_per_serving !== undefined
    );

}


// Calculate nutrition for gram-based foods.

function calculateNutrition(food, totalGrams) {

    const multiplier = totalGrams / 100;

    return {

        calories:
            (Number(food.calories_per_100g) || 0) * multiplier,

        protein:
            (Number(food.protein_per_100g) || 0) * multiplier,

        carbs:
            (Number(food.carbs_per_100g) || 0) * multiplier,

        fats:
            (Number(food.fats_per_100g) || 0) * multiplier

    };

}


// Calculate nutrition for serving-based foods.

function calculateServingNutrition(food, quantity) {

    return {

        calories:
            (Number(food.calories_per_serving) || 0) * quantity,

        protein:
            (Number(food.protein_per_serving) || 0) * quantity,

        carbs:
            (Number(food.carbs_per_serving) || 0) * quantity,

        fats:
            (Number(food.fats_per_serving) || 0) * quantity

    };

}


function updateNutritionPreview(nutrition) {

    document.getElementById("previewCalories").textContent =
        nutrition.calories.toFixed(2);

    document.getElementById("previewProtein").textContent =
        nutrition.protein.toFixed(2);

    document.getElementById("previewCarbs").textContent =
        nutrition.carbs.toFixed(2);

    document.getElementById("previewFats").textContent =
        nutrition.fats.toFixed(2);

}


function clearNutritionPreview() {

    updateNutritionPreview({

        calories: 0,
        protein: 0,
        carbs: 0,
        fats: 0

    });

}


// =====================================
// LIVE FOOD SEARCH ELEMENTS
// =====================================

const foodSearch = document.getElementById("foodSearch");

const foodSearchResults =
    document.getElementById("foodSearchResults");

const foodQuantityInput =
    document.getElementById("foodQuantity");

const foodUnitInput =
    document.getElementById("foodUnit");

const unitWeightInput =
    document.getElementById("unitWeight");

const unitWeightContainer =
    document.getElementById("unitWeightContainer");

let selectedFood = null;


// =====================================
// SERVING UNIT HELPER
// =====================================

function setServingUnit(unit) {

    if (!foodUnitInput) return;

    let optionExists = false;

    Array.from(foodUnitInput.options).forEach(option => {

        if (option.value === unit) {
            optionExists = true;
        }

    });

    if (!optionExists) {

        const option = document.createElement("option");

        option.value = unit;
        option.textContent = unit;

        foodUnitInput.appendChild(option);

    }

    foodUnitInput.value = unit;

}


// =====================================
// UPDATE FOOD NUTRITION
// =====================================

function updateFoodNutrition() {

    if (!selectedFood) return;

    const quantity = Number(foodQuantityInput.value);

    if (
        !Number.isFinite(quantity) ||
        quantity <= 0
    ) {

        clearNutritionPreview();

        return;
    }


    // SERVING-BASED FOOD

    if (isServingFood(selectedFood)) {

        const nutrition = calculateServingNutrition(
            selectedFood,
            quantity
        );

        updateNutritionPreview(nutrition);

        return;
    }


    // GRAM-BASED FOOD

    const unit = foodUnitInput
        ? foodUnitInput.value
        : "g";

    let totalGrams = quantity;


    if (unit !== "g") {

        const gramsPerUnit =
            Number(unitWeightInput.value);

        if (
            !Number.isFinite(gramsPerUnit) ||
            gramsPerUnit <= 0
        ) {

            clearNutritionPreview();

            return;
        }

        totalGrams = quantity * gramsPerUnit;

    }


    const nutrition = calculateNutrition(
        selectedFood,
        totalGrams
    );

    updateNutritionPreview(nutrition);

}


// =====================================
// UNIT WEIGHT FIELD VISIBILITY
// =====================================

function updateUnitWeightVisibility() {

    if (!foodUnitInput || !unitWeightContainer) {
        return;
    }


    // Serving-based foods do not need gram conversion.

    if (isServingFood(selectedFood)) {

        unitWeightContainer.style.display = "none";

        foodUnitInput.disabled = true;

        if (unitWeightInput) {
            unitWeightInput.value = "";
        }

        updateFoodNutrition();

        return;
    }


    foodUnitInput.disabled = false;


    if (foodUnitInput.value === "g") {

        unitWeightContainer.style.display = "none";

        if (unitWeightInput) {
            unitWeightInput.value = "";
        }

    } else {

        unitWeightContainer.style.display = "block";

    }

    updateFoodNutrition();

}


if (foodUnitInput) {

    foodUnitInput.addEventListener(
        "change",
        updateUnitWeightVisibility
    );

}


if (unitWeightInput) {

    unitWeightInput.addEventListener(
        "input",
        updateFoodNutrition
    );

}


if (foodQuantityInput) {

    foodQuantityInput.addEventListener(
        "input",
        updateFoodNutrition
    );

}


// =====================================
// SEARCH FOOD FROM DATABASE
// =====================================

if (foodSearch) {

    foodSearch.addEventListener("input", async () => {

        const searchTerm = foodSearch.value.trim();

        if (searchTerm.length < 2) {

            foodSearchResults.innerHTML = "";

            return;
        }


        const { data: foods, error } = await db
            .from("food_items")
            .select(`
                id,
                food_name,
                category,
                calories_per_100g,
                protein_per_100g,
                carbs_per_100g,
                fats_per_100g,
                serving_unit,
                serving_weight_grams,
                calories_per_serving,
                protein_per_serving,
                carbs_per_serving,
                fats_per_serving
            `)
            .ilike("food_name", `%${searchTerm}%`)
            .limit(10);


        if (error) {

            console.error("Food search error:", error);

            foodSearchResults.textContent =
                "Could not search foods.";

            return;
        }


        foodSearchResults.innerHTML = "";


        if (!foods || foods.length === 0) {

            foodSearchResults.textContent =
                "No foods found.";

            return;
        }


        // DISPLAY FOOD SEARCH RESULTS

        foods.forEach(food => {

            const item = document.createElement("div");

            item.className = "meal-item";

            item.style.cursor = "pointer";


            // Display correct nutrition measurement.

            if (isServingFood(food)) {

                const servingWeight =
                    Number(food.serving_weight_grams);

                item.textContent = servingWeight > 0
                    ? `${food.food_name} (${food.calories_per_serving} kcal / 1 ${food.serving_unit} - ${servingWeight} g)`
                    : `${food.food_name} (${food.calories_per_serving} kcal / 1 ${food.serving_unit})`;

            } else {

                item.textContent =
                    `${food.food_name} (${food.calories_per_100g} kcal / 100g)`;

            }


            // SELECT FOOD

            item.addEventListener("click", () => {

                selectedFood = food;

                document.getElementById(
                    "selectedFoodDetails"
                ).style.display = "block";


                document.getElementById(
                    "selectedFoodName"
                ).textContent = food.food_name;


                foodQuantityInput.value = 1;


                if (isServingFood(food)) {

                    // Serving-based food.

                    setServingUnit(food.serving_unit);

                    if (unitWeightInput) {
                        unitWeightInput.value = "";
                    }

                } else {

                    // Existing gram-based food.

                    if (foodUnitInput) {
                        foodUnitInput.value = "g";
                    }

                    if (unitWeightInput) {
                        unitWeightInput.value = "";
                    }

                    foodQuantityInput.value = 100;

                }


                updateUnitWeightVisibility();

                updateFoodNutrition();


                console.log("Selected food:", selectedFood);

            });


            foodSearchResults.appendChild(item);

        });

    });

}


// =====================================
// SAVE NORMAL FOOD TO SUPABASE
// =====================================

const saveFoodBtn =
    document.getElementById("saveFoodBtn");


if (saveFoodBtn) {

    saveFoodBtn.addEventListener("click", async () => {

        if (!selectedFood) {

            alert("Please select a food first.");

            return;
        }


        const quantity = Number(foodQuantityInput.value);


        if (
            !Number.isFinite(quantity) ||
            quantity <= 0
        ) {

            alert("Please enter a valid quantity.");

            return;
        }


        let unit;
        let nutrition;


        // SERVING-BASED FOOD

        if (isServingFood(selectedFood)) {

            unit = selectedFood.serving_unit;

            nutrition = calculateServingNutrition(
                selectedFood,
                quantity
            );

        } else {

            // GRAM-BASED FOOD

            unit = foodUnitInput
                ? foodUnitInput.value
                : "g";


            let totalGrams = quantity;


            if (unit !== "g") {

                const gramsPerUnit =
                    Number(unitWeightInput.value);


                if (
                    !Number.isFinite(gramsPerUnit) ||
                    gramsPerUnit <= 0
                ) {

                    alert(
                        "Please enter the weight in grams for one selected unit."
                    );

                    return;
                }


                totalGrams = quantity * gramsPerUnit;

            }


            nutrition = calculateNutrition(
                selectedFood,
                totalGrams
            );

        }


        const { data: authData, error: authError } =
            await db.auth.getUser();


        if (authError || !authData.user) {

            alert("Please log in first.");

            return;
        }


        const mealType =
            document.getElementById("mealType").value;


        const dietDate = getDietDate();


        saveFoodBtn.disabled = true;

        saveFoodBtn.textContent = "SAVING...";


        try {

            const { error } = await db
                .from("diet_records")
                .insert({

                    user_id: authData.user.id,

                    food_name: selectedFood.food_name,

                    meal_type: mealType,

                    quantity: quantity,

                    unit: unit,

                    calories: nutrition.calories,

                    protein: nutrition.protein,

                    carbs: nutrition.carbs,

                    fats: nutrition.fats,

                    diet_date: dietDate

                });


            if (error) throw error;


            alert("Food saved successfully!");


            // RESET FOOD FORM

            selectedFood = null;

            foodSearch.value = "";

            foodSearchResults.innerHTML = "";


            document.getElementById(
                "selectedFoodDetails"
            ).style.display = "none";


            foodQuantityInput.value = 100;


            if (foodUnitInput) {

                foodUnitInput.disabled = false;

                foodUnitInput.value = "g";

            }


            if (unitWeightInput) {
                unitWeightInput.value = "";
            }


            updateUnitWeightVisibility();

            clearNutritionPreview();


            loadDietRecords();


        } catch (error) {

            console.error("Save food error:", error);

            alert(
                "Could not save food: " + error.message
            );

        } finally {

            saveFoodBtn.disabled = false;

            saveFoodBtn.textContent = "SAVE FOOD";

        }

    });

}


// =====================================
// SAVE CUSTOM FOOD TO SUPABASE
// =====================================

const saveCustomFoodBtn =
    document.getElementById("saveCustomFoodBtn");


if (saveCustomFoodBtn) {

    saveCustomFoodBtn.addEventListener("click", async () => {

        const foodName =
            document.getElementById("customFoodName").value.trim();


        const customQuantityInput =
            document.getElementById("customQuantity");


        const quantity =
            Number(customQuantityInput.value);


        const caloriesInput =
            document.getElementById("customCalories").value;


        const proteinInput =
            document.getElementById("customProtein").value;


        const carbsInput =
            document.getElementById("customCarbs").value;


        const fatsInput =
            document.getElementById("customFats").value;


        const customUnitInput =
            document.getElementById("customFoodUnit");


        const customUnit = customUnitInput
            ? customUnitInput.value
            : "g";


        if (!foodName) {

            alert("Please enter the food name.");

            return;
        }


        if (
            !customQuantityInput.value ||
            !Number.isFinite(quantity) ||
            quantity <= 0
        ) {

            alert("Please enter a valid quantity.");

            return;
        }


        const calories =
            caloriesInput === "" ? 0 : Number(caloriesInput);


        const protein =
            proteinInput === "" ? 0 : Number(proteinInput);


        const carbs =
            carbsInput === "" ? 0 : Number(carbsInput);


        const fats =
            fatsInput === "" ? 0 : Number(fatsInput);


        const nutritionValues = [
            calories,
            protein,
            carbs,
            fats
        ];


        if (
            nutritionValues.some(
                value =>
                    !Number.isFinite(value) ||
                    value < 0
            )
        ) {

            alert(
                "Please enter valid nutrition values (0 or greater)."
            );

            return;
        }


        const { data: authData, error: authError } =
            await db.auth.getUser();


        if (authError || !authData.user) {

            alert("Please log in first.");

            return;
        }


        const selectedDate = getDietDate();


        saveCustomFoodBtn.disabled = true;

        saveCustomFoodBtn.textContent = "SAVING...";


        try {

            const { error } = await db
                .from("diet_records")
                .insert({

                    user_id: authData.user.id,

                    food_name: foodName,

                    meal_type:
                        document.getElementById(
                            "customMealType"
                        ).value,

                    quantity: quantity,

                    unit: customUnit,

                    calories: calories,

                    protein: protein,

                    carbs: carbs,

                    fats: fats,

                    diet_date: selectedDate

                });


            if (error) throw error;


            alert("Custom food saved successfully!");


            // CLEAR CUSTOM FOOD FORM

            document.getElementById(
                "customFoodName"
            ).value = "";


            customQuantityInput.value = "";


            document.getElementById(
                "customCalories"
            ).value = "";


            document.getElementById(
                "customProtein"
            ).value = "";


            document.getElementById(
                "customCarbs"
            ).value = "";


            document.getElementById(
                "customFats"
            ).value = "";


            if (customUnitInput) {
                customUnitInput.value = "g";
            }


            document.getElementById(
                "customFoodForm"
            ).style.display = "none";


            loadDietRecords();


        } catch (error) {

            console.error(
                "Custom food save error:",
                error
            );

            alert(
                "Could not save food: " + error.message
            );

        } finally {

            saveCustomFoodBtn.disabled = false;

            saveCustomFoodBtn.textContent =
                "SAVE CUSTOM FOOD";

        }

    });

}


// =====================================
// LOAD SAVED DIET RECORDS
// =====================================

async function loadDietRecords() {

    const mealContainers = {

        Breakfast:
            document.getElementById("breakfastFoods"),

        Lunch:
            document.getElementById("lunchFoods"),

        Snacks:
            document.getElementById("snacksFoods"),

        Dinner:
            document.getElementById("dinnerFoods")

    };


    Object.values(mealContainers).forEach(container => {

        if (container) {
            container.innerHTML = "<p>Loading...</p>";
        }

    });


    try {

        const { data: authData, error: authError } =
            await db.auth.getUser();


        if (authError || !authData.user) {

            Object.values(mealContainers).forEach(container => {

                if (container) {
                    container.textContent =
                        "Please log in to view diet records.";
                }

            });

            return;
        }


        const selectedDate = getDietDate();


        const { data: records, error } = await db
            .from("diet_records")
            .select("*")
            .eq("user_id", authData.user.id)
            .eq("diet_date", selectedDate)
            .order("created_at", {
                ascending: true
            });


        if (error) throw error;


        Object.values(mealContainers).forEach(container => {

            if (container) {
                container.innerHTML = "";
            }

        });


        let totalCalories = 0;

        let totalProtein = 0;

        let totalCarbs = 0;

        let totalFats = 0;


        const mealCounts = {

            Breakfast: 0,

            Lunch: 0,

            Snacks: 0,

            Dinner: 0

        };


        // DISPLAY EACH FOOD RECORD

        records.forEach(record => {

            const container =
                mealContainers[record.meal_type];


            if (!container) return;


            mealCounts[record.meal_type]++;


            const foodDiv =
                document.createElement("div");


            foodDiv.className = "meal-item";


            const foodName =
                document.createElement("h4");


            foodName.textContent =
                record.food_name;


            const quantity =
                document.createElement("p");


            quantity.textContent =
                `${record.quantity} ${record.unit}`;


            const nutrition =
                document.createElement("p");


            nutrition.textContent =

                `${Number(record.calories).toFixed(1)} kcal | ` +

                `Protein: ${Number(record.protein).toFixed(1)}g | ` +

                `Carbs: ${Number(record.carbs).toFixed(1)}g | ` +

                `Fats: ${Number(record.fats).toFixed(1)}g`;


            foodDiv.appendChild(foodName);

            foodDiv.appendChild(quantity);

            foodDiv.appendChild(nutrition);


            // DELETE BUTTON

            const deleteBtn =
                document.createElement("button");


            deleteBtn.textContent = "DELETE";

            deleteBtn.style.marginTop = "8px";

            deleteBtn.style.padding = "6px 12px";

            deleteBtn.style.cursor = "pointer";


            deleteBtn.addEventListener(
                "click",
                async () => {

                    if (
                        !confirm(
                            "Are you sure you want to delete this food entry?"
                        )
                    ) {

                        return;
                    }


                    const { error: deleteError } = await db
                        .from("diet_records")
                        .delete()
                        .eq("id", record.id)
                        .eq("user_id", authData.user.id);


                    if (deleteError) {

                        alert(
                            "Could not delete food: " +
                            deleteError.message
                        );

                        return;
                    }


                    alert("Food deleted successfully!");


                    loadDietRecords();

                }
            );


            foodDiv.appendChild(deleteBtn);


            container.appendChild(foodDiv);


            // DAILY NUTRITION TOTALS

            totalCalories +=
                Number(record.calories) || 0;


            totalProtein +=
                Number(record.protein) || 0;


            totalCarbs +=
                Number(record.carbs) || 0;


            totalFats +=
                Number(record.fats) || 0;

        });


        // UPDATE MEAL COUNTS

        document.getElementById(
            "breakfastCount"
        ).textContent =
            mealCounts.Breakfast + " items";


        document.getElementById(
            "lunchCount"
        ).textContent =
            mealCounts.Lunch + " items";


        document.getElementById(
            "snacksCount"
        ).textContent =
            mealCounts.Snacks + " items";


        document.getElementById(
            "dinnerCount"
        ).textContent =
            mealCounts.Dinner + " items";


        // EMPTY MEAL MESSAGE

        Object.values(mealContainers).forEach(container => {

            if (container && !container.hasChildNodes()) {

                container.textContent =
                    "No foods added yet.";

            }

        });


        // UPDATE DAILY NUTRITION TOTALS

        document.getElementById(
            "totalCalories"
        ).textContent =
            totalCalories.toFixed(1);


        document.getElementById(
            "totalProtein"
        ).textContent =
            totalProtein.toFixed(1) + " g";


        document.getElementById(
            "totalCarbs"
        ).textContent =
            totalCarbs.toFixed(1) + " g";


        document.getElementById(
            "totalFats"
        ).textContent =
            totalFats.toFixed(1) + " g";


    } catch (error) {

        console.error(
            "Load diet records error:",
            error
        );

        alert(
            "Could not load diet records: " +
            error.message
        );

    }

}


// =====================================
// INITIALIZE DIET PAGE
// =====================================

document.addEventListener("DOMContentLoaded", () => {

    const dateInput =
        document.getElementById("dietDate");


    if (!dateInput) {
        console.error("Diet date input not found.");
        return;
    }


    if (!dateInput.value) {

        dateInput.value = getLocalDate();

    }


    loadDietRecords();


    dateInput.addEventListener("change", () => {

        loadDietRecords();

    });

});
