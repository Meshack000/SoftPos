"use client";

const OPTIONS = [
  { value: "staff", label: "Staff" },
  { value: "manager", label: "Manager" },
];

export default function ModeToggle({ value = "staff", onChange }) {
  return (
    <div
      className="grid grid-cols-2 gap-1 rounded-ui bg-soft p-1"
      role="group"
      aria-label="Continue as"
    >
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`h-9 rounded-[6px] text-sm font-semibold transition ${
            value === option.value
              ? "bg-surface text-ink shadow-sm"
              : "text-muted hover:text-ink"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
