export const Note = ({ note, bad, fields }: { note: string; bad: boolean; fields: Record<string, string> }) => (
  <div aria-live="polite">
    {note && (
      <div className={`notice ${bad ? 'bad' : 'good'}`}>
        {note}
        {Object.keys(fields).length > 0 && (
          <ul>
            {Object.entries(fields).map(([k, v]) => (
              <li key={k}>
                <b>{k}</b>: {v}
              </li>
            ))}
          </ul>
        )}
      </div>
    )}
  </div>
);
