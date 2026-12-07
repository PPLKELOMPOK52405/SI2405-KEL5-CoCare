import Link from 'next/link';

export default function NotFound() {
  return (
    <main
      style={{
        minHeight: '75vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '3rem 1.5rem',
        background: 'var(--bg-cream, #F8F5F0)',
      }}
    >
      <div
        style={{
          maxWidth: '560px',
          width: '100%',
          textAlign: 'center',
          background: '#FFFFFF',
          borderRadius: '24px',
          border: '1px solid var(--border-color, #E5E7EB)',
          padding: '3rem 2rem',
          boxShadow: '0 20px 40px -15px rgba(0, 0, 0, 0.05)',
        }}
      >
        {/* Visual Badge / Icon */}
        <div
          style={{
            width: '80px',
            height: '80px',
            borderRadius: '24px',
            background: 'var(--color-pale-green, #E8F5E9)',
            color: 'var(--color-primary-green, #2D5A27)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '2.4rem',
            margin: '0 auto 1.5rem',
            boxShadow: '0 8px 16px rgba(45, 90, 39, 0.1)',
          }}
        >
          <i className="fa-solid fa-compass-drafting"></i>
        </div>

        <span
          style={{
            display: 'inline-block',
            fontSize: '0.8rem',
            fontWeight: 800,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: 'var(--color-primary-green, #2D5A27)',
            background: 'var(--color-pale-green, #E8F5E9)',
            padding: '0.25rem 0.85rem',
            borderRadius: '9999px',
            marginBottom: '0.85rem',
          }}
        >
          Error 404 — Not Found
        </span>

        <h1
          style={{
            fontSize: '2rem',
            fontWeight: 800,
            color: 'var(--color-charcoal, #191C1D)',
            margin: '0 0 0.75rem',
            lineHeight: 1.2,
          }}
        >
          Halaman Tidak Ditemukan
        </h1>

        <p
          style={{
            fontSize: '0.92rem',
            color: 'var(--color-muted-gray, #6B7280)',
            lineHeight: 1.6,
            margin: '0 0 2rem',
          }}
        >
          Tautan yang Anda tuju mungkin telah dipindahkan, dihapus, atau alamat URL yang Anda masukkan kurang tepat. Silakan kembali ke menu utama platform.
        </p>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.85rem',
            flexWrap: 'wrap',
          }}
        >
          <Link
            href="/"
            className="btn btn-secondary"
            style={{
              padding: '0.65rem 1.4rem',
              borderRadius: '9999px',
              fontSize: '0.86rem',
              fontWeight: 600,
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <i className="fa-solid fa-house"></i> Beranda Utama
          </Link>
          <Link
            href="/workspace"
            className="btn btn-green"
            style={{
              padding: '0.65rem 1.4rem',
              borderRadius: '9999px',
              fontSize: '0.86rem',
              fontWeight: 700,
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <i className="fa-solid fa-handshake"></i> Ruang Kolaborasi
          </Link>
        </div>
      </div>
    </main>
  );
}
