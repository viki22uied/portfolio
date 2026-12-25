import { ImageResponse } from 'next/og'

export const runtime = 'edge'
export const alt = 'Vignesh Kumar U, ML engineering and MLOps'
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
          background: '#07050b',
          color: '#f6f1ea',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1.05 }}>I build ML systems and test them</div>
        <div style={{ height: 2, background: '#f6f1ea', margin: '44px 0' }} />
        <div style={{ fontSize: 34 }}>Vignesh Kumar U, ML engineering and MLOps</div>
      </div>
    ),
    { ...size }
  )
}
