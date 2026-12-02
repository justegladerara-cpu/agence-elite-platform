import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { marked } from 'marked'
import cgu from '../../legal/conditions-generales-utilisation.md?raw'
import confidentialite from '../../legal/politique-de-confidentialite.md?raw'
import recruteurs from '../../legal/conditions-recruteurs.md?raw'
import tests from '../../legal/reglement-des-tests.md?raw'
import discrimination from '../../legal/charte-non-discrimination.md?raw'
import veille from '../../legal/veille-emploi-et-talent-pool.md?raw'
import { SOCIETE } from '../../legal/societe'

const PAGES: Record<string, { titre: string; md: string; pdf?: string }> = {
  cgu: { titre: 'Conditions générales d’utilisation', md: cgu, pdf: 'conditions-generales-utilisation.pdf' },
  confidentialite: { titre: 'Politique de confidentialité', md: confidentialite, pdf: 'politique-de-confidentialite.pdf' },
  'conditions-recruteurs': { titre: 'Conditions recruteurs', md: recruteurs, pdf: 'conditions-recruteurs.pdf' },
  'reglement-tests': { titre: 'Règlement des tests', md: tests, pdf: 'reglement-des-tests.pdf' },
  'non-discrimination': { titre: 'Charte de non-discrimination', md: discrimination, pdf: 'charte-non-discrimination.pdf' },
  veille: { titre: 'Veille emploi et Talent Pool', md: veille },
}

export function Legal() {
  const { page = 'cgu' } = useParams()
  const p = PAGES[page]
  const html = useMemo(() => {
    if (!p) return ''
    // Sur les pages du site, seule la marque Agence Elite apparaît ; l'identification juridique complète (société,
    // RCCM, NIU, siège, représentant) figure dans la version PDF de chaque document.
    const texte = p.md
      .replace(/^---[\s\S]*?\n---\n/, '')
      .replace(/, enseigne commerciale exploitée par \{\{AE_SOCIETE\}\}, \{\{AE_FORME\}\}, RCCM \{\{AE_RCCM\}\}(, NIU \{\{AE_NIU\}\})?/g, ' (identification juridique complète dans la version PDF)')
      .replace(/, dont le siège social est situé \{\{AE_SIEGE\}\}|, siège social \{\{AE_SIEGE\}\}/g, '')
      .replace(/^Représentée par \{\{AE_REPRESENTANT\}\}, \{\{AE_FONCTION\}\}\.?\n?/m, '')
      .replace(/\{\{(\w+)\}\}/g, (_, k) => (['AE_BANQUE'].includes(k) ? SOCIETE[k] : null) ?? 'communiqué sur simple demande')
    return marked.parse(texte, { async: false }) as string
  }, [p])
  if (!p)
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-sm">
        Page introuvable. <Link to="/" className="lien">Accueil</Link>
      </div>
    )
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex flex-wrap gap-2 text-xs">
        {Object.entries(PAGES).map(([k, v]) => (
          <Link key={k} to={`/legal/${k}`} className={`rounded-md border px-2.5 py-1 ${k === page ? 'border-marine-600 bg-marine-50 text-marine-800' : 'border-slate-200 text-slate-600 hover:border-slate-300'}`}>
            {v.titre}
          </Link>
        ))}
      </div>
      <article className="prose-ee" dangerouslySetInnerHTML={{ __html: html }} />
      {p.pdf && (
        <a href={`/documents/${p.pdf}`} className="lien mt-8 inline-block text-sm" target="_blank" rel="noreferrer">
          Télécharger en PDF
        </a>
      )}
    </div>
  )
}
