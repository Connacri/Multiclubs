import React, { useId, useMemo } from 'react';

interface AutocompleteFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<string | null | undefined>;
  placeholder?: string;
  type?: 'text' | 'email' | 'tel' | 'search';
  required?: boolean;
  className?: string;
  maxLength?: number;
}

/**
 * Native browser autocomplete backed by the already-loaded Firestore/local DB snapshot.
 * It deliberately performs no Firestore read while the user types.
 */
export function AutocompleteField({
  id,
  value,
  onChange,
  options,
  placeholder,
  type = 'text',
  required = false,
  className = 'field-input',
  maxLength,
}: AutocompleteFieldProps) {
  const generatedId = useId();
  const listId = `suggestions-${generatedId.replace(/:/g, '')}`;
  const values = useMemo(() => {
    const seen = new Set<string>();
    return options
      .map((option) => (typeof option === 'string' ? option.trim() : ''))
      .filter((option) => {
        const key = option.toLocaleLowerCase();
        if (!option || seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .sort((a, b) => a.localeCompare(b, 'fr'));
  }, [options]);

  return (
    <>
      <input
        id={id}
        type={type}
        required={required}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={className}
        maxLength={maxLength}
        list={listId}
        autoComplete="off"
      />
      <datalist id={listId}>
        {values.map((option) => <option key={option} value={option} />)}
      </datalist>
    </>
  );
}
