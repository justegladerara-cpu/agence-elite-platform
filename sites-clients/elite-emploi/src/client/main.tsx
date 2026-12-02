import { Component, ReactNode, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { App } from './App'
import { FournisseurSession } from './session'
import './style.css'
import { activerAnimationsGlobales } from './animations'

// Filet de sécurité : en cas d'erreur d'affichage, un message clair plutôt qu'une page blanche.
class FiletErreur extends Component<{ children: ReactNode }, { erreur: boolean }> {
  state = { erreur: false }
  static getDerivedStateFromError() {
    return { erreur: true }
  }
  componentDidCatch(e: unknown) {
    console.error('Erreur d’affichage', e)
  }
  render() {
    if (!this.state.erreur) return this.props.children
    return (
      <div style={{ maxWidth: 480, margin: '15vh auto', padding: 24, fontFamily: 'Inter, system-ui, sans-serif', textAlign: 'center', color: '#0f1f3a' }}>
        <h1 style={{ fontSize: 20, fontWeight: 600 }}>Un problème d’affichage est survenu</h1>
        <p style={{ marginTop: 8, color: '#475569', fontSize: 14 }}>Rechargez la page. Si le problème continue, contactez Agence Elite.</p>
        <button onClick={() => location.reload()} style={{ marginTop: 20, background: '#0f1f3a', color: '#fff', border: 0, borderRadius: 6, padding: '10px 18px', fontSize: 14, cursor: 'pointer' }}>
          Recharger la page
        </button>
      </div>
    )
  }
}

activerAnimationsGlobales()

createRoot(document.getElementById('racine')!).render(
  <StrictMode>
    <FiletErreur>
    <BrowserRouter>
      <FournisseurSession>
        <App />
      </FournisseurSession>
    </BrowserRouter>
    </FiletErreur>
  </StrictMode>,
)
