// Animations et adaptations globales, sans bibliothèque : apparition au défilement, compteurs, tableaux en cartes sur mobile.
// Tout respecte prefers-reduced-motion (rien n'est animé, tout s'affiche directement).
import { useEffect, useRef, useState } from 'react'

export const mouvementReduit = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// Sur téléphone, chaque cellule de tableau reçoit l'intitulé de sa colonne (affiché par le CSS quand le tableau
// devient une pile de cartes) ; les éléments « .revele » apparaissent quand ils entrent à l'écran.
export function activerAnimationsGlobales() {
  const etiqueter = (racine: ParentNode) => {
    racine.querySelectorAll?.('table.tableau').forEach((t) => {
      const titres = [...t.querySelectorAll('thead th')].map((th) => (th.textContent ?? '').trim())
      t.querySelectorAll('tbody tr').forEach((tr) =>
        [...tr.children].forEach((td, i) => {
          if (titres[i] && (td as HTMLElement).dataset.label !== titres[i]) (td as HTMLElement).dataset.label = titres[i]
        }),
      )
    })
  }
  const io =
    'IntersectionObserver' in window && !mouvementReduit()
      ? new IntersectionObserver(
          (entrees) =>
            entrees.forEach((e) => {
              if (e.isIntersecting) {
                e.target.classList.add('revele-visible')
                io?.unobserve(e.target)
              }
            }),
          { rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
        )
      : null
  const observer = (racine: ParentNode) =>
    racine.querySelectorAll?.('.revele:not(.revele-suivi)').forEach((el) => {
      el.classList.add('revele-suivi')
      if (io) io.observe(el)
      else el.classList.add('revele-visible')
    })
  let prevu = false
  const mo = new MutationObserver(() => {
    if (prevu) return
    prevu = true
    requestAnimationFrame(() => {
      prevu = false
      etiqueter(document)
      observer(document)
    })
  })
  mo.observe(document.body, { childList: true, subtree: true })
  etiqueter(document)
  observer(document)
}

// Compteur qui monte une seule fois jusqu'à la valeur réelle (aucune donnée inventée, simple effet d'affichage).
export function useCompteur(cible: number, duree = 700) {
  const [v, setV] = useState(() => (mouvementReduit() ? cible : 0))
  const depart = useRef<number | null>(null)
  useEffect(() => {
    if (mouvementReduit() || !Number.isFinite(cible) || cible === 0) {
      setV(cible)
      return
    }
    let raf = 0
    depart.current = null
    const pas = (t: number) => {
      if (depart.current === null) depart.current = t
      const p = Math.min(1, (t - depart.current) / duree)
      setV(Math.round(cible * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(pas)
    }
    raf = requestAnimationFrame(pas)
    return () => cancelAnimationFrame(raf)
  }, [cible, duree])
  return v
}
