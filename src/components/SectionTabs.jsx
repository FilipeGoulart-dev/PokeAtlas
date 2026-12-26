import { useId, useRef } from 'react';

export default function SectionTabs({
  label,
  tabs,
  value,
  onChange,
  children,
  className = 'team-tabs',
  renderTab,
  renderPanel,
  keepMounted = false,
}) {
  const id = useId();
  const buttons = useRef([]);

  function handleKeys(event, index) {
    const last = tabs.length - 1;
    const indexes = {
      ArrowLeft: index === 0 ? last : index - 1,
      ArrowRight: index === last ? 0 : index + 1,
      Home: 0,
      End: last,
    };
    const next = indexes[event.key];
    if (next === undefined) return;
    event.preventDefault();
    buttons.current[next].focus();
    onChange(tabs[next].id);
  }

  return (
    <>
      <div className={className} role="tablist" aria-label={label}>
        {tabs.map((tab, index) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            data-tab-id={tab.id}
            id={id + '-' + tab.id}
            ref={(button) => {
              buttons.current[index] = button;
            }}
            aria-controls={id + '-panel-' + tab.id}
            aria-label={tab.label}
            aria-selected={value === tab.id}
            tabIndex={value === tab.id ? 0 : -1}
            className={value === tab.id ? 'active' : ''}
            onClick={() => onChange(tab.id)}
            onKeyDown={(event) => handleKeys(event, index)}
          >
            {renderTab ? (
              renderTab(tab)
            ) : (
              <>
                {tab.icon && <tab.icon size={15} aria-hidden="true" />} {tab.label}
              </>
            )}
          </button>
        ))}
      </div>
      {tabs.map(({ id: key }) => (
        <div
          key={key}
          id={id + '-panel-' + key}
          role="tabpanel"
          aria-labelledby={id + '-' + key}
          hidden={value !== key}
          tabIndex={value === key ? 0 : -1}
        >
          {renderPanel
            ? (keepMounted || value === key) && renderPanel(key)
            : value === key && children}
        </div>
      ))}
    </>
  );
}
