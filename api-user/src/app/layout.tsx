import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'push-community User API',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
