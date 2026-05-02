import { ImageResponse } from 'next/og';
import { notFound } from 'next/navigation';
import { fetchSocialShareSnapshot } from './snapshot';

export const runtime = 'edge';
export const alt = 'Vun Vén social share preview';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

type ImageProps = {
  params: Promise<{
    id: string;
  }>;
};

const BASE_URL = 'https://vunven.vn';
const BRAND_ORANGE = '#f97316';
const BRAND_RED = '#ea580c';
const BRAND_LOGO_URL = `${BASE_URL}/vunven.svg`;

function limitText(value: string, maxLength: number): string {
  if (value.length <= maxLength) {
    return value;
  }
  return `${value.slice(0, maxLength - 1).trimEnd()}...`;
}

function formatDate(value: string): string {
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(value));
  } catch {
    return value;
  }
}

function isGuardianAuthor(name?: string | null): boolean {
  if (!name) return false;
  const normalized = name.toLowerCase();
  return (
    normalized.includes('anh quản gia') || normalized.includes('anh quan gia')
  );
}

export default async function OpenGraphImage({ params }: ImageProps) {
  const { id } = await params;
  const snapshot = await fetchSocialShareSnapshot(id);

  if (!snapshot) {
    notFound();
  }

  const previewImage = snapshot.imageUrl || snapshot.author.avatar || null;
  const tags = snapshot.tags.slice(0, 2);
  const primaryText = limitText(snapshot.content || snapshot.title, 240);
  const showGuardianAvatar =
    !snapshot.author.avatar && isGuardianAuthor(snapshot.author.name);

  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          background:
            'linear-gradient(135deg, #fff7ed 0%, #ffffff 48%, #fff1f2 100%)',
          color: '#111827',
          fontFamily: 'system-ui, sans-serif',
          padding: '36px',
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            background: '#ffffff',
            borderRadius: '34px',
            boxShadow: '0 24px 70px rgba(249, 115, 22, 0.12)',
            border: '1px solid rgba(251, 146, 60, 0.14)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '30px 32px 0',
              gap: '24px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
              }}
            >
              <div
                style={{
                  width: '68px',
                  height: '68px',
                  borderRadius: '999px',
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: '#fff7ed',
                  border: '1px solid rgba(249, 115, 22, 0.14)',
                  color: BRAND_RED,
                  fontSize: '28px',
                  fontWeight: 800,
                }}
              >
                {snapshot.author.avatar ? (
                  <img
                    src={snapshot.author.avatar}
                    width="68"
                    height="68"
                    style={{
                      width: '68px',
                      height: '68px',
                      objectFit: 'cover',
                    }}
                  />
                ) : showGuardianAvatar ? (
                  <div
                    style={{
                      width: '68px',
                      height: '68px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: '#ffffff',
                      color: BRAND_RED,
                      fontSize: '34px',
                    }}
                  >
                    🤖
                  </div>
                ) : (
                  (snapshot.author.name || 'T').slice(0, 1).toUpperCase()
                )}
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                <span
                  style={{
                    fontSize: '28px',
                    fontWeight: 800,
                    color: '#111827',
                  }}
                >
                  {snapshot.author.name}
                </span>
                <span
                  style={{
                    fontSize: '18px',
                    color: '#6b7280',
                  }}
                >
                  {formatDate(snapshot.createdAt)}
                </span>
              </div>
            </div>

            <img
              src={BRAND_LOGO_URL}
              width="200"
              height="65"
              style={{
                width: '150px',
                height: '48px',
                objectFit: 'contain',
              }}
            />
          </div>

          <div
            style={{
              display: 'flex',
              flex: 1,
              alignItems: 'stretch',
              padding: '20px 32px 26px',
              gap: '24px',
            }}
          >
            <div
              style={{
                display: 'flex',
                flex: 1,
                flexDirection: 'column',
                gap: '18px',
              }}
            >
              {tags.length > 0 ? (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    flexWrap: 'wrap',
                  }}
                >
                  {tags.map((tag) => (
                    <div
                      key={tag}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        padding: '9px 13px',
                        borderRadius: '999px',
                        background: '#f3f4f6',
                        color: '#4b5563',
                        fontSize: '14px',
                        fontWeight: 600,
                      }}
                    >
                      #{tag}
                    </div>
                  ))}
                </div>
              ) : null}

              <div
                style={{
                  display: 'flex',
                  fontSize: '32px',
                  lineHeight: 1.42,
                  fontWeight: 500,
                  letterSpacing: '-0.02em',
                  color: '#374151',
                }}
              >
                {primaryText}
              </div>

              <div
                style={{
                  marginTop: 'auto',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '14px 18px',
                    borderRadius: '999px',
                    background: BRAND_ORANGE,
                    color: '#ffffff',
                    fontSize: '18px',
                    fontWeight: 700,
                  }}
                >
                  Mở trong app Vun Vén
                </div>
                <span
                  style={{
                    fontSize: '15px',
                    color: '#6b7280',
                    lineHeight: 1.4,
                  }}
                >
                  {BASE_URL.replace('https://', '')}/s/post/{snapshot.entityId}
                </span>
              </div>
            </div>

            {previewImage ? (
              <div
                style={{
                  width: '39%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '26px',
                  overflow: 'hidden',
                  background:
                    'linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(255,247,237,0.9) 100%)',
                  border: '1px solid rgba(251, 146, 60, 0.14)',
                  padding: '16px',
                }}
              >
                <img
                  src={previewImage}
                  width="420"
                  height="420"
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'contain',
                  }}
                />
              </div>
            ) : (
              <div
                style={{
                  width: '39%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '26px',
                  border: '1px dashed rgba(251, 146, 60, 0.2)',
                  background:
                    'linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(255,247,237,0.9) 100%)',
                  color: '#6b7280',
                  fontSize: '22px',
                  fontWeight: 600,
                }}
              >
                Nội dung chia sẻ từ cộng đồng Vun Vén
              </div>
            )}
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
