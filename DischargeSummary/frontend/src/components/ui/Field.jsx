export function Field({ label, error, children, required }) {
  return (
    <div>
      <label className="field-label">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
      {error && <p className="field-error">{error}</p>}
    </div>
  )
}

export function Input({ register, error, ...props }) {
  return (
    <input
      {...register}
      {...props}
      className={`field-input ${error ? 'border-red-400' : ''}`}
    />
  )
}

export function Select({ register, error, options, placeholder, ...props }) {
  return (
    <select {...register} {...props} className={`field-select ${error ? 'border-red-400' : ''}`}>
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((o) =>
        typeof o === 'string'
          ? <option key={o} value={o}>{o}</option>
          : <option key={o.value} value={o.value}>{o.label}</option>
      )}
    </select>
  )
}

export function Textarea({ register, error, rows = 3, ...props }) {
  return (
    <textarea
      {...register}
      rows={rows}
      {...props}
      className={`field-textarea ${error ? 'border-red-400' : ''}`}
    />
  )
}

export function CheckRow({ label, register, ...props }) {
  return (
    <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
      <input type="checkbox" {...register} {...props} className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
      {label}
    </label>
  )
}
