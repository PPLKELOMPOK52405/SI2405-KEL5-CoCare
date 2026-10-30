import './globals.css';

export const metadata = {
  title: 'Co-Care CSR Collaboration Platform',
  description: 'Platform kolaborasi CSR untuk program sosial dan lingkungan.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
