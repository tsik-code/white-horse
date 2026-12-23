import { useEffect } from 'react'
import { useLocation } from 'react-router'
import Header from '../../widgets/header/ui/Header.jsx'
import Hero from './ui/Hero.jsx'
import Afisha from './ui/Afisha.jsx'
import AboutPreview from './ui/AboutPreview.jsx'
import Visit from './ui/Visit.jsx'
import FooterCta from './ui/FooterCta.jsx'
import './ui/HomePage.css'

export default function HomePage() {
  const { hash } = useLocation()

  useEffect(() => {
    if (!hash) return undefined
    const target = document.querySelector(hash)
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    return undefined
  }, [hash])

  return (
    <>
      <Header />
      <main>
        <Hero />
        <Afisha />
        <AboutPreview />
        <Visit />
      </main>
      <FooterCta />
    </>
  )
}
