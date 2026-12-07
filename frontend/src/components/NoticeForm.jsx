import { useState } from "react";

const CATEGORIES = ["General", "Academics", "Exams", "Events", "Placements", "Campus"];
const COLORS = [
  { value: "yellow", label: "Yellow", swatch: "bg-[#fef08a]" },
  { value: "pink", label: "Pink", swatch: "bg-[#fbcfe8]" },
  { value: "blue", label: "Blue", swatch: "bg-[#bae6fd]" },
  { value: "cream", label: "Cream", swatch: "bg-[#fef3c7]" },
];
const DURATIONS = [
  { value: "1", label: "1 Day" },
  { value: "3", label: "3 Days" },
  { value: "7", label: "7 Days" },
  { value: "15", label: "15 Days" },
  { value: "30", label: "30 Days" },
  { value: "custom", label: "Custom Duration" },
];
const YEAR_OPTIONS = [
  { value: 1, label: "1st Year" },
  { value: 2, label: "2nd Year" },
  { value: 3, label: "3rd Year" },
  { value: 4, label: "4th Year" },
];

export default function NoticeForm({ initialData = null, onSubmit, submitting, submitLabel }) {
  const [title, setTitle] = useState(initialData?.title || "");
  const [description, setDescription] = useState(initialData?.description || "");
  const [category, setCategory] = useState(initialData?.category || "General");
  const [color, setColor] = useState(initialData?.color || "yellow");
  const [priority, setPriority] = useState(initialData?.priority || "normal");
  const [durationPreset, setDurationPreset] = useState(initialData ? "" : "7");
  const [customDays, setCustomDays] = useState("");
  const [targetYears, setTargetYears] = useState(initialData?.target_years || [1, 2, 3, 4]);
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");

  const allSelected = targetYears.length === 4;

  function toggleAllYears() {
    setTargetYears(allSelected ? [] : [1, 2, 3, 4]);
  }

  function toggleYear(year) {
    setTargetYears((prev) =>
      prev.includes(year) ? prev.filter((y) => y !== year) : [...prev, year].sort()
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (targetYears.length === 0) {
      setError("Select at least one academic year.");
      return;
    }

    const durationValue = durationPreset === "custom" ? customDays : durationPreset;
    if (!initialData && (!durationValue || Number(durationValue) < 1)) {
      setError("Please specify a valid expiration duration.");
      return;
    }

    const formData = new FormData();
    formData.append("title", title);
    formData.append("description", description);
    formData.append("category", category);
    formData.append("color", color);
    formData.append("priority", priority);
    formData.append("target_years", targetYears.join(","));
    if (durationValue) {
      formData.append("duration_days", String(durationValue));
    }
    if (file) {
      formData.append("attachment", file);
    }

    try {
      await onSubmit(formData);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 text-sm">
      {error && (
        <div className="p-2.5 rounded bg-red-100 border border-red-300 text-red-800 text-xs font-medium">
          {error}
        </div>
      )}

      <div>
        <label className="block font-medium mb-1">Notice Title</label>
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full px-3 py-2 rounded border border-stone-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
          placeholder="e.g. Semester Exam Timetable Released"
        />
      </div>

      <div>
        <label className="block font-medium mb-1">Notice Description</label>
        <textarea
          required
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full px-3 py-2 rounded border border-stone-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
          placeholder="Write the full announcement details..."
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block font-medium mb-1">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3 py-2 rounded border border-stone-300 bg-white"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-medium mb-1">Priority</label>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="w-full px-3 py-2 rounded border border-stone-300 bg-white"
          >
            <option value="normal">Normal</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
        </div>

        <div>
          <label className="block font-medium mb-1">
            Expiration {initialData ? "(Optional)" : ""}
          </label>
          <select
            value={durationPreset}
            onChange={(e) => setDurationPreset(e.target.value)}
            className="w-full px-3 py-2 rounded border border-stone-300 bg-white"
          >
            {initialData && <option value="">Keep current expiry</option>}
            {DURATIONS.map((d) => (
              <option key={d.value} value={d.value}>{d.label}</option>
            ))}
          </select>
        </div>
      </div>

      {durationPreset === "custom" && (
        <div>
          <label className="block font-medium mb-1">Custom Duration (Days)</label>
          <input
            type="number"
            min={1}
            max={365}
            required
            value={customDays}
            onChange={(e) => setCustomDays(e.target.value)}
            className="w-40 px-3 py-2 rounded border border-stone-300 bg-white"
            placeholder="e.g. 10"
          />
        </div>
      )}

      <div>
        <label className="block font-medium mb-1.5">Notice Colour</label>
        <div className="flex flex-wrap gap-2">
          {COLORS.map((c) => (
            <button
              key={c.value}
              type="button"
              onClick={() => setColor(c.value)}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded border text-xs font-medium ${
                color === c.value
                  ? "border-emerald-900 ring-2 ring-emerald-700 bg-white"
                  : "border-stone-300 bg-white/80"
              }`}
            >
              <span className={`w-3.5 h-3.5 rounded-full border border-black/20 ${c.swatch}`} />
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block font-medium mb-1.5">Student Year Visibility</label>
        <div className="flex flex-wrap gap-3 p-3 rounded bg-white/80 border border-stone-300">
          <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={toggleAllYears}
              className="rounded text-emerald-800"
            />
            All Years
          </label>
          <span className="text-stone-300">|</span>
          {YEAR_OPTIONS.map((yr) => (
            <label key={yr.value} className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={targetYears.includes(yr.value)}
                onChange={() => toggleYear(yr.value)}
                className="rounded text-emerald-800"
              />
              {yr.label}
            </label>
          ))}
        </div>
      </div>

      <div>
        <label className="block font-medium mb-1">
          Notice Attachment (PDF, PNG, JPG, DOC, DOCX, TXT)
        </label>
        <input
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,.gif,.doc,.docx,.txt"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          className="block w-full text-xs text-stone-700 file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:bg-stone-800 file:text-white hover:file:bg-stone-700"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full py-2.5 rounded bg-[#1b3a2a] text-emerald-50 font-semibold hover:bg-[#244d38] disabled:opacity-60 transition-colors"
      >
        {submitting ? "Saving..." : submitLabel}
      </button>
    </form>
  );
}
