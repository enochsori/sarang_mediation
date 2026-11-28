import { ImageResponse } from 'next/og';

export const alt = '사랑교회 매일 말씀 묵상 (Sarang QT)';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '72px 84px',
          background: 'linear-gradient(135deg, #1F252D 0%, #2B4C65 100%)',
          color: '#FFFFFF',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            fontSize: '26px',
            fontWeight: 700,
            letterSpacing: '0.18em',
            color: '#E6C35C',
          }}
        >
          SARANG CHURCH DAILY QT
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div
            style={{
              fontSize: '68px',
              fontWeight: 800,
              lineHeight: 1.2,
              letterSpacing: '-0.02em',
            }}
          >
            사랑교회 매일 말씀 묵상
          </div>
          <div
            style={{
              fontSize: '32px',
              color: '#CBD5E1',
              fontWeight: 500,
            }}
          >
            내가 말씀을, 말씀이 나를 읽어가는 시간
          </div>
        </div>

        <div
          style={{
            fontSize: '24px',
            color: '#94A3B8',
          }}
        >
          qt.sarangchurch.ca
        </div>
      </div>
    ),
    { ...size }
  );
}