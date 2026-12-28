export default function CurrencyInput({
  value,
  onChange,
  placeholder = '0',
  required = false,
  disabled = false,
  className = '',
}) {
  const numericDigits = String(value ?? '').replace(/\D/g, '');
  const formatted = numericDigits ? new Intl.NumberFormat('id-ID').format(Number(numericDigits)) : '';

  const handleChange = (e) => {
    const raw = e.target.value.replace(/\D/g, '');
    onChange(raw);
  };

  return (
    <div className={`relative ${className}`}>
      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-stone-500 pointer-events-none">
        Rp
      </span>
      <input
        type="text"
        inputMode="numeric"
        value={formatted}
        onChange={handleChange}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-stone-300 text-sm font-medium text-stone-900 focus:outline-none focus:ring-2 focus:ring-gold-500 disabled:bg-stone-100"
      />
    </div>
  );
}
