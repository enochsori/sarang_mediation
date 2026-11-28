import { ImageResponse } from 'next/og';

export const size = {
  width: 180,
  height: 180,
};
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #2B4C65 0%, #162836 100%)',
          color: '#FFFFFF',
          fontFamily: 'serif',
        }}
      >
        <div
          style={{
            fontSize: '20px',
            letterSpacing: '0.2em',
            color: '#E6C35C',
            marginBottom: '6px',
            fontWeight: 700,
          }}
        >
          SARANG
        </div>
        <div
          style={{
            fontSize: '64px',
            fontWeight: 800,
            lineHeight: 1,
          }}
        >
          QT
        </div>
      </div>
    ),
    { ...size }
  );
}