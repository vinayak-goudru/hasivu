"use client";

import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

type DayName =
  | "Monday"
  | "Tuesday"
  | "Wednesday"
  | "Thursday"
  | "Friday"
  | "Saturday"
  | "Sunday";

interface MealItem {
  id: string;
  day: DayName;
  type: "Breakfast" | "Lunch" | "Snacks";
  isVeg: boolean;
  name: string;
  kcal: number;
  protein: string;
  fat: string;
  carbs: string;
  fibre: string;
  plateTheme: "eggs" | "chikki" | "thali" | "khichdi" | "idli";
}

const DAYS: DayName[] = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const MEALS_BY_DAY: Record<DayName, MealItem[]> = {
  Monday: [
    {
      id: "mon-1",
      day: "Monday",
      type: "Breakfast",
      isVeg: false,
      name: "Boiled eggs + apple shake",
      kcal: 295,
      protein: "16 g",
      fat: "12 g",
      carbs: "28 g",
      fibre: "2 g",
      plateTheme: "eggs",
    },
    {
      id: "mon-2",
      day: "Monday",
      type: "Lunch",
      isVeg: true,
      name: "Jeera rice, dal tadka & salad",
      kcal: 410,
      protein: "15 g",
      fat: "9 g",
      carbs: "66 g",
      fibre: "8 g",
      plateTheme: "thali",
    },
    {
      id: "mon-3",
      day: "Monday",
      type: "Snacks",
      isVeg: true,
      name: "Rajgira chikki + milk",
      kcal: 333,
      protein: "16 g",
      fat: "17 g",
      carbs: "58 g",
      fibre: "2 g",
      plateTheme: "chikki",
    },
  ],
  Tuesday: [
    {
      id: "tue-1",
      day: "Tuesday",
      type: "Breakfast",
      isVeg: true,
      name: "Idli, sambar & coconut chutney",
      kcal: 310,
      protein: "11 g",
      fat: "7 g",
      carbs: "52 g",
      fibre: "5 g",
      plateTheme: "idli",
    },
    {
      id: "tue-2",
      day: "Tuesday",
      type: "Lunch",
      isVeg: true,
      name: "Vegetable khichdi + fresh curd",
      kcal: 385,
      protein: "14 g",
      fat: "10 g",
      carbs: "59 g",
      fibre: "7 g",
      plateTheme: "khichdi",
    },
    {
      id: "tue-3",
      day: "Tuesday",
      type: "Snacks",
      isVeg: true,
      name: "Groundnut chikki + ragi malt",
      kcal: 342,
      protein: "14 g",
      fat: "15 g",
      carbs: "44 g",
      fibre: "4 g",
      plateTheme: "chikki",
    },
  ],
  Wednesday: [
    {
      id: "wed-1",
      day: "Wednesday",
      type: "Breakfast",
      isVeg: true,
      name: "Ragi idli + drumstick sambar",
      kcal: 305,
      protein: "12 g",
      fat: "6 g",
      carbs: "51 g",
      fibre: "6 g",
      plateTheme: "idli",
    },
    {
      id: "wed-2",
      day: "Wednesday",
      type: "Lunch",
      isVeg: true,
      name: "Peas pulao, rajma & cucumber salad",
      kcal: 425,
      protein: "16 g",
      fat: "10 g",
      carbs: "68 g",
      fibre: "9 g",
      plateTheme: "thali",
    },
    {
      id: "wed-3",
      day: "Wednesday",
      type: "Snacks",
      isVeg: false,
      name: "Scrambled eggs + banana milk",
      kcal: 318,
      protein: "17 g",
      fat: "13 g",
      carbs: "33 g",
      fibre: "3 g",
      plateTheme: "eggs",
    },
  ],
  Thursday: [
    {
      id: "thu-1",
      day: "Thursday",
      type: "Breakfast",
      isVeg: true,
      name: "Moong dal khichdi + mint raita",
      kcal: 360,
      protein: "15 g",
      fat: "8 g",
      carbs: "56 g",
      fibre: "7 g",
      plateTheme: "khichdi",
    },
    {
      id: "thu-2",
      day: "Thursday",
      type: "Lunch",
      isVeg: true,
      name: "Steamed rice, sambar & palya",
      kcal: 415,
      protein: "14 g",
      fat: "9 g",
      carbs: "67 g",
      fibre: "8 g",
      plateTheme: "thali",
    },
    {
      id: "thu-3",
      day: "Thursday",
      type: "Snacks",
      isVeg: true,
      name: "Sesame til chikki + toned milk",
      kcal: 328,
      protein: "15 g",
      fat: "16 g",
      carbs: "41 g",
      fibre: "3 g",
      plateTheme: "chikki",
    },
  ],
  Friday: [
    {
      id: "fri-1",
      day: "Friday",
      type: "Breakfast",
      isVeg: false,
      name: "Protein eggs + mango smoothie",
      kcal: 315,
      protein: "17 g",
      fat: "12 g",
      carbs: "34 g",
      fibre: "3 g",
      plateTheme: "eggs",
    },
    {
      id: "fri-2",
      day: "Friday",
      type: "Lunch",
      isVeg: true,
      name: "Bisi bele bath + boondi raita",
      kcal: 430,
      protein: "15 g",
      fat: "11 g",
      carbs: "66 g",
      fibre: "9 g",
      plateTheme: "khichdi",
    },
    {
      id: "fri-3",
      day: "Friday",
      type: "Snacks",
      isVeg: true,
      name: "Steamed millet idli + chutney",
      kcal: 288,
      protein: "10 g",
      fat: "6 g",
      carbs: "48 g",
      fibre: "5 g",
      plateTheme: "idli",
    },
  ],
  Saturday: [
    {
      id: "sat-1",
      day: "Saturday",
      type: "Breakfast",
      isVeg: true,
      name: "Soft mallige idli + tiffin sambar",
      kcal: 298,
      protein: "11 g",
      fat: "6 g",
      carbs: "50 g",
      fibre: "5 g",
      plateTheme: "idli",
    },
    {
      id: "sat-2",
      day: "Saturday",
      type: "Lunch",
      isVeg: true,
      name: "Ghee rice, chana masala & salad",
      kcal: 440,
      protein: "17 g",
      fat: "12 g",
      carbs: "65 g",
      fibre: "8 g",
      plateTheme: "thali",
    },
    {
      id: "sat-3",
      day: "Saturday",
      type: "Snacks",
      isVeg: true,
      name: "Dry fruit chikki + warm milk",
      kcal: 345,
      protein: "15 g",
      fat: "16 g",
      carbs: "45 g",
      fibre: "3 g",
      plateTheme: "chikki",
    },
  ],
  Sunday: [
    {
      id: "sun-1",
      day: "Sunday",
      type: "Breakfast",
      isVeg: false,
      name: "Boiled eggs + badam milk",
      kcal: 325,
      protein: "18 g",
      fat: "14 g",
      carbs: "31 g",
      fibre: "2 g",
      plateTheme: "eggs",
    },
    {
      id: "sun-2",
      day: "Sunday",
      type: "Lunch",
      isVeg: true,
      name: "Festive veg pulao, dal & raita",
      kcal: 445,
      protein: "16 g",
      fat: "12 g",
      carbs: "67 g",
      fibre: "8 g",
      plateTheme: "thali",
    },
    {
      id: "sun-3",
      day: "Sunday",
      type: "Snacks",
      isVeg: true,
      name: "Sweet pongal khichdi + curd",
      kcal: 365,
      protein: "12 g",
      fat: "11 g",
      carbs: "55 g",
      fibre: "4 g",
      plateTheme: "khichdi",
    },
  ],
};

const MEAL_IMAGES: Record<MealItem["plateTheme"], string> = {
  eggs: "/images/meals/meal-eggs.jpg",
  chikki: "/images/meals/meal-chikki.jpg",
  thali: "/images/meals/meal-thali.jpg",
  khichdi: "/images/meals/meal-khichdi.jpg",
  idli: "/images/meals/meal-idli.jpg",
};

function PlateGraphic({
  theme,
  alt,
}: {
  theme: MealItem["plateTheme"];
  alt: string;
}) {
  return (
    <div className="relative h-full w-full overflow-hidden rounded-full bg-white shadow-[0_18px_40px_rgba(15,23,42,0.12)]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={MEAL_IMAGES[theme]}
        alt={alt}
        className="h-full w-full scale-110 object-cover mix-blend-multiply"
      />
    </div>
  );
}

export function MealNutritionCarousel() {
  const [selectedDay, setSelectedDay] = useState<DayName>("Monday");
  const [mealIdx, setMealIdx] = useState(0);

  const dayMeals = MEALS_BY_DAY[selectedDay];
  const activeMeal = dayMeals[mealIdx] ?? dayMeals[0];
  const prevMeal = dayMeals[(mealIdx - 1 + dayMeals.length) % dayMeals.length];
  const nextMeal = dayMeals[(mealIdx + 1) % dayMeals.length];

  const handleDayChange = (day: DayName) => {
    setSelectedDay(day);
    setMealIdx(0);
  };

  const handlePrev = () => {
    if (mealIdx > 0) {
      setMealIdx(mealIdx - 1);
    } else {
      const currentDayIdx = DAYS.indexOf(selectedDay);
      const prevDay = DAYS[(currentDayIdx - 1 + DAYS.length) % DAYS.length];
      setSelectedDay(prevDay);
      setMealIdx(MEALS_BY_DAY[prevDay].length - 1);
    }
  };

  const handleNext = () => {
    if (mealIdx + 1 < dayMeals.length) {
      setMealIdx(mealIdx + 1);
    } else {
      const currentDayIdx = DAYS.indexOf(selectedDay);
      const nextDay = DAYS[(currentDayIdx + 1) % DAYS.length];
      setSelectedDay(nextDay);
      setMealIdx(0);
    }
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setMealIdx((prev) => {
        if (prev + 1 < dayMeals.length) {
          return prev + 1;
        }
        const currentDayIdx = DAYS.indexOf(selectedDay);
        const nextDay = DAYS[(currentDayIdx + 1) % DAYS.length];
        setSelectedDay(nextDay);
        return 0;
      });
    }, 3200);
    return () => clearInterval(timer);
  }, [dayMeals.length, selectedDay]);

  return (
    <section id="meals" className="bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 text-center sm:px-6">
        {/* Heading */}
        <h2 className="mx-auto max-w-2xl text-3xl font-bold leading-tight tracking-tight text-[#1C1C1C] sm:text-5xl">
          Fuelling our community with diverse and nutritious{" "}
          <span className="text-[#E23744]">meals</span>
        </h2>

        {/* Day Selector Pill */}
        <div className="mx-auto mt-10 max-w-3xl overflow-x-auto rounded-full bg-white p-2 shadow-[0_12px_36px_rgba(15,23,42,0.07)] ring-1 ring-slate-100">
          <div className="flex min-w-max items-center justify-between gap-1 sm:gap-2">
            {DAYS.map((day) => {
              const isSelected = selectedDay === day;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleDayChange(day)}
                  className={`relative rounded-full px-4 py-2 text-xs font-semibold transition sm:px-5 sm:text-sm ${
                    isSelected
                      ? "text-[#E23744]"
                      : "text-slate-500 hover:text-[#1C1C1C]"
                  }`}
                >
                  {day}
                  {isSelected && (
                    <span className="absolute bottom-0.5 left-1/2 flex -translate-x-1/2 gap-1">
                      {dayMeals.map((m, idx) => (
                        <span
                          key={m.id}
                          className={`h-1 rounded-full transition-all ${
                            idx === mealIdx ? "w-4 bg-[#E23744]" : "w-1.5 bg-rose-200"
                          }`}
                        />
                      ))}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Arcing Plates Showcase */}
        <div className="relative mx-auto mt-14 flex max-w-4xl items-center justify-center">
          {/* Left Side Plate */}
          <button
            type="button"
            onClick={handlePrev}
            aria-label={`View ${prevMeal.name}`}
            className="hidden h-36 w-36 -translate-x-6 translate-y-10 opacity-75 transition duration-500 hover:scale-105 hover:opacity-100 sm:block"
          >
            <PlateGraphic theme={prevMeal.plateTheme} alt={prevMeal.name} />
          </button>

          {/* Center Active Plate */}
          <div className="relative z-10 h-52 w-52 transition-transform duration-500 sm:h-64 sm:w-64">
            <PlateGraphic theme={activeMeal.plateTheme} alt={activeMeal.name} />
          </div>

          {/* Right Side Plate */}
          <button
            type="button"
            onClick={handleNext}
            aria-label={`View ${nextMeal.name}`}
            className="hidden h-36 w-36 translate-x-6 translate-y-10 opacity-75 transition duration-500 hover:scale-105 hover:opacity-100 sm:block"
          >
            <PlateGraphic theme={nextMeal.plateTheme} alt={nextMeal.name} />
          </button>
        </div>

        {/* Floating Nutrition Info Card */}
        <div className="relative z-20 mx-auto -mt-4 max-w-sm rounded-3xl border border-slate-100 bg-white p-5 text-left shadow-[0_20px_50px_rgba(15,23,42,0.1)]">
          {/* Upward Pointer */}
          <div className="absolute -top-2 left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 border-l border-t border-slate-100 bg-white" />

          <div className="flex items-center gap-2">
            <span
              className={`flex h-4 w-4 items-center justify-center rounded-xs border ${
                activeMeal.isVeg ? "border-emerald-600" : "border-amber-600"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  activeMeal.isVeg ? "bg-emerald-600" : "bg-amber-600"
                }`}
              />
            </span>
            <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              {activeMeal.type}
            </span>
          </div>

          <h3 className="mt-2.5 text-lg font-bold text-[#1C1C1C]">
            {activeMeal.name}
          </h3>

          <div className="my-3 border-t border-dashed border-slate-200" />

          <div className="flex items-center gap-2">
            <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-center">
              <p className="text-xs font-extrabold text-[#1C1C1C]">
                {activeMeal.kcal}
              </p>
              <p className="text-[10px] font-medium text-slate-500">kcal</p>
            </div>
            <div className="grid flex-1 grid-cols-4 divide-x divide-rose-200/70 rounded-xl bg-[#FFF5F6] px-2 py-2 text-center">
              <div>
                <p className="text-xs font-bold text-[#1C1C1C]">
                  {activeMeal.protein}
                </p>
                <p className="text-[10px] text-slate-500">protein</p>
              </div>
              <div>
                <p className="text-xs font-bold text-[#1C1C1C]">{activeMeal.fat}</p>
                <p className="text-[10px] text-slate-500">fat</p>
              </div>
              <div>
                <p className="text-xs font-bold text-[#1C1C1C]">
                  {activeMeal.carbs}
                </p>
                <p className="text-[10px] text-slate-500">carbs</p>
              </div>
              <div>
                <p className="text-xs font-bold text-[#1C1C1C]">
                  {activeMeal.fibre}
                </p>
                <p className="text-[10px] text-slate-500">fibre</p>
              </div>
            </div>
          </div>
        </div>

        {/* Circular Prev/Next Buttons */}
        <div className="mt-8 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous meal"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-900 text-slate-900 transition hover:bg-slate-900 hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next meal"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E23744] text-[#E23744] transition hover:bg-[#E23744] hover:text-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <p className="mx-auto mt-6 max-w-lg text-[11px] leading-relaxed text-slate-500">
          *Portion sizes range 200g - 350g to support healthy development. Actual
          meals may differ, as we prioritize region-specific ingredients.
        </p>
      </div>
    </section>
  );
}
