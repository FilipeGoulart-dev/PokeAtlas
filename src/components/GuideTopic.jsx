export default function GuideTopic({ title, children }) {
  return (
    <details className="guide-exploration">
      <summary>{title}</summary>
      {children}
    </details>
  );
}
