import DatePicker, { registerLocale } from 'react-datepicker';
import { id } from 'date-fns/locale/id';
import { Calendar, X } from 'lucide-react';
import 'react-datepicker/dist/react-datepicker.css';

registerLocale('id', id);

export default function DatePickerInput({
  selected,
  onChange,
  placeholder = 'Pilih tanggal',
  minDate,
  isClearable = false,
  className = '',
}) {
  const showClear = isClearable && Boolean(selected);

  return (
    <div className={`relative w-full ${className}`}>
      <Calendar className="w-4 h-4 text-gold-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
      <DatePicker
        selected={selected}
        onChange={onChange}
        locale="id"
        dateFormat="dd MMM yyyy"
        placeholderText={placeholder}
        minDate={minDate}
        className={`w-full pl-10 ${
          showClear ? 'pr-9' : 'pr-4'
        } py-2 rounded-xl border border-stone-300 bg-white text-sm font-medium text-stone-800 focus:outline-none focus:ring-2 focus:ring-gold-500 focus:border-gold-500 cursor-pointer transition-shadow`}
      />
      {showClear && (
        <button
          type="button"
          onClick={() => onChange(null)}
          aria-label="Hapus tanggal"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 p-1 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
