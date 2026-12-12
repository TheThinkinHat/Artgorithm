import { useEffect, useRef, useState } from 'react'
import Icon from '../ui/Icon.jsx'
import { GUIDE_STEPS } from '../../utils/onboarding.js'

function OnboardingGuide({ activeWorkspace, onNavigate, onClose }) {
  const [stepIndex, setStepIndex] = useState(0)
  const [position, setPosition] = useState(null)
  const panelRef = useRef(null)
  const highlightedRef = useRef(null)
  const step = GUIDE_STEPS[stepIndex]

  useEffect(() => {
    if (!document.querySelector(step.target)) {
      const frame = window.requestAnimationFrame(() => setPosition(null))
      return () => window.cancelAnimationFrame(frame)
    }

    let frame = 0
    let scrollTimer = 0
    let observer = null
    let target = null

    function updatePosition() {
      target = document.querySelector(step.target)
      if (highlightedRef.current && highlightedRef.current !== target) {
        highlightedRef.current.classList.remove('onboarding-target-highlight')
      }
      highlightedRef.current = target

      if (!target) {
        setPosition(null)
        return
      }

      if (step.target === '[data-tour="seed-control"]') {
        target.open = true
      }
      target.classList.add('onboarding-target-highlight')
      const rect = target.getBoundingClientRect()
      if (rect.bottom < 0 || rect.top > window.innerHeight) {
        target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' })
        window.clearTimeout(scrollTimer)
        scrollTimer = window.setTimeout(schedulePosition, 250)
        return
      }

      const panel = panelRef.current
      const panelWidth = panel?.offsetWidth || 360
      const panelHeight = panel?.offsetHeight || 250
      const gap = 14
      const rightCandidate = rect.right + gap
      const leftCandidate = rect.left - panelWidth - gap
      const centeredLeft = rect.left + rect.width / 2 - panelWidth / 2
      const left = rightCandidate + panelWidth <= window.innerWidth - 12
        ? rightCandidate
        : leftCandidate >= 12
          ? leftCandidate
          : Math.max(12, Math.min(window.innerWidth - panelWidth - 12, centeredLeft))
      const top = rect.bottom + panelHeight + gap <= window.innerHeight
        ? rect.bottom + gap
        : rect.top - panelHeight - gap >= 12
          ? rect.top - panelHeight - gap
          : Math.max(12, Math.min(window.innerHeight - panelHeight - 12, rect.top))
      setPosition({ left, top })
    }

    function schedulePosition() {
      window.cancelAnimationFrame(frame)
      window.clearTimeout(scrollTimer)
      frame = window.requestAnimationFrame(updatePosition)
    }

    frame = window.requestAnimationFrame(updatePosition)
    window.addEventListener('resize', schedulePosition)
    window.addEventListener('scroll', schedulePosition, true)
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(schedulePosition)
      const targetElement = document.querySelector(step.target)
      if (targetElement) observer.observe(targetElement)
    }

    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('resize', schedulePosition)
      window.removeEventListener('scroll', schedulePosition, true)
      observer?.disconnect()
      highlightedRef.current?.classList.remove('onboarding-target-highlight')
      highlightedRef.current = null
    }
  }, [activeWorkspace, step])

  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === 'Escape') onClose('dismissed')
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [onClose])

  function goToStep(index) {
    const nextStep = GUIDE_STEPS[index]
    setPosition(null)
    setStepIndex(index)
    if (nextStep.workspace !== activeWorkspace) onNavigate(nextStep.workspace)
  }

  const isLastStep = stepIndex === GUIDE_STEPS.length - 1

  return (
    <aside
      ref={panelRef}
      className="onboarding-guide"
      style={position ? { left: position.left, top: position.top, transform: 'none' } : undefined}
      role="dialog"
      aria-labelledby="onboarding-guide-title"
      aria-describedby="onboarding-guide-description"
      aria-modal="false"
    >
      <div className="onboarding-guide__top">
        <span className="onboarding-guide__eyebrow">GETTING STARTED · {String(stepIndex + 1).padStart(2, '0')} / {String(GUIDE_STEPS.length).padStart(2, '0')}</span>
        <button className="icon-button" type="button" onClick={() => onClose('dismissed')} aria-label="Close guide">
          <Icon name="close" size={16} />
        </button>
      </div>
      <div className="onboarding-guide__progress" aria-label={`Step ${stepIndex + 1} of ${GUIDE_STEPS.length}`}>
        <span style={{ width: `${((stepIndex + 1) / GUIDE_STEPS.length) * 100}%` }} />
      </div>
      <h2 id="onboarding-guide-title">{step.title}</h2>
      <p id="onboarding-guide-description">{step.description}</p>
      {!document.querySelector(step.target) && (
        <p className="onboarding-guide__fallback">This control is not available in the current layout. Continue to the next step whenever you’re ready.</p>
      )}
      <div className="onboarding-guide__footer">
        <button className="text-button" type="button" onClick={() => onClose('dismissed')}>Skip guide</button>
        <div className="onboarding-guide__navigation">
          <button
            className="home-button home-button--secondary"
            type="button"
            onClick={() => goToStep(Math.max(0, stepIndex - 1))}
            disabled={stepIndex === 0}
          >
            Previous
          </button>
          <button
            className="home-button home-button--primary"
            type="button"
            onClick={() => (isLastStep ? onClose('completed') : goToStep(stepIndex + 1))}
          >
            {isLastStep ? 'Finish guide' : 'Next'}
            {!isLastStep && <Icon name="chevronRight" size={14} />}
          </button>
        </div>
      </div>
    </aside>
  )
}

export default OnboardingGuide
