import { Html, Head, Main, NextScript } from 'next/document'

export default function Document() {
  return (
    <Html lang="en">
      <Head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=Outfit:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet" />
        <meta name="description" content="Enterprise Employee Management and Work Tracking Platform" />
      </Head>
      <body className="antialiased selection:bg-primary/20 selection:text-primary">
        <Main />
        <NextScript />
      </body>
    </Html>
  )
}
