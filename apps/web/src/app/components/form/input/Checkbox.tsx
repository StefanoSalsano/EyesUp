import * as React from "react";

type CheckboxProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label?: React.ReactNode;
};

const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ label, id, className = "", disabled = false, ...rest }, ref) => {
    return (
      <label
        htmlFor={id}
        className={`flex items-center gap-3 ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
      >
        <div className="relative w-5 h-5">
          <input
            id={id}
            ref={ref}
            type="checkbox"
            disabled={disabled}
            className={`peer w-5 h-5 appearance-none rounded-md border border-gray-300
                        checked:border-transparent checked:bg-brand-500
                        dark:border-gray-700
                        ${className}`}
            {...rest} // <-- name, onChange, onBlur, checked/uncontrolled, ecc.
          />

          {/* spunta visibile quando :checked */}
          <svg
            className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0 peer-checked:opacity-100"
            xmlns="http://www.w3.org/2000/svg"
            width="14"
            height="14"
            viewBox="0 0 14 14"
            fill="none"
          >
            <path
              d="M11.6666 3.5L5.24992 9.91667L2.33325 7"
              stroke="white"
              strokeWidth="1.94437"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {label && (
          <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
            {label}
          </span>
        )}
      </label>
    );
  }
);

Checkbox.displayName = "Checkbox";
export default Checkbox;
