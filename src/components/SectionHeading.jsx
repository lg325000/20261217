export function SectionHeading({ index, eyebrow, title, description, action }) {
  return (
    <div className="section-heading">
      <div className="section-heading-main">
        <p className="section-eyebrow">
          <span className="section-index">{index}</span>
          <span className="section-eyebrow-line" aria-hidden="true" />
          {eyebrow}
        </p>
        <h2 className="section-title">{title}</h2>
      </div>
      {(description || action) && (
        <div className="section-heading-side">
          {description && <p className="section-desc">{description}</p>}
          {action}
        </div>
      )}
    </div>
  )
}
