import { ImageResponse } from 'next/og'

export const runtime = 'edge'
export const alt = 'Vignesh Kumar U | Quantitative Researcher · WorldQuant BRAIN Gold'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default async function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '80px',
          background: '#030712',
          color: '#E6EDF7',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ color: '#00DC82', fontSize: 28, letterSpacing: 4, marginBottom: 24 }}>
          QUANTITATIVE RESEARCHER · WORLDQUANT BRAIN GOLD
        </div>
        <div style={{ fontSize: 72, fontWeight: 700, lineHeight: 1.1 }}>VIGNESH KUMAR U</div>
        <div style={{ fontSize: 30, color: '#9BA7B4', marginTop: 28 }}>
          53+ alphas submitted · IEEE published · IQC 2026 Top 20% globally
        </div>
      </div>
    ),
    { ...size }
  )
}
