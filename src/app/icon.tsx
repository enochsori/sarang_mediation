import { ImageResponse } from 'next/og';

export const size = {
  width: 32,
  height: 32,
};
export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #2B4C65 0%, #1B3244 100%)',
          borderRadius: '8px',
          color: '#F5E6C8',
          fontSize: '18px',
          fontWeight: 800,
          fontFamily: 'serif',
        }}
      >
        QT
      </div>
    ),
    { ...size }
  );
}