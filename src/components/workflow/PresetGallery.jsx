import { useMemo, useState } from 'react'
import Icon from '../ui/Icon.jsx'
import { GENERATORS_BY_CATEGORY } from '../../utils/configuration.js'

function getGeneratorName(preset) {
  return GENERATORS_BY_CATEGORY[preset.category]
    ?.find(({ id }) => id === preset.generatorId)?.name ?? preset.generatorId
}

function PresetCard({ preset, onLoad, onRename, onDuplicate, onDelete }) {
  return (
    <article className="preset-card">
      <img className="preset-card__thumbnail" src={preset.thumbnail} alt={`Rendered preview of ${preset.name}`} />
      <div className="preset-card__body">
        <div className="preset-card__heading">
          <div>
            <h2>{preset.name}</h2>
            <p>{getGeneratorName(preset)} · {preset.canvas.width} × {preset.canvas.height}</p>
          </div>
          <span className="preset-card__category">{preset.category}</span>
        </div>
        <div className="preset-card__meta">
          <span>Seed <code>{String(preset.seed)}</code></span>
          <time dateTime={preset.createdAt}>{new Date(preset.createdAt).toLocaleDateString()}</time>
        </div>
        <div className="preset-card__actions">
          <button className="workflow-button workflow-button--primary" type="button" onClick={() => onLoad(preset)}>
            <Icon name="check" size={14} /> Load
          </button>
          <button className="workflow-button workflow-button--secondary" type="button" onClick={() => onRename(preset)}>Rename</button>
          <button className="workflow-button workflow-button--secondary" type="button" onClick={() => onDuplicate(preset.id)} aria-label={`Duplicate ${preset.name}`}>Duplicate</button>
          <button className="workflow-button workflow-button--danger" type="button" onClick={() => onDelete(preset)} aria-label={`Delete ${preset.name}`}>Delete</button>
        </div>
      </div>
    </article>
  )
}

function PresetGallery({
  presets,
  storageError,
  onLoad,
  onRename,
  onDuplicate,
  onDelete,
  onCreate,
}) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const categories = [...new Set(presets.map(({ category: presetCategory }) => presetCategory))]
  const visiblePresets = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    return presets.filter((preset) => (
      (category === 'all' || preset.category === category)
      && (!normalizedQuery
        || preset.name.toLowerCase().includes(normalizedQuery)
        || getGeneratorName(preset).toLowerCase().includes(normalizedQuery))
    ))
  }, [category, presets, query])

  return (
    <section className="preset-gallery" aria-label="Saved artwork presets">
      <header className="preset-gallery__header">
        <div>
          <span className="eyebrow">LOCAL LIBRARY</span>
          <h1>Presets</h1>
          <p>Save, revisit, and duplicate your generated compositions.</p>
        </div>
        <button className="workflow-button workflow-button--primary" type="button" onClick={onCreate}>
          <Icon name="plus" size={15} /> Save current artwork
        </button>
      </header>

      {storageError && <p className="preset-gallery__error" role="alert">{storageError}</p>}

      {presets.length > 0 && (
        <div className="preset-gallery__filters">
          <label className="workflow-field">
            <span className="visually-hidden">Search saved presets</span>
            <input
              type="search"
              placeholder="Search presets…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search presets"
            />
          </label>
          <label className="workflow-field">
            <span className="visually-hidden">Filter by generator category</span>
            <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter presets by category">
              <option value="all">All generators</option>
              {categories.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <span>{visiblePresets.length} {visiblePresets.length === 1 ? 'preset' : 'presets'}</span>
        </div>
      )}

      {presets.length === 0 ? (
        <div className="preset-gallery__empty">
          <span className="preset-gallery__empty-icon"><Icon name="patterns" size={25} /></span>
          <h2>Your library is empty</h2>
          <p>Save a composition to keep its generator, seed, parameters, palette, and a rendered preview.</p>
          <button className="workflow-button workflow-button--primary" type="button" onClick={onCreate}>
            Save current artwork
          </button>
        </div>
      ) : visiblePresets.length === 0 ? (
        <div className="preset-gallery__empty">
          <h2>No matching presets</h2>
          <p>Try another search or generator category.</p>
        </div>
      ) : (
        <div className="preset-gallery__grid">
          {visiblePresets.map((preset) => (
            <PresetCard
              key={preset.id}
              preset={preset}
              onLoad={onLoad}
              onRename={onRename}
              onDuplicate={onDuplicate}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </section>
  )
}

export default PresetGallery
