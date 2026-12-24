import { withWorkflow } from 'workflow/next'
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  reactStrictMode: false,
  output: 'standalone',
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
  serverExternalPackages: ['@cle-does-things/pdfitdown', 'pdfjs-dist', 'canvas'],
   // Agent prompt files are read at runtime by workflow steps, so include them in the server bundle
  outputFileTracingIncludes: {
    '/**': ['./src/agents/*/prompts/**', './src/agents/*/skills/**'],
    '/.well-known/workflow/v1/step': ['./src/agents/*/prompts/**', './src/agents/*/skills/**'],
  },
  turbopack: {
    resolveAlias: {
      canvas: './src/lib/empty-module.js',
    },
  },
  webpack: (config) => {
    config.resolve.alias.canvas = false
    return config
  },
}

export default withWorkflow(nextConfig)
