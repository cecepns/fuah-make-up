import Select from 'react-select';

export default function SelectInput({
  options = [],
  value,
  onChange,
  placeholder = 'Pilih...',
  isSearchable = false,
  isClearable = false,
  isDisabled = false,
  compact = false,
  className = '',
}) {
  const selectedOption = options.find((opt) => String(opt.value) === String(value)) || null;

  const customStyles = {
    control: (base, state) => ({
      ...base,
      minHeight: compact ? '32px' : '40px',
      borderRadius: compact ? '0.5rem' : '0.75rem',
      borderColor: state.isFocused ? '#d48b24' : '#d6d3d1',
      boxShadow: state.isFocused ? '0 0 0 2px rgba(212, 139, 36, 0.22)' : 'none',
      backgroundColor: isDisabled ? '#f5f5f4' : '#ffffff',
      fontSize: compact ? '0.75rem' : '0.875rem',
      cursor: isDisabled ? 'not-allowed' : 'pointer',
      '&:hover': {
        borderColor: state.isFocused ? '#d48b24' : '#a8a29e',
      },
    }),
    valueContainer: (base) => ({
      ...base,
      padding: compact ? '0 8px' : '2px 12px',
    }),
    singleValue: (base) => ({
      ...base,
      color: '#1c1917',
      fontWeight: 500,
    }),
    placeholder: (base) => ({
      ...base,
      color: '#a8a29e',
    }),
    indicatorSeparator: () => ({
      display: 'none',
    }),
    dropdownIndicator: (base) => ({
      ...base,
      padding: compact ? '4px' : '6px 8px',
      color: '#78716c',
    }),
    menuPortal: (base) => ({
      ...base,
      zIndex: 9999,
    }),
    menu: (base) => ({
      ...base,
      borderRadius: '0.75rem',
      border: '1px solid #e7e5e4',
      boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)',
      overflow: 'hidden',
      fontSize: compact ? '0.75rem' : '0.875rem',
    }),
    option: (base, state) => ({
      ...base,
      backgroundColor: state.isSelected
        ? '#b46f1a'
        : state.isFocused
        ? '#fdf9ef'
        : '#ffffff',
      color: state.isSelected ? '#ffffff' : '#292524',
      fontWeight: state.isSelected ? 600 : 400,
      cursor: 'pointer',
      padding: compact ? '6px 10px' : '8px 12px',
      '&:active': {
        backgroundColor: '#faf0d7',
      },
    }),
  };

  return (
    <Select
      className={className}
      options={options}
      value={selectedOption}
      onChange={(opt) => onChange(opt ? opt.value : '')}
      placeholder={placeholder}
      isSearchable={isSearchable}
      isClearable={isClearable}
      isDisabled={isDisabled}
      styles={customStyles}
      menuPortalTarget={typeof document !== 'undefined' ? document.body : null}
      menuPosition="fixed"
      noOptionsMessage={() => 'Tidak ada pilihan'}
    />
  );
}
