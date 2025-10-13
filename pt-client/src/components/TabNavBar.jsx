import React from "react";
import { TAB_OPTIONS } from "../Config";

export default function TabNavBar({ currentTab, setCurrentTab }) {
  return (
    <div
      className="
        flex overflow-x-auto sm:justify-between gap-2 sm:gap-4
        p-1 bg-gray-100 w-full border border-gray-200 rounded-lg
      "
    >
      {TAB_OPTIONS.map((item, idx) => {
        const isActive = currentTab.option === item.option;
        return (
          <button
            key={idx}
            onClick={() => setCurrentTab(item)}
            className={`
              flex-1 min-w-[100px] px-4 py-2 text-center rounded-md transition
              ${isActive 
                ? "bg-blue-400 text-white font-semibold shadow" 
                : "bg-white text-gray-700 hover:bg-blue-200"}
            `}
          >
            {item.option}
          </button>
        );
      })}
    </div>
  );
}
