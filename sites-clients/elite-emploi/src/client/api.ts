// Accès à l'API du Worker : JSON, cookie de session, erreurs lisibles en français.
import { useCallback, useEffect, useRef, useState } from 'react'

export class ErreurApi extends Error {
  constructor(public statut: number, message: string) {
    super(message)
  }
}

async function appel<T>(methode: string, chemin: string, corps?: unknown, entetes: Record<string, string> = {}): Promise<T> {
  let res: Response
  try {
    res = await fetch(chemin, {
      method: methode,
      credentials: 'same-origin',
      headers: { 'x-elite': '1', ...(corps !== undefined && !(corps instanceof Blob) ? { 'content-type': 'application/json' } : {}), ...entetes },
      body: corps === undefined ? undefined : corps instanceof Blob ? corps : JSON.stringify(corps),
    })
  } catch {
    throw new ErreurApi(0, 'Pas de connexion internet. Réessayez.')
  }
  const data: any = (res.headers.get('content-type') ?? '').includes('json') ? await res.json() : null
  if (!res.ok) {
    if (res.status === 401 && methode === 'GET') window.dispatchEvent(new Event('ee:session-expiree'))
    throw new ErreurApi(res.status, data?.erreur ?? 'Une erreur est survenue.')
  }
  return data as T
}

export const api = {
  get: <T = any>(c: string) => appel<T>('GET', c),
  post: <T = any>(c: string, b: unknown = {}) => appel<T>('POST', c, b),
  put: <T = any>(c: string, b: unknown = {}) => appel<T>('PUT', c, b),
  del: <T = any>(c: string) => appel<T>('DELETE', c),
  fichier: <T = any>(nature: 'cv' | 'logo' | 'flyer', f: File) => appel<T>('POST', `/api/fichiers?nature=${nature}`, f, { 'content-type': f.type || 'application/octet-stream', 'x-nom-fichier': encodeURIComponent(f.name) }),
}

// Chargement d'une ressource avec état (chargement, erreur, rechargement).
export function useDonnees<T = any>(chemin: string | null, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [chargement, setChargement] = useState(Boolean(chemin))
  const tour = useRef(0)
  const charger = useCallback(async () => {
    if (!chemin) return
    const n = ++tour.current
    setChargement(true)
    try {
      const r = await api.get<T>(chemin)
      if (n === tour.current) (setData(r), setErreur(null))
    } catch (e) {
      if (n === tour.current) setErreur((e as Error).message)
    } finally {
      if (n === tour.current) setChargement(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chemin, ...deps])
  useEffect(() => {
    charger()
  }, [charger])
  return { data, erreur, chargement, recharger: charger, setData }
}
